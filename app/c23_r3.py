"""c23 круг 3: качество базовых сигналов (combo8, страх, паника) и составной «запах дна»: голосование лучших признаков, гребневая регрессия — всё с отложенным падением."""
import json
from c23_ev import *
P = Log("r3"); F = [f for f, _, _ in FOLDS]; ok = lab_ok()
B = json.load(open(W + "base.json")); t = pd.Timestamp("1970-01-01") + pd.to_timedelta(B["btc"]["t"], unit="D")
a = pd.Series(B["dec"]["a"], index=t).shift(-1).reindex(IDX); q = pd.Series(B["dec"]["q"], index=t).shift(-1).reindex(IDX)  # решение по дню d исполняется d+1
fng = X.fng
base = {"любой день зоны (≥ 30% ниже макс)": zone, "BTC ≥ 50% ниже максимума": dd >= .5, "BTC ≥ 65% ниже максимума": dd >= .65, "combo8 покупает (любая семья)": a > 1, "combo8: паника/страх (семья buy)": (a > 1) & q.str.startswith("buy").fillna(False).astype(bool),
        "combo8: разворот (семья rev)": (a > 1) & q.str.startswith("rev").fillna(False).astype(bool), "страх < 10": fng < 10, "страх < 15": fng < 15, "MVRV < 1": X.mvrv < 1, "MVRV < 1,15": X.mvrv < 1.15, "дни от максимума 330–430": X.days_since_ath.between(330, 430)}
show([(k, quality(v)) for k, v in base.items()], P)
pr = json.dumps({k: [(str(e[0])[:10], len(e), round(100 * D180[e[0]])) for e in quality(v)["_E"]] for k, v in base.items() if k in ("combo8: паника/страх (семья buy)", "страх < 10")}, ensure_ascii=False); P("эпизоды (дата, дней, % ещё упало за 180 дн):", pr)
# ---- голосование ----
m2 = pd.Series([c.iloc[max(0, i - 180):i + 181].min() for i in range(len(c))], index=IDX); T = np.log(c / m2)
Xs = X.shift(1); ix = {f: np.where((ok & (fold == f)).values)[0] for f in F}; tv = T.values; gz = {f: tv[ix[f]].mean() for f in F}
base_t = pd.Series(np.nan, index=IDX)
for f in F: i = ix[f]; dv = dd.values[i]; base_t.iloc[i] = [tv[i][np.abs(dv - x) < .05].mean() for x in dv]
bt = base_t.values; QS = [.05, .1, .15, .2, .3]
BAD = {"dd", "etf20", "etf_exh", "ibit_vol_climax30", "ath_speed"}
def pick(tr):
    """лучшие (признак, знак, порог) на падениях tr: полусумма среднего и худшего выигрыша (к зоне + к той же просадке)/2, доступен минимум в 3 падениях"""
    R = []
    for k in X.columns:
        if k in BAD: continue
        v = Xs[k].values; av = {f: v[ix[f]] for f in tr if np.isfinite(v[ix[f]]).sum() > 40}
        if len(av) < 3: continue
        pool = np.concatenate([x[np.isfinite(x)] for x in av.values()]); best = None
        for sg in (1, -1):
            for qq in QS:
                th = np.quantile(pool * sg, qq); r = []
                for f, x in av.items():
                    s = x * sg <= th
                    if s.sum() >= 5: i = ix[f][s]; r.append(.5 * (gz[f] - tv[i].mean()) + .5 * (bt[i] - tv[i]).mean())
                if len(r) >= max(3, len(av) - 1):
                    u = .5 * np.mean(r) + .5 * np.min(r)
                    if best is None or u > best[0]: best = (u, k, sg, th)
        if best and best[0] > 0: R.append(best)
    return sorted(R, key=lambda r: -r[0])
def fam(R, K, per=2):
    o, n = [], {}
    for r in R:
        g = GRP[r[1]]; 
        if n.get(g, 0) >= per: continue
        if any(abs(np.corrcoef(*[np.nan_to_num(X[z][zone].rank().fillna(0).values) for z in (r[1], s[1])])[0, 1]) > .8 for s in o): continue
        o.append(r); n[g] = n.get(g, 0) + 1
        if len(o) == K: break
    return o
def vote(S):
    M = np.stack([np.where(np.isfinite(X[k].values), (X[k].values * sg <= th).astype(float), np.nan) for _, k, sg, th in S]); n = np.isfinite(M).sum(0); return pd.Series(np.where(n >= max(3, len(S) // 2), np.nansum(M, 0) / np.maximum(n, 1), np.nan), index=IDX), M
RK = {h: pick([f for f in F if f != h]) for h in F}; RK["все"] = pick(F)
P("\nотбор без падения h (первые 12):"); 
for h in RK: P(h, ", ".join(f"{k}{'<' if sg > 0 else '>'}{th*sg:.3g}" for _, k, sg, th in fam(RK[h], 12)))
rows = []; SC = {}
for K in (6, 9, 12, 16):
    s = pd.Series(np.nan, index=IDX)
    for h in F: v, _ = vote(fam(RK[h], K, 2 if K < 12 else 3)); s[fold == h] = v[fold == h]
    SC[K] = s
    for cut in (.35, .45, .55): rows.append((f"голосование {K} признаков ≥ {cut} (отложенное)", quality(s >= cut)))
# ---- гребневая ----
use = [k for k in X.columns if k not in BAD]; Rk = X[use].rolling(1460, min_periods=365).rank(pct=True) - .5
def ridge(lam):
    s = pd.Series(np.nan, index=IDX)
    for h in F:
        A, y, w = [], [], []
        for f in F:
            if f == h: continue
            i = ix[f][::5]; A.append(Rk.shift(1).values[i]); y.append(tv[i] - gz[f]); w.append(np.full(len(i), 1 / len(i)))
        A, y, w = np.nan_to_num(np.vstack(A)), np.concatenate(y), np.sqrt(np.concatenate(w)); b = np.linalg.solve(A.T @ (A * (w ** 2)[:, None]) + lam * np.eye(A.shape[1]), A.T @ (y * w ** 2)); m = (fold == h).values; s[m] = -np.nan_to_num(Rk.values[m]) @ b
    return s
for lam in (3, 30):
    s = ridge(lam); z = s[zone]
    for qn in (.9, .8): 
        th = {h: s[zone & (fold != h)].quantile(qn) for h in F}; sig = pd.Series([bool(s.iloc[i] > th[fold.iloc[i]]) if fold.iloc[i] in th and s.iloc[i] == s.iloc[i] else False for i in range(len(s))], index=IDX); rows.append((f"гребневая λ{lam}, верх {100*(1-qn):.0f}% (отложенное)", quality(sig)))
P(""); show(rows, P)
for K in (9, 12): P(f"голосование {K} ≥ 0,45: эпизоды", [(str(e[0])[:10], len(e), round(100 * D180[e[0]])) for e in episodes(IDX[(SC[K].shift(1) >= .45) & zone])])
v, M = vote(fam(RK["все"], 12, 3)); P("сейчас (все падения), 12 признаков:", round(v.iloc[-1], 2), [(k, int(m) if m == m else None) for (_, k, _, _), m in zip(fam(RK["все"], 12, 3), M[:, -1])]); P(v["2026-11-20":].round(2).to_dict().values())
pd.to_pickle({"RK": RK, "SC": SC, "T": T}, W + "r3.pkl")
