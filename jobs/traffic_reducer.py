#!/usr/bin/env python3
import sys
from collections import defaultdict

counts = defaultdict(int)
for line in sys.stdin:
    p = line.rstrip('\n').split('\t')
    if len(p) != 3:
        continue
    kind, key, v = p
    counts[(kind, key)] += int(v)

for (kind, key), c in counts.items():
    print("{}\t{}\t{}".format(kind, key, c))