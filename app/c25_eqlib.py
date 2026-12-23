"""c25: обвалы 49 отраслей США с 1926 (библиотека Френча, взвешено по капитализации) — цены, признаки формы (только по прошлому, без масштаба: в долях своей волатильности), эпизоды рынка."""
import numpy as np, pandas as pd, io
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"
def load():
    L = open(D + "eq/raw/49_Industry_Portfolios_Daily.csv").read().splitlines(); i = next(k for k, x in enumerate(L) if "Average Value Weighted Returns" in x); j = next(k for k, x in enumerate(L) if "Average Equal Weighted Returns" in x)
    R = pd.read_csv(io.StringIO("\n".join(x for x in L[i + 1:j] if x.strip())), index_col=0); R.index = pd.to_datetime(R.index.astype(str)); R.columns = [c.strip() for c in R.columns]; R = R.where(R > -99) / 100
    L = open(D + "eq/raw/F-F_Research_Data_Factors_daily.csv").read().splitlines(); i = next(k for k, x in enumerate(L) if x.startswith(",Mkt")); F = pd.read_csv(io.StringIO("\n".join([L[i]] + [x for x in L[i + 1:] if x[:1].isdigit()])), index_col=0); F.index = pd.to_datetime(F.index.astype(str)); F.columns = [c.strip() for c in F.columns]
    return R, ((F["Mkt-RF"] + F["RF"]) / 100).reindex(R.index)
def feats(R, m, W=250):
    """R — дневные доходности (дни × активы), m — рынок. Годовое окно W дней (акции 250, крипта 365); короткие окна масштабируются."""
    k = W / 250; w = lambda x: max(2, int(round(x * k)))
    lr = np.log1p(R); P = lr.fillna(0).cumsum().where(R.notna()); lm = np.log1p(m); M = lm.cumsum(); s = lr.rolling(W, min_periods=W // 2).std(); v20 = lr.rolling(w(20)).std(); sy = s * np.sqrt(W)
    hi = P.rolling(2 * W, min_periods=W // 2).max(); lo = P.rolling(W, min_periods=W // 2).min(); f = {}
    f["dd"] = hi - P; f["ddv"] = f["dd"] / sy; age = lambda Z, n, g: Z.rolling(n, min_periods=W // 2).apply(lambda a: len(a) - 1 - g(a), raw=True)
    f["dhi"] = age(P.fillna(-1e9), 2 * W, np.argmax) / W; f["dlo"] = age(P.fillna(1e9), W, np.argmin) / W
    f["r20v"] = (P - P.shift(w(20))) / (s * np.sqrt(w(20))); f["r60v"] = (P - P.shift(w(60))) / (s * np.sqrt(w(60))); f["speed"] = f["dd"] / (f["dhi"] * W).clip(lower=5) / s
    f["vr"] = v20 / s; f["vex"] = v20 / v20.rolling(w(120)).max(); f["vrdn"] = lr.clip(upper=0).rolling(w(20)).std() / s; f["bounce"] = (P - lo) / sy
    f["maxdn"] = lr.rolling(w(20)).min() / s; f["maxup"] = lr.rolling(w(20)).max() / s; f["dnsh"] = (lr < 0).rolling(w(20)).mean()
    # повторный тест: минимум года старше 20 дн, цена в пределах 0,15 годовой σ от него; тише, чем тогда
    near = (P - lo <= .15 * sy) & (f["dlo"] * W >= w(20)); f["retest"] = near.astype(float); f["retestq"] = (near & (f["vex"] < .6)).astype(float)
    n = R.notna().sum(axis=1); nl = (P <= P.rolling(w(60)).min() + 1e-12) & R.notna(); a50 = (P > P.rolling(w(50)).mean()) & R.notna(); b = lambda x: pd.DataFrame(np.repeat(x.values[:, None], R.shape[1], 1), R.index, R.columns)
    nls = nl.sum(axis=1) / n; a50s = a50.sum(axis=1) / n; f["b_nl"] = b(nls.rolling(w(5)).mean()); f["b_a50"] = b(a50s); f["b_a50chg"] = b(a50s - a50s.shift(w(20)))
    f["b_nldiv"] = b(nls.rolling(w(10)).max() / nls.rolling(w(120)).max()); f["b_up10"] = b(((P - P.shift(w(10)) > 0) & R.notna()).sum(axis=1) / n); f["b_dd"] = b((f["ddv"] > 1).sum(axis=1) / n)
    f["rs60"] = (P - P.shift(w(60))).sub(M - M.shift(w(60)), axis=0) / (s * np.sqrt(w(60))); mlo = M <= M.rolling(w(60)).min() + 1e-12
    hold = (P > P.rolling(w(60)).min() + .1 * sy); f["hold"] = hold.where(b(mlo).astype(bool)).ffill(limit=w(20)).astype(float); f["b_hold"] = b((hold.sum(axis=1) / n).where(mlo).ffill(limit=w(20)))
    sm = lm.rolling(W, min_periods=W // 2).std(); f["m_ddv"] = b((M.rolling(2 * W, min_periods=W // 2).max() - M) / (sm * np.sqrt(W))); f["m_vex"] = b(lm.rolling(w(20)).std() / lm.rolling(w(20)).std().rolling(w(120)).max()); f["m_vr"] = b(lm.rolling(w(20)).std() / sm)
    return P, M, sy, f
def target(P, H):
    a = P.values; n = len(a); mn = pd.DataFrame(a[::-1]).rolling(H, min_periods=H // 2).min().values[::-1]; mn = np.vstack([mn[1:], np.full((1, a.shape[1]), np.nan)])
    ln = pd.DataFrame(P.values).ffill(limit=5); fw = ln.shift(-H).values - a; return pd.DataFrame(np.maximum(0, a - mn), P.index, P.columns), pd.DataFrame(fw, P.index, P.columns)
def episodes(zone, gap=60, minsh=.1):
    """эпизоды рынка: дни, когда в зоне ≥ minsh активов; разрывы ≤ gap дней склеиваются → номер эпизода или −1"""
    sh = zone.sum(axis=1) / zone.notna().sum(axis=1); on = (sh >= minsh).values; e = np.full(len(on), -1); last = -10**9; k = -1
    for i, x in enumerate(on):
        if x:
            if i - last > gap: k += 1
            else: e[last:i] = k
            e[i] = k; last = i
    return pd.Series(e, zone.index)
