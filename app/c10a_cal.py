"""c10a круг 1: калибровка IV — ATM (сделки Deribit, 14–45 дн) против DVOL (rA) и против реализованной вол 30 дн (k), по годам. Вход cache/c10a_opt.json (или путь в argv[1])."""
import json, sys, math, datetime as dt, statistics as sx
OPT = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/home/user/Saturday/app/cache/c10a_opt.json'))
P = json.load(open('/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10a/px.json'))
M = json.load(open('/home/user/Saturday/app/cache/op_mkt.json'))
day = lambda s: int(round(dt.datetime.fromisoformat(s).replace(tzinfo=dt.timezone.utc).timestamp() / 86400))
res = {}
for cur, key in [('BTC', 'DVOL_BTC'), ('ETH', 'DVOL_ETH'), ('SOL', None)]:
    A = OPT['atm'].get(cur, {}); X = P[cur]; ti = {t: i for i, t in enumerate(X['t'])}; c = X['c']
    DV = {day(d): v for d, v in zip(M[key]['d'], M[key]['c'])} if key else {}
    def rv(i):
        if i < 31: return None
        s = sum(math.log(c[k] / c[k - 1]) ** 2 for k in range(i - 29, i + 1)); return math.sqrt(s / 30 * 365)
    byY = {}
    for d, a in A.items():
        t = day(d) - 1  # сделки дня d (с 00:00) ~ закрытие дня d−1
        i = ti.get(t)
        if i is None: continue
        r = rv(i); dv = DV.get(t)
        y = d[:4]; b = byY.setdefault(y, {'k': [], 'rA': []})
        if r: b['k'].append(a / r)
        if dv: b['rA'].append(a / (dv / 100))
    print(cur)
    allk, allr = [], []
    for y, b in sorted(byY.items()):
        allk += b['k']; allr += b['rA']
        print(f"  {y}: n {len(b['k'])}  ATM/RV30 медиана {sx.median(b['k']) if b['k'] else float('nan'):.3f}  ATM/DVOL {sx.median(b['rA']) if b['rA'] else float('nan'):.3f}")
    pre = [v for y, b in byY.items() if y < '2021' for v in b['k']]
    res[cur] = {'k_all': sx.median(allk) if allk else None, 'k_pre2021': sx.median(pre) if pre else None, 'rA': sx.median(allr) if allr else None}
    print('  итого', res[cur])
json.dump(res, open('/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10a/cal.json', 'w'))
