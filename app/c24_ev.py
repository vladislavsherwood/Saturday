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
