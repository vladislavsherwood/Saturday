"""c23 круг 4: на днях, когда стратегия реально тратила резерв (паника/страх/разворот) — чем «рано» отличалось от «вовремя». Дни событий — из base.json (портфель, старты 2018-01 и 2022-02)."""
import json
from c23_ev import *
P = Log("r4"); B = json.load(open(W + "base.json")); E0 = pd.Timestamp("1970-01-01"); ev = {}
for key in ("pf_2018-01-01", "pf_2022-02-01"):
    for r0, r in zip(B[key], B[key][1:]):
        if r[1] > 0 and r0[4] > .15 and r[2] > .15 * r[1]: ev[E0 + pd.Timedelta(days=int(r[0]))] = max(r[6], key=r[6].get)
days = sorted(ev); E = episodes(days, 14); first = [e[0] for e in E]
P(f"дней крупных трат резерва {len(days)}, эпизодов {len(E)}")
X1 = X.shift(1); D = pd.DataFrame({"d": first, "fam": [ev[t] for t in first], "D180": [D180[t] for t in first], "D90": [D90[t] for t in first], "dd": [dd[t] for t in first]})
D = D[(D.d <= "2026-07-01") | (D.D180 > .2)]; D["lab"] = np.where(D.D180 > .2, "рано", np.where(D.D180 <= .12, "вовремя", "—"))
for _, r in D.iterrows(): P(f"{str(r.d)[:10]} {r.fam:9s} просадка {100*r.dd:3.0f}% ещё −{100*r.D90:.0f}/−{100*r.D180:.0f}% {r.lab}")
def table(D, tag):
    e, l = D[D.lab == "рано"].d.values, D[D.lab == "вовремя"].d.values; rg = np.random.default_rng(0); R = []
    A = np.concatenate([e, l]); y = np.r_[np.zeros(len(e)), np.ones(len(l))]; V = X1.loc[A]
    for k in X.columns: a = auc(V[k].values.astype(float), y) if False else None; v = V[k].values.astype(float); m = np.isfinite(v); n1, n0 = y[m].sum(), (1 - y[m]).sum();  R.append((k, ((rank(v[m])[y[m] == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 >= 5 and n0 >= 5 else np.nan, int(n0), int(n1), np.nanmedian(v[y == 0]), np.nanmedian(v[y == 1])))
    # плацебо: перемешать метки
    mx = []
    for _ in range(200):
        yy = rg.permutation(y); b = 0
        for k in X.columns[::3]:
            v = V[k].values.astype(float); m = np.isfinite(v); n1, n0 = yy[m].sum(), (1 - yy[m]).sum()
            if n1 >= 5 and n0 >= 5: b = max(b, abs((rank(v[m])[yy[m] == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0) - .5))
        mx.append(b)
    P(f"\n{tag}: рано {len(e)}, вовремя {len(l)}; плацебо |AUC−0,5| лучшего признака: медиана {np.median(mx):.2f}, 95% {np.quantile(mx, .95):.2f}")
    R = [r for r in R if r[1] == r[1]]; R.sort(key=lambda r: -abs(r[1] - .5))
    for r in R[:32]: P(f"{r[0]:26s} {GRP[r[0]]:10s} AUC {r[1]:.2f} n {r[2]}/{r[3]} медиана рано {r[4]:.3g} | вовремя {r[5]:.3g}")
table(D, "все траты резерва"); table(D[D.dd >= .2], "траты при просадке BTC ≥ 20%")
D.to_pickle(W + "ev.pkl")
