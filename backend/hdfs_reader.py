import subprocess
import json

def hdfs_cat(path):
    """Read a file from HDFS via docker exec client"""
    cmd = ["docker", "exec", "client", "hdfs", "dfs", "-cat", path]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if result.returncode != 0:
        raise Exception("HDFS read failed: " + result.stderr)
    return result.stdout

def hdfs_ls(path):
    cmd = ["docker", "exec", "client", "hdfs", "dfs", "-ls", path]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    return result.stdout