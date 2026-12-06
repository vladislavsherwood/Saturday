"""c19 круг 4: (1) ETH/SOL — выигрыш входа на каскаде к закрытию дня (сигнал свой / BTC); (2) плацебо для разовой суммы:
та же лесенка, но вход не на каскаде, а по закрытию дня (цена ≤ уровня) или в случайный 5-мин момент дня."""
import sys, numpy as np, pandas as pd, statistics as st, datetime
import c19_lib as L, c19_data as D, c19_ls as S
sys.stdout = open(L.LOG + "r4.txt", "w", buffering=1)
fng = D.FNG(); TE = (L.TUNE_END - pd.Timestamp("1970-01-01")).days
G = {"PV60y3": dict(W=60, Y=3, oi=False), "PV15y2k3": dict(W=15, Y=2, k=3, oi=False), "PV60y4": dict(W=60, Y=4, oi=False), "PV30y3k3": dict(W=30, Y=3, k=3, oi=False),
     "OI60x1y2": dict(W=60, X=1, Y=2), "OI15x1y1": dict(W=15, X=1, Y=1), "OI30x0.5y2": dict(W=30, X=0.5, Y=2)}
print("== (1) выигрыш к закрытию дня, средн/день по всем дням страха (день без сигнала = 0), %; подбор | проверка ==")
for sym in ("BTCUSDT", "ETHUSDT", "SOLUSDT"):
    d = S.DY[sym]; fd = {th: [x for x in d.index if fng.get(x, 99) < th and x - d.index[0] > 8] for th in (10, 16, 21)}
    for gn, g in G.items():
        for sig in ("own", "BTC"):
            if sym == "BTCUSDT" and sig == "BTC": continue
            if sym != "BTCUSDT" and not g.get("oi", True) is False and sig == "own" and False: pass
            e = S.evp(sym if sig == "own" else "BTCUSDT", sym, g); first = e.groupby("day").px.first()
            out = []
            for th in (10, 16, 21):
                for part in (0, 1):
                    days = [x for x in fd[th] if (x < TE) == (part == 0)]
                    if g.get("oi", True) is not False: days = [x for x in days if x >= 18506 + (0 if sig == "BTC" or sym == "BTCUSDT" else 456)]
                    gg = [np.log(d.at[x, "c"] / first[x]) if x in first.index else 0.0 for x in days]
                    hit = sum(x in first.index for x in days)
                    out.append(f"{np.mean(gg)*100:+.2f}% ({hit}/{len(days)})" if days else "—")
            print(f"{sym[:3]} {gn:10s} сигнал {sig:3s} | <10: {out[0]} | {out[1]}   ≤15: {out[2]} | {out[3]}   ≤20: {out[4]} | {out[5]}")
# (2) плацебо
E, broad = S.starts(); tune = [t for t in E if t < TE]; chk = [t for t in E if t >= TE]
rng = np.random.default_rng(7)
def placebo_events(kind, seed=0):
    """подмена событий: 'close' — каждый день по закрытию; 'rand' — один случайный 5-мин момент каждого дня"""
    r = np.random.default_rng(seed)
    for s in S.SYMS:
        d = S.DY[s]; m = L.load(s)
        if kind == "close": df = pd.DataFrame({"day": d.index.values, "px": d.c.values, "t": 0})
        else:
            i = (d.i0.values + (r.random(len(d)) * d.nb.values).astype(int)).clip(0, len(m) - 2)
            df = pd.DataFrame({"day": d.index.values, "px": m.o.values[i + 1] * 1.001, "t": 0})
        for sig in (s, "BTCUSDT"):
            for gn in ("PLACEBO",):
                S._EV[(sig, s, ("PLACEBO", kind, seed))] = df
def summ(sample, sc, H):
    base = {t: S.run(t, "A", H) for t in sample}
    r = [S.run(t, sc, H) for t in sample]; rel = [x["val"] / base[t]["val"] for x, t in zip(r, sample)]
    return np.mean(np.log(rel)), st.median([x["avg"] for x in r]), sum(x > 1 for x in rel)
class K(dict):
    pass
print("\n== (2) плацебо разовой суммы: ср.лог к A (подбор год | проверка 180 | broad 180), медиана средней цены; f0=1/4, n=2/3, gap=1, dl=120 ==")
for k in (0, 0.05, 0.10):
    for n in (2, 3):
        row = []
        for gn in ("PV30y3k3", "PV60y4", "PV15y2k3", "close", "rand0", "rand1", "rand2"):
            if gn in G: sc = dict(g=G[gn], own=False, f0=0.25, n=n, k=k, gap=1, dl=120)
            else:
                kind = "close" if gn == "close" else "rand"; seed = 0 if gn == "close" else int(gn[-1])
                placebo_events(kind, seed)
                sc = dict(g={"PLACEBO": kind, "seed": seed}, own=True, f0=0.25, n=n, k=k, gap=1, dl=120)
                # evp ищет ключ по sorted(g.items()) → подменим ключ
                for s in S.SYMS: S._EV[(s, s, tuple(sorted(sc["g"].items())))] = S._EV[(s, s, ("PLACEBO", kind, seed))]
            a = summ(tune, sc, 365); b = summ(chk, sc, 180); c = summ(broad, sc, 180)
            row.append(f"{gn}: {a[0]:+.3f}/{b[0]:+.3f}/{c[0]:+.3f} ср {a[1]:+.0%}")
        print(f"k={k} n={n} | " + " | ".join(row))
