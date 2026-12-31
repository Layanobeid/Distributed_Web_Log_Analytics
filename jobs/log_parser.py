# log_parser.py — split-based parser (a7san lel Combined Log Format)
def parse_line(line):
    line = line.strip()
    if not line:
        return None
    # combined: ip - - [time] "METHOD PATH HTTP/x" status size "ref" "ua" "extra"
    p = line.split('"')
    if len(p) < 3:
        return None
    # p[0] = "ip - - [time] "
    # p[1] = "GET /path HTTP/1.1"
    # p[2] = " 200 30577 "
    # p[3] = referrer, p[4] = " " ...
    pre = p[0].strip().split()
    if len(pre) < 1:
        return None
    ip = pre[0]
    # time = between [ and ]
    if '[' not in p[0] or ']' not in p[0]:
        return None
    time = p[0].split('[')[1].split(']')[0]
    req = p[1].split()
    if len(req) < 2:
        return None
    method = req[0]
    path = req[1]
    post = p[2].strip().split()
    if len(post) < 1:
        return None
    status = post[0]
    size = post[1] if len(post) > 1 else '-'
    ua = p[5] if len(p) > 5 else ''
    return {'ip': ip, 'time': time, 'hour': time[:11], 'method': method,
            'path': path, 'status': status, 'size': size, 'ua': ua}