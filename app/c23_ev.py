"""c23: общие функции проверки признаков дна (складки-падения, метки, качество сигналов)."""
import numpy as np, pandas as pd
W = "/tmp/claude-0/s/340590105700/scratchpad/c23/"
Z = pd.read_pickle(W + "panel.pkl"); X, PX, GRP, COINS = Z["df"], Z["px"], Z["grp"], Z["coins"]
IDX = X.index; c, ath = PX.c, PX.ath; dd = 1 - c / ath
ALL = [("М11", "2011-06-10", "2012-12-31"), ("М14", "2013-12-05", "2016-12-31"), ("М18", "2017-12-18", "2019-06-30"), ("К20", "2019-07-01", "2020-11-30"), ("И21", "2021-05-01", "2021-10-15"), ("М22", "2021-11-10", "2023-12-31"), ("М26", "2025-10-07", "2026-12-21")]
FOLDS = [f for f in ALL if f[0] != "М11"]
END = IDX[-1]; fold = pd.Series(None, index=IDX, dtype=object); lowp = pd.Series(np.nan, index=IDX); lowd = {}
for n, a, b in ALL:
    fold[a:b] = n; x = c[a:b]; lowp[a:b] = x.min(); lowd[n] = x.idxmin()
def fwd(h): return pd.Series([c.iloc[i:i + h + 1].min() for i in range(len(c))], index=IDX)
M90, M180 = fwd(90), fwd(180); D90, D180 = 1 - M90 / c, 1 - M180 / c   # на сколько ещё упадёт (доля), по закрытиям
near = (c <= 1.15 * lowp) & fold.notna()
zone = (dd >= .30) & fold.notna()
# в М26 дно неизвестно: дни ≤ +15% от минимума — без метки
unk = (fold == "М26") & near
full180 = pd.Series(IDX + pd.Timedelta(days=180) <= END, index=IDX)
def lab_ok(): return zone & ~unk
def rank(a): return pd.Series(a).rank().values
def auc(x, y):
    m = np.isfinite(x); x, y = x[m], y[m].astype(bool); n1, n0 = y.sum(), (~y).sum()
    if n1 < 8 or n0 < 8: return np.nan
    r = rank(x); return (r[y].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)
def spear(a, b): m = np.isfinite(a) & np.isfinite(b); return np.corrcoef(rank(a[m]), rank(b[m]))[0, 1] if m.sum() > 40 and np.ptp(a[m]) > 0 else np.nan
def partial(a, b, z):
    m = np.isfinite(a) & np.isfinite(b) & np.isfinite(z)
    if m.sum() < 40 or np.ptp(a[m]) == 0: return np.nan
    a, b, z = (rank(v[m]) - (m.sum() + 1) / 2 for v in (a, b, z)); f = lambda u: u - z * (u @ z) / (z @ z); a, b = f(a), f(b); return a @ b / np.sqrt((a @ a) * (b @ b) + 1e-12)
def episodes(days, gap=30):
    E = []
    for t in days:
        if E and (t - E[-1][-1]).days <= gap: E[-1].append(t)
        else: E.append([t])
    return E
def quality(sig, folds=FOLDS, exec_lag=1, name=""):
    """sig — булев ряд (решение в конце дня d; исполнение по закрытию d+exec_lag)"""
    e = sig.shift(exec_lag).fillna(False).astype(bool) & zone; r = {}
    ds = IDX[e & ~unk.reindex(IDX)]; d180 = D180[ds]; r["n"] = int(e.sum())
    r["Д90"], r["Д180"] = 100 * D90[ds].median(), 100 * d180.median(); r["p90Д180"] = 100 * d180.quantile(.9) if len(ds) else np.nan
    r["у дна"] = 100 * near[ds].mean() if len(ds) else np.nan
    kn = [f for f, _, _ in folds if f != "М26"]; r["поймано"] = sum((e & near & (fold == f)).any() for f in kn); r["из"] = len(kn)
    # случайный день той же просадки (±5 п.п.) в том же падении
    q = []; qn = []
    for t in ds[::max(1, len(ds) // 300)]:
        m = zone & ~unk & (fold == fold[t]) & ((dd - dd[t]).abs() < .05); q.append(D180[m].median()); qn.append(near[m].mean())
    r["случ.Д180"] = 100 * np.median(q) if q else np.nan; r["случ.у дна"] = 100 * np.mean(qn) if qn else np.nan
    E = episodes(IDX[e]); fe = [x for x in E if D180[x[0]] > .25]; r["эп"] = len(E); r["ложных"] = len(fe); r["_E"] = E
    return r
COLS = ["n", "Д90", "Д180", "p90Д180", "случ.Д180", "у дна", "случ.у дна", "поймано", "из", "эп", "ложных"]
def show(rows, P=print):
    P(f"{'сигнал':44s}" + " ".join(f"{k:>10s}" for k in COLS))
    for n, r in rows: P(f"{n[:44]:44s}" + " ".join(f"{r[k]:10.0f}" if isinstance(r[k], (int, np.integer)) or r[k] == r[k] else f"{'—':>10s}" for k in COLS))
class Log:
    def __init__(s, n): s.f = open(W + n + ".txt", "w")
    def __call__(s, *a): t = " ".join(map(str, a)); print(t); s.f.write(t + "\n"); s.f.flush()
