#!/usr/bin/env python3
import sys
from collections import defaultdict

stats = defaultdict(lambda: {'total': 0, 'errors': 0})
for line in sys.stdin:
    p = line.rstrip('\n').split('\t')
    if len(p) != 3:
        continue
    path, status, v = p
    s = stats[path]
    s['total'] += int(v)
    if status[0] in ('4', '5'):
        s['errors'] += int(v)

for path, s in stats.items():
    err = (s['errors'] / s['total'] * 100) if s['total'] else 0
    print("{}\t{}\t{}\t{:.2f}%".format(path, s['total'], s['errors'], err))