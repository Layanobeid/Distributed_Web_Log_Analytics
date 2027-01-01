import subprocess, re, os

STREAMING = "/opt/hadoop-3.2.1/share/hadoop/tools/lib/hadoop-streaming-3.2.1.jar"

def _sh(cmd, timeout=1800):
    r = subprocess.run(
        ["docker", "exec", "client", "bash", "-c", cmd],
        capture_output=True, text=True, timeout=timeout
    )
    if r.returncode != 0:
        raise Exception(f"cmd failed: {cmd[:80]}...\n{r.stderr[-500:]}")
    return r.stdout + r.stderr

def _hdfs_mkdir(path):
    _sh(f"hdfs dfs -mkdir -p {path}")

def hdfs_put(local, hdfs):
    """Copy local (Windows) file into container, then put to HDFS."""
    import subprocess
    container_path = "/tmp/" + os.path.basename(local)
    subprocess.run(["docker", "cp", local, f"client:{container_path}"], check=True)
    _sh(f"hdfs dfs -mkdir -p {os.path.dirname(hdfs)} && hdfs dfs -put -f {container_path} {hdfs}")

def _run_streaming(an_id, job_name, files, mapper, reducer, combiner=None):
    out = f"/results/{an_id}/{job_name}"
    _sh(f"hdfs dfs -rm -r {out} 2>/dev/null || true")
    
    # copy el files mn HDFS l local (/tmp/)
    for f in files.split(","):
        if f.startswith("hdfs://"):
            hdfs_path = f.replace("hdfs://namenode:9000", "")
            name = os.path.basename(hdfs_path)
            _sh(f"hdfs dfs -get -f {hdfs_path} /tmp/{name}")
    
    local_files = ",".join("/tmp/" + os.path.basename(f) for f in files.split(","))
    
    comb = f" -combiner '{combiner}'" if combiner else ""
    cmd = (
        f"hadoop jar {STREAMING} "
        f"-files {local_files} "
        f"-mapper '{mapper}' "
        f"-reducer '{reducer}'{comb} "
        f"-input /datasets/{an_id}/access.log "
        f"-output {out}"
    )
    log = _sh(cmd, timeout=3600)
    return out, log

def run_traffic(an_id):
    files = "hdfs://namenode:9000/jobs/log_parser.py,hdfs://namenode:9000/jobs/traffic_mapper.py,hdfs://namenode:9000/jobs/traffic_reducer.py"
    return _run_streaming(an_id, "traffic", files,
                          "python3 traffic_mapper.py",
                          "python3 traffic_reducer.py",
                          "python3 traffic_reducer.py")

def run_security(an_id, with_combiner=True):
    tag = "combiner" if with_combiner else "nocombiner"
    files = f"hdfs://namenode:9000/jobs/log_parser.py,hdfs://namenode:9000/jobs/security_mapper.py,hdfs://namenode:9000/jobs/security_reducer.py,hdfs://namenode:9000/datasets/{an_id}/client_hostname.csv"
    if with_combiner:
        files += ",hdfs://namenode:9000/jobs/security_combiner.py"
    return _run_streaming(an_id, f"security_{tag}", files,
                          "python3 security_mapper.py",
                          "python3 security_reducer.py",
                          "python3 security_combiner.py" if with_combiner else None)

def run_perf(an_id):
    files = "hdfs://namenode:9000/jobs/log_parser.py,hdfs://namenode:9000/jobs/perf_mapper.py,hdfs://namenode:9000/jobs/perf_reducer.py"
    return _run_streaming(an_id, "perf", files,
                          "python3 perf_mapper.py",
                          "python3 perf_reducer.py")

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

def run_all(an_id):
    run_traffic(an_id)
    _, log_no = run_security(an_id, with_combiner=False)
    _, log_yes = run_security(an_id, with_combiner=True)
    run_perf(an_id)
    return {
        "traffic_output": f"/results/{an_id}/traffic",
        "security_nocombiner": f"/results/{an_id}/security_nocombiner",
        "security_combiner": f"/results/{an_id}/security_combiner",
        "perf_output": f"/results/{an_id}/perf",
        "counters": {
            "no_combiner": _extract_counters(log_no),
            "with_combiner": _extract_counters(log_yes),
        }
    }