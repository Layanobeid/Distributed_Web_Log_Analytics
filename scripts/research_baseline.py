#!/usr/bin/env python3
"""
Research Baseline — Single-machine Python analysis
Analyzes the SAME log file as WebGuard, using the SAME logic,
but WITHOUT Hadoop (no distributed processing).

Purpose: prove that WebGuard gives identical results to a
non-distributed research implementation.
"""
import re, sys, os
from collections import defaultdict

# --- parser (same as log_parser.py in WebGuard) ---
def parse_line(line):
    line = line.strip()
    if not line: return None
    p = line.split('"')
    if len(p) < 3: return None
    pre = p[0].strip().split()
    if len(pre) < 1: return None
    ip = pre[0]
    if '[' not in p[0] or ']' not in p[0]: return None
    time = p[0].split('[')[1].split(']')[0]
    req = p[1].split()
    if len(req) < 2: return None
    method = req[0]; path = req[1]
    post = p[2].strip().split()
    if len(post) < 1: return None
    status = post[0]
    size = post[1] if len(post) > 1 else '-'
    ua = p[5] if len(p) > 5 else ''
    return {'ip': ip, 'time': time, 'hour': time[:11], 'method': method,
            'path': path, 'status': status, 'size': size, 'ua': ua}

# --- classifier (same as security_mapper.py) ---
def classify_provider(host):
    h = host.lower()
    if 'ahrefs' in h or 'msnbot' in h or 'bingbot' in h or 'googlebot' in h or 'ahrefsbot' in h:
        return 'crawler'
    if 'shatel' in h or 'sabanet' in h or 'parsonline' in h or '.ir' in h:
        return 'iran'
    if 'ovh' in h or 'scw.cloud' in h or 'datapacket' in h or 'colocrossing' in h:
        return 'cloud'
    if 'unknown' in h or h == '-' or h == '':
        return 'unknown'
    return 'other'

# --- load hostname lookup ---
hostmap = {}
if len(sys.argv) > 2:
    csv_path = sys.argv[2]
    if os.path.exists(csv_path):
        with open(csv_path, encoding='utf-8', errors='ignore') as f:
            for line in f:
                if line.startswith('client,'): continue
                p = line.rstrip('\n').split(',', 1)
                if len(p) < 2: continue
                ip = p[0].strip()
                host = p[1].split(',', 1)[0].strip()
                if 'Unknown host' in host or host == ip:
                    host = ''
                hostmap[ip] = host

# --- analyze ---
stats = defaultdict(lambda: {'req': 0, 'fail': 0, 'provider': 'unknown', 'hostname': ''})
path = sys.argv[1] if len(sys.argv) > 1 else 'data/sample_suspicious.log'

print(f"Analyzing: {path}")
print(f"CSV: {sys.argv[2] if len(sys.argv) > 2 else '(none)'}")
print("=" * 60)

with open(path, encoding='utf-8', errors='ignore') as f:
    for line in f:
        d = parse_line(line)
        if not d: continue
        ip = d['ip']
        host = hostmap.get(ip, '')
        provider = classify_provider(host) if host else 'unknown'
        s = stats[ip]
        s['provider'] = provider
        s['hostname'] = host or s['hostname']
        s['req'] += 1
        if d['status'] in ('401', '403'):
            s['fail'] += 1

# --- classify severity (same as security_reducer.py) ---
def classify(provider, failed, total):
    if provider == 'crawler': return 'IGNORE'
    if provider == 'cloud' and failed >= 5: return 'HIGH'
    if failed >= 5 or total >= 100: return 'MEDIUM'
    return 'LOW'

print("\nRESULTS (research baseline — no Hadoop):")
print(f"{'IP':<18} {'Hostname':<35} {'Provider':<10} {'Req':<8} {'Fail':<6} {'Severity'}")
print("-" * 100)
for ip, s in sorted(stats.items(), key=lambda x: -x[1]['req']):
    sev = classify(s['provider'], s['fail'], s['req'])
    print(f"{ip:<18} {(s['hostname'] or '-'):<35} {s['provider']:<10} {s['req']:<8} {s['fail']:<6} {sev}")

print("\n" + "=" * 60)
print(f"Total unique IPs: {len(stats)}")