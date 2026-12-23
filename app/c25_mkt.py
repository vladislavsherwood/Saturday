"""c25: рыночные ряды из рядов монет (все монеты с рядом, ≥ 8 в день): ширина выноса плеч, смыва лонгов, средние места. Добавляет в feat.json признаки mk_* (одинаковы для всех монет) → scratchpad/c25/mkt.json {t0, f}"""
import json, numpy as np, pandas as pd, warnings; warnings.filterwarnings("ignore")
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; J = json.load(open(D + "feat.json")); f = {k: pd.DataFrame({n: np.array(v, float) for n, v in J["f"][k].items()}) for k in ("odd30", "oc30", "p_oivol", "p_oc7", "p_oc30", "p_ls7", "p_dv7", "p_tp7", "p_L7", "p_L30", "p_S7", "im7", "im30", "p_odd30", "p_im30", "p_olev")}
def m(X, g): n = X.notna().sum(axis=1); return g(X).where(n >= 8)
O = {"washb": m(f["odd30"], lambda x: (x < -25).sum(axis=1) / x.notna().sum(axis=1)), "acc": m(f["oc30"], lambda x: x.median(axis=1)), "flushb": m(f["p_L7"], lambda x: (x > .9).sum(axis=1) / x.notna().sum(axis=1)), "sqb": m(f["p_S7"], lambda x: (x > .9).sum(axis=1) / x.notna().sum(axis=1))}
for k in ("p_oivol", "p_oc7", "p_oc30", "p_ls7", "p_dv7", "p_tp7", "p_L7", "p_L30", "p_S7", "im7", "im30", "p_olev"): O["a" + k.replace("p_", "_")] = m(f[k], lambda x: x.mean(axis=1))
P = {}
for k, s in O.items(): P[k] = s; P["p_" + k] = s.rolling(365, min_periods=90).rank(pct=True)
json.dump({"t0": J["t0"], "f": {k: [None if not np.isfinite(x) else round(float(x), 4) for x in v] for k, v in P.items()}}, open(D + "mkt.json", "w")); T = pd.to_datetime(np.arange(len(O["washb"])) + J["t0"], unit="D"); X = pd.DataFrame(P); X.index = T; X.to_pickle(D + "mkt.pkl")
for d in ("2020-03-13", "2021-05-20", "2022-06-19", "2022-11-10", "2022-11-22", "2023-01-10", "2024-08-06", "2025-10-11", "2026-02-10", "2026-06-10", "2026-12-05", "2026-12-21"): print(d, X.loc[d, list(O)].round(2).to_dict())
