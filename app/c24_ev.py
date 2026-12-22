"""c24: ряды дна c23 (только чтение) + перцентили по прошлому (без заглядывания): место значения среди всех прошлых дней (не меньше 365), → scratchpad/c24/pct.json для c24_ind.js."""
import json, numpy as np, pandas as pd, bisect
from c23_ev import X, PX, GRP, IDX, FOLDS, fold, dd, c, near, zone, unk, D180, D90, episodes, lowp, lowd, auc, rank
W2 = "/tmp/claude-0/s/340590105700/scratchpad/c24/"
def expct(s, mp=365):
    v = s.values.astype(float); o = np.full(len(v), np.nan); S = []
    for i, x in enumerate(v):
        if x == x:
            bisect.insort(S, x)
            if len(S) >= mp: o[i] = (bisect.bisect_left(S, x) + bisect.bisect_right(S, x)) / 2 / len(S)
    return pd.Series(o, index=s.index)
def pctpanel():
    import os
    f = W2 + "pct.pkl"
    if os.path.exists(f): return pd.read_pickle(f)
    Y = X.apply(expct); Y.to_pickle(f); return Y
class Log:
    def __init__(s, n): s.f = open(W2 + n + ".txt", "w")
    def __call__(s, *a): t = " ".join(map(str, a)); print(t); s.f.write(t + "\n"); s.f.flush()
# ---------- исправленная оценка (журнал c24): R — сколько ещё упадёт до дна ЭТОГО падения ----------
F6 = [f for f, _, _ in FOLDS]; F5 = [f for f in F6 if f != "М26"]
R = pd.Series(np.nan, index=IDX)
for n, a, b in FOLDS:
    v = c[a:b]; R[a:b] = 1 - v[::-1].cummin()[::-1] / v
Rv, zv, nv, uv = R.values, zone.values, near.values, unk.values; fv = np.array([F6.index(f) if f in F6 else -1 for f in fold.fillna("")]); DN = (IDX - IDX[0]).days.values
def ev2(sig, gap=30):
    """sig — булев массив решений (конец дня d; исполнение d+1) → по падениям: [поймано 0/1, ложных эпизодов, эпизодов, дней, ложных дней, дней у дна]"""
    e = np.zeros(len(sig), bool); e[1:] = sig[:-1]; e &= zv; o = np.zeros((6, 6)); i = np.where(e)[0]
    if not len(i): return o
    st = np.r_[True, np.diff(i) > gap] | np.r_[True, np.diff(fv[i]) != 0]
    for k in range(6):
        m = fv[i] == k; j = i[m]
        if not len(j): continue
        s = j[st[m]]; fl = Rv[s] > .25; know = fl | ~uv[s]; ok = ~uv[j]
        o[k] = [float((nv[j]).any()) if k < 5 else 0, fl.sum(), know.sum(), ok.sum(), (Rv[j][ok] > .25).sum(), (nv[j] & ok).sum()]
    return o
def line(o):
    s = o.sum(0); return f"поймано {int(s[0])}/5 ложных {int(s[1])}/{int(s[2])} дней {int(s[3])} ложных дней {100*s[4]/max(1,s[3]):.0f}% у дна {100*s[5]/max(1,s[3]):.0f}% | " + " ".join(f"{f}:{int(x[0])}/{int(x[1])}" for f, x in zip(F6, o))
def J(o, w=None): s = (o if w is None else o[w]).sum(0); return s[0] - s[1] - .5 * s[4] / max(1, s[3])  # поймано − ложных, при равенстве — меньше ложных дней
AS = pd.read_pickle("/tmp/claude-0/s/340590105700/scratchpad/c23/r5.pkl"); A, S = AS["A"], AS["S"]; NM = [k.split(":")[0].split(" (")[0].replace(" для ", " ")[:26] for k in A.columns]
def score(M, need=None):  # среднее 0/1 по известным; нужно не меньше половины признаков (6 из 11, как c23)
    n = np.isfinite(M).sum(1); s = np.nansum(M, 1) / np.maximum(n, 1); return np.where(n >= (need or (M.shape[1] + 1) // 2), s, np.nan)
