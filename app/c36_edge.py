"""c36: край плеча паники/разворота (дно ×2): жёсткие обвалы −30/−35/−40/−50% сверх минимума дня, доход (медиана, p10, старты с 2022), просадка, дорогой заём. Запуск: c36_edge.py <портфель> <набор>"""
import sys; _a = sys.argv[1:]; sys.argv = ["c36_lev.py", "", "", "", "x"]
src = open(__file__.replace("_edge", "_lev")).read(); exec(src[:src.index("R = {}; t =")])
import wk_r4  # noqa
pn, nm = _a; P = I6.LP(U if pn == "U" else SETS[pn]); I = G["IDX"]; ST_ = [int(x) for x in WK.STARTS]; WA = WK.wage(P); k = I6.cfg(P, WT=(0.5, 0.5), SPL=C3M.SPLIT); MK = np.ones(len(P.B.coins)); i22 = [i for i, x in enumerate(ST_) if I[x].year >= 2022]; b = None
def med(x): return float(np.median(np.log(x)))
for lp in (1.0, 1.45, 1.5, 1.6, 1.7, 1.8):
    lb = 1.0 if lp == 1.0 else 2.0; S, L = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lb=lb, lp=lp, lr=lp); setv(nm); Lm = P.B.levmat(L); liq = {v: 0 for v in (1.0, .7, .65, .6, .5)}; low = 9; F = {}
    for lag in (-1, 0, 1):
        A, Gr = P.mats(S, all_lag=lag); W = P.W * 0.2; W = I6.sh(W, lag, 0.0) if lag else W; run = lambda s, v, r=0.11: WK.sim(P, A, Gr, W, Lm, s, v, k, r / 365, MK, WA, W75)  # noqa: E731
        for v in liq:
            q = [run(s, v) for s in ST_]; liq[v] += sum(x[0] > 0 for x in q)
            if v == 1.0: F[lag] = np.array([1 + x[1] for x in q]); low = min(low, min(x[2] for x in q))
        if lag == 0: F["20"] = np.array([1 + run(s, 1.0, .20)[1] for s in ST_])
    rec = np.zeros((len(I), 5)); G["ST"]["rec"] = rec; setv(nm); G["ST"]["rec"] = rec; A, Gr = P.mats(S, all_lag=0); WK.sim(P, A, Gr, P.W * 0.2, Lm, ST_[0], 1.0, k, 0.11 / 365, MK, WA, W75); G["ST"]["rec"] = None
    eq = rec[:, 1] + rec[:, 2] - rec[:, 3]; ok = (rec[:, 1] > 0) & (np.arange(len(I)) > ST_[0] + 365); eq = eq[ok]; lev = float(np.nanmax(rec[ok, 1] / np.maximum(eq, 1e-9))); inv = np.cumsum(np.isfinite(P.B.C).sum(axis=1) * 2.0)[ok]; pay = np.diff(inv, prepend=inv[0]); nav = np.cumprod(np.r_[1, (eq[1:] - pay[1:]) / eq[:-1]]); dd = float((1 - nav / np.maximum.accumulate(nav)).max())
    o = dict(m=min(med(F[l]) for l in (-1, 0, 1)), p10=float(np.percentile(np.log(F[0]), 10)), h2=med(F[0][i22]), r20=med(F["20"]))
    if lp == 1.45: b = o
    print(f"{pn} {nm} {lb:g}/{lp:<4g} ликв 0/−30/−35/−40/−50%: {'/'.join(str(x) for x in liq.values())} из {3 * len(ST_)} | запас {low:.2f} | просадка {dd * 100:.0f}% плечо счёта до ×{lev:.2f} | {' '.join(f'{n} {x:+.3f}' for n, x in o.items())}" + (" | к 1,45: " + " ".join(f"{n} {o[n] - b[n]:+.3f}" for n in o) if b else ""), flush=True)
