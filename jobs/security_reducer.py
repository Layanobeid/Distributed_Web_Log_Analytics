#!/usr/bin/env python3
import sys
from collections import defaultdict

stats = defaultdict(lambda: {'req': 0, 'fail': 0, 'provider': 'unknown', 'hostname': ''})

for line in sys.stdin:
    p = line.rstrip('\n').split('\t')
    if len(p) != 5:
        continue
    kind, ip, provider, hostname, v = p
    s = stats[ip]
    s['provider'] = provider
    s['hostname'] = hostname or s['hostname']
    if kind == 'FAIL':
        s['fail'] += int(v)
    else:
        s['req'] += int(v)

def classify(provider, failed, total):
    if provider == 'crawler':
        return 'IGNORE'
    if provider == 'cloud' and failed >= 5:
        return 'HIGH'
    if failed >= 5 or total >= 100:
        return 'MEDIUM'
    return 'LOW'

for ip, s in stats.items():
    sev = classify(s['provider'], s['fail'], s['req'])
    print("{}\t{}\t{}\t{}\t{}\t{}".format(
        ip, s['hostname'] or '-', s['provider'],
        s['req'], s['fail'], sev))