#!/usr/bin/env python3
import sys
sys.path.insert(0, '.')
from log_parser import parse_line

for line in sys.stdin:
    d = parse_line(line)
    if not d:
        continue
    print("HOUR\t{}\t1".format(d['hour']))
    print("PATH\t{}\t1".format(d['path']))
    print("STATUS\t{}\t1".format(d['status']))