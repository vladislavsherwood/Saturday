"""c25: точные даты скачков уровня ликвидаций Binance: медиана по монетам log(ликв/оборот) минус своя медиана за 30 дней до/после."""
import json, numpy as np, pandas as pd
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; L, V, OK = (json.load(open(D + f)) for f in ("liq/liq_A.json", "liq/vol_A.json", "okliq.json")); S = {}
for k in OK:
    if not L[k]["t"]: continue
    v = pd.Series(V[k]["v"], V[k]["t"]); q = pd.Series(np.array(L[k]["l"]) + np.array(L[k]["s"]), L[k]["t"]); S[k.split("|")[0]] = np.log(((q + 1e-12) / v).where(q > 0))
X = pd.DataFrame(S); X.index = pd.to_datetime(X.index, unit="D"); a = X.rolling(14, min_periods=10).median(); d = (a.shift(-14) - a).median(axis=1); n = X.notna().sum(axis=1)
print("наибольшие скачки медианы (14 дн после к 14 дн до):"); z = d.where(n >= 10).abs().sort_values(ascending=False); seen = []
for t in z.index:
    if all(abs((t - s).days) > 25 for s in seen): seen.append(t); print(str(t.date()), round(d[t], 2), int(n[t]))
    if len(seen) >= 8: break
for A, B in (("2021-04-18", "2021-05-08"), ("2026-04-01", "2026-05-01")): print(X[A:B].median(axis=1).round(2).to_string().replace("\n", " | "))
M = X[["BTC", "ETH", "SOL", "DOGE", "XRP", "BNB", "ADA", "LINK", "AVAX", "LTC"]]
for A, B in (("2021-04-10", "2021-05-05"), ("2026-03-20", "2026-05-25")): print(M[A:B].median(axis=1).round(2).to_string().replace("\n", " | ").replace("2021-", "").replace("2026-", ""))
print("BTC", M.BTC["2026-04-01":"2026-05-25"].round(1).to_string().replace("\n", " | ").replace("2026-", ""))
