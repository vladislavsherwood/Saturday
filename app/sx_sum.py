"""Сводка логов SX: пара строк [DEV2]/[OLD] → одна строка; сортировка по Σ DEV2. Запуск: python3 sx_sum.py лог… [--all]"""
import re
import sys

rows = []
for f in [a for a in sys.argv[1:] if not a.startswith("--")]:
    L = open(f).read().splitlines(); D = {}
    for l in L:
        m = re.match(r"(.*?) \[(DEV2|OLD|HOLD)\]\s+n\s+(\d+) Σ\s+([+-][\d.]+) ср\s+([+-][\d.]+) \+ (\d+)% PF ([\d.]+) без10\s+([+-][\d.]+) \| (.*?) \| мон (\d+)/(\d+) \| худш ([+-]?\d+)%", l)
        if m: D.setdefault(m.group(1).strip(), {})[m.group(2)] = m.groups()[2:]
    for k, v in D.items():
        if "DEV2" in v: rows.append((k, v.get("DEV2"), v.get("OLD")))
rows.sort(key=lambda r: -float(r[1][1]))
show = rows if "--all" in sys.argv else [r for r in rows if float(r[1][1]) > 0]
print(f"{'вариант':52s} | DEV2: n Σ ср +% без10 годы мон худш | OLD: Σ ср мон")
for k, a, b in show:
    print(f"{k[:52]:52s} | {a[0]:>5s} {a[1]:>6s} {a[2]:>6s} {a[3]:>3s}% {a[5]:>6s} {a[6]:28s} {a[7]}/{a[8]} {a[9]:>4s}% | " + (f"{b[1]:>6s} {b[2]:>6s} {b[7]}/{b[8]}" if b else "—"))
print(f"(всего вариантов {len(rows)}, в плюсе в DEV2 {sum(float(r[1][1]) > 0 for r in rows)})")
