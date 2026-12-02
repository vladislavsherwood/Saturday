"""c9n: маржа ×1,45 для кандидата c9n («взнос к отстающим»: ежедневный взнос монеты × clamp(exp(−(лог-рост за 30 дн − медиана портфеля)), ½…2), пересчёт раз в 7 дн,
сумма взносов дня та же) поверх правил combo8 (C7_RULES, ключ «combo8»). Копия c7_margin.py (индикаторы — тем же кодом, исполняется его начало до списка правил),
симуляторы combo3_msim.sim6 / bybit_msim.sim6 — копии с одной правкой: взнос дня = UNIT × UW[t, k] (UW ≡ 1 — ровно как исходные; проверка ниже).
Запуск: C7_RULES=scratchpad/c9n/margin_rules.json python3 app/c9n_margin.py"""
import os, sys, re, inspect
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'c7_margin.py')).read(); head = src[:src.index('ld = lambda f')]
NS = {'__file__': os.path.join(HERE, 'c7_margin.py'), '__name__': 'c7m'}; exec(compile(head, 'c7_margin_head', 'exec'), NS)
import combo3_msim, bybit_msim, combo3_margin as C3M, imp6_common as I6  # noqa: E402
from numba import njit  # noqa: E402
def patch(mod):
    s = inspect.getsource(mod.sim6)
    s = s.replace('@njit(cache=True)\n', '').replace('def sim6(', 'def sim6w(').replace('):\n', ', UW):\n', 1)
    assert 'inv += UNIT; before = r[k]; r[k] += UNIT' in s and 'dca[k] += UNIT if a >= 0 else 0.0' in s
    s = s.replace('inv += UNIT; before = r[k]; r[k] += UNIT', 'uw_ = UNIT * UW[t, k]; inv += uw_; before = r[k]; r[k] += uw_').replace('dca[k] += UNIT if a >= 0 else 0.0', 'dca[k] += UNIT * UW[t, k] if a >= 0 else 0.0')
    g = dict(mod.__dict__); exec(s, g); return njit(g['sim6w'])
sim3w, simbw = patch(combo3_msim), patch(bybit_msim)
def weights(C, w=30, every=7, g=-1.0, cl=2.0):
    n, K = C.shape; UW = np.ones((n, K)); f = np.ones(K)
    for t in range(1, n):
        if t % every == 0 or t == 1:
            r = np.full(K, np.nan)
            for k in range(K):
                a, b = C[t - 1, k], C[t - 1 - w, k] if t - 1 - w >= 0 else np.nan
                if np.isfinite(a) and np.isfinite(b) and b > 0: r[k] = np.log(a / b)
            ok = np.isfinite(r); f = np.ones(K)
            if ok.any(): md = np.median(r[ok]); f[ok] = np.clip(np.exp(g * (r[ok] - md)), 1 / cl, cl)
        act = np.isfinite(C[t]); s = f[act].sum()
        if s > 0: UW[t, act] = f[act] * act.sum() / s
    return UW
from agent4d_margin import STARTS  # noqa: E402
from combo_margin import SETS  # noqa: E402
def run6w(P, S, L, lag, UWm, rate=0.11 / 365, WT=(0.5, 0.5), shw=0.2):
    A, G = P.mats(S, all_lag=lag); k = I6.cfg(P, WT=WT, SPL=C3M.SPLIT)
    W = P.W * shw if shw else np.zeros(P.B.C.shape)
    if shw and lag: W = I6.sh(W, lag, 0.0)
    LM = np.ones(P.B.C.shape); Lm = P.B.levmat(L)
    f = lambda s, sv: sim3w(P.B.C, P.B.LO, P.B.HI, A, G, W, LM, int(s), Lm, sv, 0.15 / 365, rate, k["WT"], k["SPL"], k["FEES"], k["FEEP"], k["PERP"], k["FUND"], k["MINO"], k["MINB"], k["hl"], k["MM"], k["MMSH"], k["LD"], k["XC"], 0.0, UWm)  # noqa: E731
    R = [f(s, 1.0) for s in STARTS]; x = np.array([q[1] for q in R]) * 100
    o = {"liq": int(sum(q[0] > 0 for q in R)), "med": float(np.median(x)), "lvl": float(min(q[2] for q in R))}
    o["l20"] = int(sum(f(s, 0.8)[0] > 0 for s in STARTS)); o["l30"] = int(sum(f(s, 0.7)[0] > 0 for s in STARTS))
    return o
import json  # noqa: E402
_mr = json.load(open(os.environ["C7_RULES"]))
S0 = {"base": 1, "rules": _mr["combo8"]}
PS = {k: I6.LP(v) for k, v in SETS.items()}
S, L = C3M.scheme6(S0, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
for pn, P in PS.items():
    one = np.ones(P.B.C.shape); UWc = weights(P.B.C)
    # проверка: UW ≡ 1 = исходный C3M.full6 (сдвиг 0)
    o1 = run6w(P, S, L, 0, one); o0 = C3M.run6(P, S, L, 0.2, 0, 0.11 / 365, (0.5, 0.5), 0.0)
    rows = []
    for lag in (-1, 0, 1):
        b = run6w(P, S, L, lag, one) if lag else o1; x = run6w(P, S, L, lag, UWc)
        rows.append(f"сдвиг {lag:+d}: {b['med']:+.0f}% → {x['med']:+.0f}% (ликв {b['liq']}/{b['l20']}/{b['l30']} → {x['liq']}/{x['l20']}/{x['l30']}, запас {b['lvl']:.2f} → {x['lvl']:.2f})")
    print(f"{pn}: проверка UW≡1 = исходный: {o1['med']:.3f} / {o0['med']:.3f} | " + " | ".join(rows), flush=True)
# перпы (4 монеты, один счёт), как c7_margin
coins = [("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]
P = I6.LP(coins); NS['fill'](P); ok = np.where(np.isfinite(P.B.C).any(axis=1))[0]; last = int(ok[-1]); sl = slice(0, last + 1)
A, G = P.mats(S, all_lag=0); k = I6.cfg(P, WT=(0.5, 0.5), SPL=C3M.SPLIT, hlx=True, hl=2, perp_all=True, fund=0.10 / 365, mino=1.0, minb=1.0)
MK = np.array([2.0, 1.0, 1.0, 2.0]); st = [int(s) for s in STARTS if s < last - 90]
for nm, UWm in (("основа", np.ones(P.B.C[sl].shape)), ("кандидат", weights(P.B.C[sl]))):
    f = lambda s, sv: simbw(P.B.C[sl], P.B.LO[sl], P.B.HI[sl], A[sl], G[sl], np.zeros(P.B.C[sl].shape), np.ones(P.B.C[sl].shape), s, P.B.levmat(L), sv, 0.15 / 365, 0.11 / 365, k["WT"], k["SPL"], k["FEES"], k["FEEP"], k["PERP"], k["FUND"], k["MINO"], k["MINB"], k["hl"], k["MM"], k["MMSH"], k["LD"], k["XC"], 0.0, MK, UWm)  # noqa: E731
    o = [f(s, 1.0) for s in st]; x = np.array([q[1] for q in o]) * 100
    print(f"перпы ×1,45 {nm}: медиана {np.median(x):+.0f}% | ликв {sum(int(q[0] > 0) for q in o)} | −20%: {sum(int(f(s, 0.8)[0] > 0) for s in st)} | −30%: {sum(int(f(s, 0.7)[0] > 0) for s in st)}", flush=True)
