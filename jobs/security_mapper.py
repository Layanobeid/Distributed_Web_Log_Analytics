#!/usr/bin/env python3
import sys,os
sys.path.insert(0, '.')
from log_parser import parse_line
hostmap = {}
if os.path.exists('client_hostname.csv'):
    with open('client_hostname.csv', encoding='utf-8', errors='ignore') as f:
        for line in f:
            if line.startswith('client,'):
                continue
            p = line.rstrip('\n').split(',', 1)
            if len(p) < 2:
                continue
            ip = p[0].strip()
            rest = p[1]
            host = rest.split(',', 1)[0].strip()
            if 'Unknown host' in host or host == ip:
                host = ''
            hostmap[ip] = host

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

for line in sys.stdin:
    d = parse_line(line)
    if not d:
        continue
    ip = d['ip']
    host = hostmap.get(ip, '')
    provider = classify_provider(host) if host else 'unknown'
    host_display = host if host and 'unknown' not in host.lower() else ''
    print("REQ\t{}\t{}\t{}\t1".format(ip, provider, host_display))
    if d['status'] in ('401', '403'):
        print("FAIL\t{}\t{}\t{}\t1".format(ip, provider, host_display))