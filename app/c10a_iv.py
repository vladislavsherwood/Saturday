"""c10a: сводка истории сделок опционов Deribit (c10a_data.py) -> cache/c10a_opt.json:
  atm[cur][date]  — IV около денег (|ln K/S| < 0,05), срок 14–45 дн (иначе 5–60), медиана сделок дня; n — число сделок;
  smile[cur][год][z-корзина] — медиана IV сделки / ATM дня, z = ln(K/S) / (ATM·√T), срок 5–45 дн;
  spr[cur][год][z-корзина] — эффективный полуспред тейкера к mark: продажа (mark − цена)/mark, покупка (цена − mark)/mark (медиана и p75)."""
import json, gzip, math, datetime as dt, statistics as stx, collections
RAW = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10a/'
MON = {m: i + 1 for i, m in enumerate(['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'])}
def parse(nm):
    a = nm.split('-'); u = a[0].replace('_USDC', ''); s = a[1]; d, mo, y = int(s[:-5]), MON[s[-5:-2]], 2000 + int(s[-2:])
    return u, dt.datetime(y, mo, d, 8, tzinfo=dt.timezone.utc).timestamp() * 1000, float(a[2].replace('d', '.')), a[3]
ZB = [-4, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 4]
def zbin(z):
    for k in range(len(ZB) - 1):
        if ZB[k] <= z < ZB[k + 1]: return (ZB[k] + ZB[k + 1]) / 2
    return None
out = {'atm': {}, 'n': {}, 'smile': {}, 'spr': {}, 'smile_all': {}, 'term': {}}
files = {'BTC': ['BTC'], 'ETH': ['ETH'], 'SOL': ['USDC', 'SOL']}
for cur, fl in files.items():
    S = collections.defaultdict(list); P = collections.defaultdict(list); A = {}; NN = {}; SA = collections.defaultdict(list); TS = collections.defaultdict(list)
    for f in fl:
        try: raw = json.load(gzip.open(RAW + f'raw_{f}.json.gz', 'rt'))
        except FileNotFoundError: continue
        for day, tr in raw.items():
            rows = []
            for ts, nm, px, mk, iv, ix, dr, am in tr:
                try: u, ex, K, cp = parse(nm)
                except Exception: continue
                if u != cur or not iv or not ix: continue
                T = (ex - ts) / 864e5
                if T < 2 or T > 90: continue
                rows.append((T, math.log(K / ix), iv / 100, cp, px, mk, dr))
            if not rows: continue
            a = [r[2] for r in rows if abs(r[1]) < 0.05 and 14 <= r[0] <= 45] or [r[2] for r in rows if abs(r[1]) < 0.05 and 5 <= r[0] <= 60]
            if len(a) < 2: continue
            atm = stx.median(a); A[day] = atm; NN[day] = len(rows); yr = day[:4]
            for T, m, iv, cp, px, mk, dr in rows:
                if not (5 <= T <= 45): continue
                z = m / (atm * math.sqrt(T / 365)); b = zbin(z)
                if b is None: continue
                otm = (cp == 'P' and m < 0) or (cp == 'C' and m >= 0)
                S[(yr, b)].append(iv / atm); SA[b].append(iv / atm)
                if otm and mk and mk > 0: P[(yr, b)].append((mk - px) / mk if dr < 0 else (px - mk) / mk)
            for T, m, iv, cp, px, mk, dr in rows:  # срок: ATM IV по корзинам срока / ATM 14–45
                if abs(m) < 0.05: TS[min([3, 7, 14, 30, 60], key=lambda x: abs(x - T))].append(iv / atm)
    out['atm'][cur] = A; out['n'][cur] = NN
    out['smile'][cur] = {}; out['spr'][cur] = {}
    for (yr, b), v in sorted(S.items()):
        if len(v) >= 5: out['smile'][cur].setdefault(yr, {})[str(b)] = [round(stx.median(v), 4), len(v)]
    for (yr, b), v in sorted(P.items()):
        if len(v) >= 5: v = sorted(v); out['spr'][cur].setdefault(yr, {})[str(b)] = [round(stx.median(v), 4), round(v[int(0.75 * len(v))], 4), len(v)]
    out['smile_all'][cur] = {str(b): [round(stx.median(v), 4), len(v)] for b, v in sorted(SA.items()) if len(v) >= 5}
    out['term'][cur] = {str(k): [round(stx.median(v), 4), len(v)] for k, v in sorted(TS.items())}
    print(cur, 'дат', len(A), 'с', min(A) if A else None, 'по', max(A) if A else None)
json.dump(out, open('/home/user/Saturday/app/cache/c10a_opt.json', 'w'))
for cur in out['smile_all']:
    print(cur, 'улыбка (z: IV/ATM)', {k: v[0] for k, v in out['smile_all'][cur].items()})
    print(cur, 'срок', out['term'][cur])
