"""c19 круг 1: сетка детектора на BTC, цена входа против альтернатив в дни страха (подбор до 2022-07 / проверка после)."""
import sys, itertools, numpy as np, pandas as pd
import c19_lib as L, c19_data as D
sys.stdout = open(L.LOG + "r1.txt", "w", buffering=1) if "-q" in sys.argv else sys.stdout
sym = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "BTCUSDT"
m = L.load(sym); d = L.daily(sym); fng = D.FNG()
d["fng"] = [fng.get(x, np.nan) for x in d.index]
t_oi = m.t[m.oi.notna()].iloc[0] // 86_400_000
TE = (L.TUNE_END - pd.Timestamp("1970-01-01")).days
FS = {"<10": d.index[d.fng < 10], "≤15": d.index[d.fng <= 15], "≤20": d.index[d.fng <= 20]}
def sets(oi):
    o = {}
    for nm, ix in FS.items():
        ix = ix[ix >= t_oi] if oi else ix[(ix >= d.index[0] + 8)]
        o[nm] = (ix[ix < TE], ix[ix >= TE])
    return o
def lg(a, b): return np.log(np.asarray(a, float) / np.asarray(b, float))
# базы на день: выигрыш = лог(закрытие / цена входа)
def base(days):
    x = d.loc[days]
    r = {"открытие": lg(x.c, x.o), "VWAP": lg(x.c, x.vwap), "случайный час": lg(x.c, x.hr), "минимум (потолок)": lg(x.c, x.l)}
    for k in (3, 5, 8):
        lim = x.pc * (1 - k / 100); r[f"лимит −{k}% от вчера"] = np.where(x.l <= lim, lg(x.c, lim), 0.0)
    return r
def run(days, ev, delay=1, slip=0.001):
    """первый сигнал дня → вход; иначе по закрытию (0)"""
    e = pd.Series(ev, index=m.day.values[ev]); first = e.groupby(level=0).first()
    g = []; hit = 0; low10 = 0; nh = 0
    for dd in days:
        if dd in first.index:
            px, j = L.entry(m, first[dd], delay, slip)
            if j <= d.at[dd, "i1"] + 1 and np.isfinite(px):
                g.append(lg(d.at[dd, "c"], px)); hit += 1
                rng = d.at[dd, "h"] - d.at[dd, "l"]; low10 += (px / (1 + slip) - d.at[dd, "l"]) <= 0.1 * rng; continue
        g.append(0.0)
    g = np.array(g)
    return dict(n=len(days), hit=hit, mean=g.mean() * 100 if len(g) else np.nan, mh=(g[g != 0].mean() * 100 if hit else np.nan), med=(np.median(g[g != 0]) * 100 if hit else np.nan),
                win=(g[g != 0] > 0).mean() if hit else np.nan, low10=low10 / hit if hit else np.nan)
def fmt(r): return f"дн {r['n']:3d} сигн {r['hit']:3d} | средн/день {r['mean']:+5.2f}% | в днях с сигналом средн {r['mh']:+5.2f}% мед {r['med']:+5.2f}% лучше закр {r['win']:.0%} | в нижних 10% дня {r['low10']:.0%}"
print(f"== {sym}: OI с {pd.to_datetime(t_oi, unit='D').date()}; выигрыш к дневному закрытию, % (лог) ==")
for oi in (True, False):
    S = sets(oi)
    print(f"\n#### {'с OI' if oi else 'без OI (цена/объём/продажи), с 2017'} ####")
    for nm, (a, b) in S.items():
        print(f"\n-- страх {nm}: подбор {len(a)} дн, проверка {len(b)} дн. Базы (подбор | проверка), средн/день:")
        ba, bb = base(a), base(b)
        for k in ba:
            print(f"   {k:22s} {np.mean(ba[k])*100:+5.2f}% | {np.mean(bb[k])*100:+5.2f}%")
    grid = []
    if oi:
        for W, X, Y in itertools.product((5, 15, 30, 60), (0.5, 1, 2, 3), (0.5, 1, 2, 3)):
            grid.append(dict(W=W, X=X, Y=Y))
        for W, X, Y, k, s in itertools.product((15, 60), (1, 2), (1, 2), (3, 6), (1, 0.4)):
            if k or s < 1: grid.append(dict(W=W, X=X, Y=Y, k=k, s=s))
    else:
        for W, Y, k, s in itertools.product((15, 30, 60), (1, 2, 3, 4), (0, 3, 6), (1, 0.4)):
            grid.append(dict(W=W, Y=Y, k=k, s=s, oi=False))
    rows = []
    for g in grid:
        ev = L.events(sym, **g)
        r = {nm: (run(a, ev), run(b, ev)) for nm, (a, b) in S.items()}
        rows.append((g, r))
    print(f"\nвариантов: {len(grid)}; сортировка по подбору ≤20 (средн/день); строки: подбор || проверка")
    rows.sort(key=lambda x: -x[1]["≤20"][0]["mean"])
    ra = [x[1]['≤20'][0]['mean'] for x in rows]; rb = [x[1]['≤20'][1]['mean'] for x in rows]
    print(f'все варианты ≤20: подбор мед {np.median(ra):+.2f}% (p10 {np.percentile(ra,10):+.2f}, p90 {np.percentile(ra,90):+.2f}); проверка мед {np.median(rb):+.2f}% (p10 {np.percentile(rb,10):+.2f}, p90 {np.percentile(rb,90):+.2f}); корр. подбор/проверка {np.corrcoef(ra,rb)[0,1]:+.2f}')
    for gr in rows[:12] + [None] + rows[-4:]:
        if gr is None: print("   …"); continue
        g, r = gr
        print(f"{str({k: v for k, v in g.items() if k != 'oi'}):45s}")
        for nm in ("<10", "≤15", "≤20"):
            print(f"   {nm:4s} {fmt(r[nm][0])} || {fmt(r[nm][1])}")
