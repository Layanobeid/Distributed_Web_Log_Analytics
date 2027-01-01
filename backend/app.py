from flask import Flask, request, jsonify
from flask_cors import CORS
import os, json, uuid, sqlite3, threading, re
from datetime import datetime

from hadoop_runner import hdfs_put, run_all, run_traffic, run_security, run_perf

app = Flask(__name__)
CORS(app)

BASE = os.path.dirname(__file__)
DATASETS_DIR = os.path.join(BASE, "datasets")
DB_PATH = os.path.join(BASE, "webguard.db")
CACHE_DIR = os.path.join(BASE, "cache")
os.makedirs(DATASETS_DIR, exist_ok=True)
os.makedirs(CACHE_DIR, exist_ok=True)

# ============================================================
# LOG STORE
# ============================================================
LOG_STORE = {}
LOG_LOCK = threading.Lock()

def _log(an_id, level, msg):
    with LOG_LOCK:
        LOG_STORE.setdefault(an_id, []).append({
            "ts": datetime.now().strftime("%H:%M:%S"),
            "level": level,
            "msg": msg
        })

# ============================================================
# DB
# ============================================================
def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = db()
    with open(os.path.join(BASE, "schema.sql")) as f:
        conn.executescript(f.read())
    conn.commit()
    conn.close()

init_db()

# ============================================================
# CACHE
# ============================================================
def _cache_get(name):
    path = os.path.join(CACHE_DIR, f"{name}.json")
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return None

def _cache_set(name, data):
    path = os.path.join(CACHE_DIR, f"{name}.json")
    with open(path, "w") as f:
        json.dump(data, f)

# ============================================================
# HELPERS
# ============================================================
def _read_hdfs(path):
    import subprocess
    r = subprocess.run(["docker", "exec", "client", "hdfs", "dfs", "-cat", path],
                       capture_output=True, text=True, timeout=300)
    if r.returncode != 0:
        raise Exception("HDFS read failed: " + r.stderr)
    return r.stdout

def _sample_validate_log(text):
    lines = [l for l in text.splitlines()[:5] if l.strip()]
    if not lines:
        return False, "Empty file"
    for l in lines:
        if '"' not in l or '[' not in l:
            return False, "Not combined-log format"
    return True, "OK"

def _extract_counters(log):
    keys = [
        "Map output records", "Map output bytes",
        "Map output materialized bytes",
        "Combine input records", "Combine output records",
        "Reduce input records", "Reduce shuffle bytes",
        "Reduce output records", "Spilled Records",
    ]
    out = {}
    for k in keys:
        m = re.search(rf"{re.escape(k)}=(\d+)", log)
        if m:
            out[k.lower().replace(" ", "_")] = int(m.group(1))
    return out

def update_analysis(an_id, **kw):
    conn = db()
    sets = ", ".join(f"{k}=?" for k in kw)
    conn.execute(f"UPDATE analyses SET {sets} WHERE id=?", list(kw.values()) + [an_id])
    conn.commit()
    conn.close()

def update_dataset(ds_id, **kw):
    conn = db()
    sets = ", ".join(f"{k}=?" for k in kw)
    conn.execute(f"UPDATE datasets SET {sets} WHERE id=?", list(kw.values()) + [ds_id])
    conn.commit()
    conn.close()

def add_combiner(an_id, metric, v1, v2, pct):
    conn = db()
    conn.execute(
        "INSERT OR REPLACE INTO combiner_results VALUES (?,?,?,?,?)",
        (an_id, metric, v1, v2, pct)
    )
    conn.commit()
    conn.close()

# ============================================================
# 1. DATASETS
# ============================================================
@app.route("/api/datasets", methods=["GET"])
def api_list_datasets():
    conn = db()
    rows = conn.execute("SELECT * FROM datasets ORDER BY created_at DESC").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route("/api/datasets", methods=["POST"])
def api_upload_dataset():
    if "log_file" not in request.files:
        return jsonify({"error": "log_file required"}), 400
    log_file = request.files["log_file"]
    host_file = request.files.get("hostname_file")
    name = request.form.get("name", "Untitled")

    if not log_file.filename.endswith((".log", ".txt")):
        return jsonify({"error": "log_file must be .log or .txt"}), 400
    if host_file and not host_file.filename.endswith(".csv"):
        return jsonify({"error": "hostname_file must be .csv"}), 400

    ds_id = str(uuid.uuid4())[:8]
    ds_dir = os.path.join(DATASETS_DIR, ds_id)
    os.makedirs(ds_dir, exist_ok=True)

    log_path = os.path.join(ds_dir, "access.log")
    log_file.save(log_path)
    if os.path.getsize(log_path) == 0:
        return jsonify({"error": "Empty log file"}), 400

    with open(log_path, "r", errors="ignore") as f:
        head = f.read(4096)
    ok, msg = _sample_validate_log(head)
    if not ok:
        return jsonify({"error": f"Invalid log format: {msg}"}), 400

    host_path = None
    if host_file:
        host_path = os.path.join(ds_dir, "client_hostname.csv")
        host_file.save(host_path)

    conn = db()
    conn.execute(
        "INSERT INTO datasets (id, name, log_file, hostname_file, size_bytes) VALUES (?,?,?,?,?)",
        (ds_id, name, log_path, host_path, os.path.getsize(log_path))
    )
    conn.commit()
    conn.close()
    return jsonify({"id": ds_id, "name": name}), 201

@app.route("/api/datasets/<ds_id>", methods=["DELETE"])
def api_delete_dataset(ds_id):
    conn = db()
    row = conn.execute("SELECT * FROM datasets WHERE id=?", (ds_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Not found"}), 404
    conn.execute("DELETE FROM datasets WHERE id=?", (ds_id,))
    conn.commit()
    conn.close()
    return jsonify({"deleted": ds_id})

# ============================================================
# 2. RUN ANALYSIS
# ============================================================
@app.route("/api/analyses", methods=["POST"])
def api_run_analysis():
    data = request.json or {}
    ds_id = data.get("dataset_id")
    if not ds_id:
        return jsonify({"error": "dataset_id required"}), 400

    conn = db()
    ds = conn.execute("SELECT * FROM datasets WHERE id=?", (ds_id,)).fetchone()
    conn.close()
    if not ds:
        return jsonify({"error": "Dataset not found"}), 404

    an_id = str(uuid.uuid4())[:8]
    conn = db()
    conn.execute(
        "INSERT INTO analyses (id, dataset_id, status, started_at) VALUES (?,?,?,?)",
        (an_id, ds_id, "pending", datetime.now().isoformat())
    )
    conn.execute("UPDATE datasets SET status='processing' WHERE id=?", (ds_id,))
    conn.commit()
    conn.close()

    threading.Thread(target=_pipeline,
                     args=(an_id, ds_id, ds["log_file"], ds["hostname_file"])).start()
    return jsonify({"analysis_id": an_id}), 202

def _pipeline(an_id, ds_id, log_path, host_path):
    try:
        update_analysis(an_id, status="running")

        _log(an_id, "info", "Starting pipeline for dataset " + ds_id)
        _log(an_id, "info", "Log file: " + os.path.basename(log_path)
                          + " (" + str(os.path.getsize(log_path) // 1024) + " KB)")

        _log(an_id, "info", "Uploading log file to HDFS...")
        hdfs_put(log_path, f"/datasets/{an_id}/access.log")
        _log(an_id, "success", f"HDFS: /datasets/{an_id}/access.log ✓")

        if host_path:
            _log(an_id, "info", "Uploading hostname CSV...")
            hdfs_put(host_path, f"/datasets/{an_id}/client_hostname.csv")
            _log(an_id, "success", f"HDFS: /datasets/{an_id}/client_hostname.csv ✓")

        _log(an_id, "info", "Running Traffic Analysis job...")
        run_traffic(an_id)
        _log(an_id, "success", "Traffic Analysis: Completed ✓")

        _log(an_id, "info", "Running Security Detection (no combiner)...")
        _, log_no = run_security(an_id, with_combiner=False)
        _log(an_id, "success", "Security (no combiner): Completed ✓")

        _log(an_id, "info", "Running Security Detection (with combiner)...")
        _, log_yes = run_security(an_id, with_combiner=True)
        _log(an_id, "success", "Security (with combiner): Completed ✓")

        _log(an_id, "info", "Running Performance Analysis job...")
        run_perf(an_id)
        _log(an_id, "success", "Performance Analysis: Completed ✓")

        _log(an_id, "info", "Computing Combiner Optimization metrics...")
        nc = _extract_counters(log_no)
        wc = _extract_counters(log_yes)
        for metric in ["reduce_shuffle_bytes", "map_output_materialized_bytes",
                       "reduce_input_records", "spilled_records",
                       "reduce_output_records"]:
            v1 = nc.get(metric, 0)
            v2 = wc.get(metric, 0)
            pct = round((1 - v2 / v1) * 100, 2) if v1 else 0
            add_combiner(an_id, metric, v1, v2, pct)
        _log(an_id, "success", "Combiner Optimization: Completed ✓")

        update_analysis(an_id, status="done",
                        finished_at=datetime.now().isoformat())
        update_dataset(ds_id, status="done")
        _log(an_id, "success", "✅ Analysis completed successfully")

    except Exception as e:
        _log(an_id, "error", "❌ " + str(e))
        update_analysis(an_id, status="failed", error=str(e))
        update_dataset(ds_id, status="failed")

# ============================================================
# 3. LOGS
# ============================================================
@app.route("/api/analyses/<an_id>/logs", methods=["GET"])
def api_logs(an_id):
    with LOG_LOCK:
        logs = LOG_STORE.get(an_id, [])
    return jsonify({"logs": logs})

# ============================================================
# 4. HISTORY
# ============================================================
@app.route("/api/analyses", methods=["GET"])
def api_list_analyses():
    conn = db()
    rows = conn.execute("""
        SELECT a.*, d.name as dataset_name
        FROM analyses a JOIN datasets d ON a.dataset_id = d.id
        ORDER BY a.started_at DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route("/api/analyses/<an_id>", methods=["GET"])
def api_get_analysis(an_id):
    conn = db()
    row = conn.execute("SELECT * FROM analyses WHERE id=?", (an_id,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Not found"}), 404
    return jsonify(dict(row))

# ============================================================
# 5. RESULTS (WITH CACHE)
# ============================================================
@app.route("/api/analyses/<an_id>/overview", methods=["GET"])
def api_overview(an_id):
    cached = _cache_get(f"overview_{an_id}")
    if cached:
        return jsonify(cached)

    traffic = _read_hdfs(f"/results/{an_id}/traffic/part-*")
    status_counts = {}
    total = 0
    for line in traffic.splitlines():
        p = line.split("\t")
        if len(p) == 3 and p[0] == "STATUS":
            status_counts[p[1]] = int(p[2])
            total += int(p[2])
    ok = sum(v for k, v in status_counts.items() if k.startswith(("2", "3")))
    errors = sum(v for k, v in status_counts.items() if k.startswith(("4", "5")))

    sec = _read_hdfs(f"/results/{an_id}/security_combiner/part-*")
    sev = {"HIGH": 0, "MEDIUM": 0, "LOW": 0, "IGNORE": 0}
    for line in sec.splitlines():
        p = line.split("\t")
        if len(p) >= 6 and p[5] in sev:
            sev[p[5]] += 1

    result = {
        "total_requests": total,
        "success_rate": round(ok / total * 100, 2) if total else 0,
        "error_rate": round(errors / total * 100, 2) if total else 0,
        "suspicious_ips": sev["HIGH"] + sev["MEDIUM"],
        "high": sev["HIGH"], "medium": sev["MEDIUM"], "low": sev["LOW"],
    }
    _cache_set(f"overview_{an_id}", result)
    return jsonify(result)

@app.route("/api/analyses/<an_id>/traffic", methods=["GET"])
def api_traffic(an_id):
    cached = _cache_get(f"traffic_{an_id}")
    if cached:
        return jsonify(cached)

    out = _read_hdfs(f"/results/{an_id}/traffic/part-*")
    paths, statuses, hours = [], [], []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) != 3:
            continue
        k, key, v = p[0], p[1], int(p[2])
        if k == "PATH":
            paths.append({"path": key, "count": v})
        elif k == "STATUS":
            statuses.append({"status": key, "count": v})
        elif k == "HOUR":
            hours.append({"hour": key, "count": v})
    paths.sort(key=lambda x: -x["count"])
    statuses.sort(key=lambda x: -x["count"])
    hours.sort(key=lambda x: x["hour"])

    result = {
        "top_paths": paths[:20],
        "status_distribution": statuses,
        "hourly": hours,
    }
    _cache_set(f"traffic_{an_id}", result)
    return jsonify(result)

@app.route("/api/analyses/<an_id>/security", methods=["GET"])
def api_security(an_id):
    cached = _cache_get(f"security_{an_id}")
    if cached:
        return jsonify(cached)

    out = _read_hdfs(f"/results/{an_id}/security_combiner/part-*")
    rows = []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) >= 6:
            rows.append({"ip": p[0], "hostname": p[1], "provider": p[2],
                         "requests": int(p[3]), "failed": int(p[4]),
                         "severity": p[5]})
    rows.sort(key=lambda x: -x["requests"])
    susp = [r for r in rows if r["severity"] in ("HIGH", "MEDIUM")]

    result = {"top_suspicious": susp[:50], "total_ips": len(rows)}
    _cache_set(f"security_{an_id}", result)
    return jsonify(result)

@app.route("/api/analyses/<an_id>/performance", methods=["GET"])
def api_performance(an_id):
    cached = _cache_get(f"performance_{an_id}")
    if cached:
        return jsonify(cached)

    out = _read_hdfs(f"/results/{an_id}/perf/part-*")
    rows = []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) == 4:
            rows.append({"path": p[0], "total": int(p[1]),
                         "errors": int(p[2]), "error_rate": p[3]})
    rows.sort(key=lambda x: -x["total"])

    result = {"top_endpoints": rows[:20],
              "worst_errors": sorted(rows, key=lambda x: -x["errors"])[:20],
              "total_endpoints": len(rows)}
    _cache_set(f"performance_{an_id}", result)
    return jsonify(result)

@app.route("/api/analyses/<an_id>/combiner", methods=["GET"])
def api_combiner(an_id):
    conn = db()
    rows = conn.execute("SELECT * FROM combiner_results WHERE analysis_id=?", (an_id,)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)