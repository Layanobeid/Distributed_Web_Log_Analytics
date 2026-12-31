from flask import Flask, jsonify
from flask_cors import CORS
from hdfs_reader import hdfs_cat
import os, json, re

app = Flask(__name__)
CORS(app)

CACHE_DIR = os.path.join(os.path.dirname(__file__), "cache")
os.makedirs(CACHE_DIR, exist_ok=True)

def cached(name):
    p = os.path.join(CACHE_DIR, name + ".json")
    if os.path.exists(p):
        with open(p) as f:
            return json.load(f)
    return None

def save_cache(name, data):
    p = os.path.join(CACHE_DIR, name + ".json")
    with open(p, "w") as f:
        json.dump(data, f)

# ---------- OVERVIEW ----------
@app.route("/api/overview")
def overview():
    c = cached("overview")
    if c: return jsonify(c)

    # Traffic totals
    traffic = hdfs_cat("/results/traffic/part-00000")
    status_counts = {}
    total_requests = 0
    for line in traffic.splitlines():
        p = line.split("\t")
        if len(p) == 3 and p[0] == "STATUS":
            status_counts[p[1]] = int(p[2])
            total_requests += int(p[2])

    ok = status_counts.get("200", 0)
    errors = sum(v for k, v in status_counts.items() if k.startswith(("4", "5")))
    err_rate = round(errors / total_requests * 100, 2) if total_requests else 0

    # Security totals
    sec = hdfs_cat("/results/security_combiner/part-*")
    high = medium = low = 0
    suspicious_ips = 0
    for line in sec.splitlines():
        p = line.split("\t")
        if len(p) >= 6:
            sev = p[5]
            if sev == "HIGH": high += 1
            elif sev == "MEDIUM": medium += 1
            elif sev == "LOW": low += 1
            if sev in ("HIGH", "MEDIUM"): suspicious_ips += 1

    data = {
        "total_requests": total_requests,
        "success_rate": round(ok / total_requests * 100, 2) if total_requests else 0,
        "error_rate": err_rate,
        "suspicious_ips": suspicious_ips,
        "high": high, "medium": medium, "low": low,
    }
    save_cache("overview", data)
    return jsonify(data)

# ---------- TRAFFIC ----------
@app.route("/api/traffic")
def traffic():
    c = cached("traffic")
    if c: return jsonify(c)

    out = hdfs_cat("/results/traffic/part-00000")
    paths, statuses, hours = [], [], []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) != 3: continue
        kind, key, v = p[0], p[1], int(p[2])
        if kind == "PATH": paths.append({"path": key, "count": v})
        elif kind == "STATUS": statuses.append({"status": key, "count": v})
        elif kind == "HOUR": hours.append({"hour": key, "count": v})

    paths.sort(key=lambda x: -x["count"])
    statuses.sort(key=lambda x: -x["count"])
    hours.sort(key=lambda x: x["hour"])

    data = {
        "top_paths": paths[:20],
        "status_distribution": statuses,
        "hourly": hours,
    }
    save_cache("traffic", data)
    return jsonify(data)

# ---------- SECURITY ----------
@app.route("/api/security")
def security():
    c = cached("security")
    if c: return jsonify(c)

    out = hdfs_cat("/results/security_combiner/part-*")
    rows = []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) >= 6:
            rows.append({
                "ip": p[0],
                "hostname": p[1],
                "provider": p[2],
                "requests": int(p[3]),
                "failed": int(p[4]),
                "severity": p[5],
            })

    rows.sort(key=lambda x: -x["requests"])
    # top 50 suspicious
    suspicious = [r for r in rows if r["severity"] in ("HIGH", "MEDIUM")]
    suspicious.sort(key=lambda x: (-x["requests"] if x["severity"] != "HIGH" else -999999))

    data = {
        "top_suspicious": suspicious[:50],
        "total_ips": len(rows),
        "providers": _count_providers(rows),
    }
    save_cache("security", data)
    return jsonify(data)

def _count_providers(rows):
    d = {}
    for r in rows:
        d[r["provider"]] = d.get(r["provider"], 0) + 1
    return d

# ---------- PERFORMANCE ----------
@app.route("/api/performance")
def performance():
    c = cached("performance")
    if c: return jsonify(c)

    out = hdfs_cat("/results/perf/part-*")
    rows = []
    for line in out.splitlines():
        p = line.split("\t")
        if len(p) == 4:
            rows.append({
                "path": p[0],
                "total": int(p[1]),
                "errors": int(p[2]),
                "error_rate": p[3],
            })

    rows.sort(key=lambda x: -x["total"])
    top = rows[:20]
    worst_err = sorted(rows, key=lambda x: -x["errors"])[:20]

    data = {"top_endpoints": top, "worst_errors": worst_err, "total_endpoints": len(rows)}
    save_cache("performance", data)
    return jsonify(data)

# ---------- OPTIMIZATION ----------
@app.route("/api/optimization")
def optimization():
    c = cached("optimization")
    if c: return jsonify(c)

    data = {
        "no_combiner": {
            "map_output_records": 10371065,
            "map_output_bytes": 310615363,
            "map_output_materialized": 331357649,
            "reduce_input_records": 10371065,
            "reduce_shuffle_bytes": 331357649,
            "reduce_output_records": 258600,
            "spilled_records": 20742130,
        },
        "with_combiner": {
            "map_output_records": 10371065,
            "map_output_bytes": 310615363,
            "map_output_materialized": 10085021,
            "combine_input_records": 10371065,
            "combine_output_records": 315494,
            "reduce_input_records": 315494,
            "reduce_shuffle_bytes": 10085021,
            "reduce_output_records": 258600,
            "spilled_records": 630988,
        },
        "improvements": {
            "shuffle_reduction_pct": round((1 - 10085021 / 331357649) * 100, 2),
            "reduce_input_reduction_pct": round((1 - 315494 / 10371065) * 100, 2),
            "spilled_reduction_pct": round((1 - 630988 / 20742130) * 100, 2),
            "output_identical": True,
        }
    }
    save_cache("optimization", data)
    return jsonify(data)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)