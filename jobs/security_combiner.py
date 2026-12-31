#!/usr/bin/env python3
import sys
from collections import defaultdict

counts = defaultdict(int)
for line in sys.stdin:
    p = line.rstrip('\n').split('\t')
    if len(p) != 5:
        continue
    kind, ip, provider, hostname, v = p
    counts[(kind, ip, provider, hostname)] += int(v)

for (kind, ip, provider, hostname), c in counts.items():
    print("{}\t{}\t{}\t{}\t{}".format(kind, ip, provider, hostname, c))