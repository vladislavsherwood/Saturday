"""c25: стакан — признаки и разведка (2023-01…): глубина покупателей/продавцов ±1 и ±5% к обороту и к своему прошлому; связь с ростом за 30/90 дн у 8 монет, по годам; что в дни минимумов и сейчас."""
import json, glob, numpy as np, pandas as pd, warnings; warnings.filterwarnings("ignore")
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; px = json.load(open(D + "px.json")); P = {}
for k, v in px.items(): P.setdefault(k.split("/")[1], {}).update(dict(zip(v["t"], v["c"])))
V = json.load(open(D + "liq/vol_A.json")); F = {}; R = {}
for p in sorted(glob.glob(D + "book/*.json")):
    s = p.split("/")[-1][:-5]; n = s.replace("USDT", "").replace("1000", ""); J = {d: x for d, x in json.load(open(p)).items() if x}; X = pd.DataFrame(J, index=["n", *[f"b{i}" for i in (5, 4, 3, 2, 1)], *[f"a{i}" for i in (1, 2, 3, 4, 5)], "bm1", "bm5"]).T.astype(float); X.index = pd.to_datetime(X.index); X = X.reindex(pd.date_range(X.index[0], X.index[-1]))
    c = pd.Series({pd.Timestamp("1970-01-01") + pd.Timedelta(days=t): v for t, v in P[n].items()}).reindex(pd.date_range("2022-06-01", X.index[-1])); k = next(k for k in V if k.startswith(n + "|")); v = pd.Series(np.array(V[k]["v"]) * np.array(V[k]["c"]), pd.to_datetime(V[k]["t"], unit="D")).reindex(X.index)
    f = pd.DataFrame(index=X.index); r7 = lambda s: s.rolling(7, min_periods=4).mean()
    f["дисбаланс 1%"] = r7(np.log(X.b1 / X.a1)); f["дисбаланс 5%"] = r7(np.log(X.b5 / X.a5)); f["глубина покупателей 5% к обороту"] = r7(np.log(X.b5)) - np.log(v.rolling(30, min_periods=15).mean()); f["глубина 1% к своей 90-дн"] = r7(np.log(X.b1 + X.a1)) - np.log(X.b1 + X.a1).rolling(90, min_periods=45).mean(); f["покупатели 5% за 30 дн"] = r7(np.log(X.b5 / c.reindex(X.index))) - r7(np.log(X.b5 / c.reindex(X.index))).shift(30); f["провал дня 1%"] = r7(np.log(X.bm1 / X.b1)); f["близко/далеко"] = r7(np.log(X.b1 / X.b5))
    f = f.rolling(365, min_periods=90).rank(pct=True); F[n] = f; lc = np.log(c); R[n] = pd.DataFrame({h: (lc.shift(-h - 1) - lc.shift(-1)).reindex(X.index) for h in (30, 90)}); print(n, len(X.dropna()), "дней", str(X.index[0].date()), "…", str(X.index[-1].date()))
ks = list(next(iter(F.values())).columns); print("\nранговая связь места признака с ростом (средняя по монетам) по годам; доля монет того же знака")
for k in ks:
    for h in (30, 90):
        o = [];
        for y in (2023, 2024, 2025, 2026): x = [F[n][k][F[n].index.year == y].corr(R[n][h][F[n].index.year == y], method="spearman") for n in F]; o.append(f"{y}: {np.nanmean(x):+.2f}")
        a = [F[n][k].corr(R[n][h], method="spearman") for n in F]; print(f"{k:34s} {h:3d} дн всё {np.nanmean(a):+.2f} (+ у {np.sum(np.array(a) > 0)}/{len(a)}) | " + " ".join(o))
print("\nместо признака в своём прошлом году (среднее по монетам):")
for d in ("2023-09-11", "2024-08-05", "2025-04-08", "2025-10-11", "2026-02-10", "2026-06-10", "2026-12-05", "2026-12-21"): print(d, {k: round(float(np.nanmean([F[n][k].get(pd.Timestamp(d), np.nan) for n in F])), 2) for k in ks})
