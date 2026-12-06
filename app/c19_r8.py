"""c19 круг 8: разовая сумма — устойчивость: выборки стартов страх < 10 / ≤ 15 / ≤ 20 (эпизоды), каскад только в часы биржи США (ETF), вход через 1 ч, детектор с OI (2022+),
первая доля тоже на каскаде (ждать до N дней). Сравнение с A/F/E/G2. Лог r8.txt"""
import sys, datetime, statistics as st, numpy as np, pandas as pd
import c19_lib as L, c19_ls as S
sys.stdout = open(L.LOG + "r8.txt", "w", buffering=1)
TE = (L.TUNE_END - pd.Timestamp("1970-01-01")).days
Dt = lambda t: datetime.date.fromordinal(719163 + t).isoformat()
def episodes(th, gap=30):
    ep = [t for t in sorted(S.fng) if S.fng[t] < th and t in S.bt.index]; E = []
    for t in ep:
        if not E or t - E[-1] > gap: E.append(t)
    return [t + 1 for t in E if t + 1 + 60 <= S.LAST]
SM = {f"<{th}": episodes(th) for th in (10, 16, 21)}
for k, v in SM.items(): print(f"старты {k}: {len(v)}:", " ".join(Dt(t)[:7] for t in v))
def summ(sample, sc, H=180):
    base = {t: S.run(t, "A", H) for t in sample}
    r = [S.run(t, sc, H) for t in sample]; rel = [x["val"] / base[t]["val"] for x, t in zip(r, sample)]
    return np.mean(np.log(rel)), sum(x > 1 for x in rel), len(rel), st.median([x["avg"] for x in r]), min(x["dd"] for x in r)
PV = dict(W=30, Y=3, k=3, oi=False)
V = {"A": "A", "F": "F", "E": "E", "G2": "G2"}
for nm, g in (("PV30y3k3", PV), ("PV60y4", dict(W=60, Y=4, oi=False)), ("PV30y3k3 +1ч", {**PV, "delay": 12}), ("PV30y3k3 США", {**PV, "us": True}),
              ("PV15y2k3 США", dict(W=15, Y=2, k=3, oi=False, us=True)), ("OI30x0.5y2", dict(W=30, X=0.5, Y=2)), ("OI15x1y1 США", dict(W=15, X=1, Y=1, us=True))):
    V[f"{nm}: 1/4 + 2 каскада, k 0, 120 дн"] = dict(g=g, own=False, f0=0.25, n=2, k=0, gap=1, dl=120)
    V[f"{nm}: 1/4 + 2 каскада, k 10%, 120 дн"] = dict(g=g, own=False, f0=0.25, n=2, k=0.10, gap=1, dl=120)
    if nm == "PV30y3k3":
        V[f"{nm}: 1/3 + 2 каскада, k 0, 60 дн"] = dict(g=g, own=False, f0=1/3, n=2, k=0, gap=1, dl=60)
        V[f"{nm}: 1/4 + 3 каскада, k 0, 120 дн"] = dict(g=g, own=False, f0=0.25, n=3, k=0, gap=1, dl=120)
        V[f"{nm}: 1/4 на 1-м каскаде (≤ 7 дн) + 2, k 0"] = dict(g=g, own=False, f0=0.25, n=2, k=0, gap=1, dl=120, first=7)
        V[f"{nm}: 1/4 + 2 каскада ниже прошлой покупки на 10%"] = dict(g=g, own=False, f0=0.25, n=2, k=0.10, gap=1, dl=120, rel="last")
print(f"\nвариантов {len(V)}; ячейка: ср.лог к A, лучше A, средняя цена к старту (мед), худшая просадка вложенного; горизонт 180 дн; подбор — старты до 2022-07, проверка — после")
hdr = "".join(f" | {k} подбор | {k} проверка" for k in SM)
print(f"{'схема':58s}{hdr}")
for nm, sc in V.items():
    cells = []
    for k, smp in SM.items():
        for part in (0, 1):
            sm = [t for t in smp if (t < TE) == (part == 0)]
            if isinstance(sc, dict) and "X" in sc["g"]: sm = [t for t in sm if t >= 18506 + 30]
            if not sm: cells.append("—"); continue
            a = summ(sm, sc); cells.append(f"{a[0]:+.3f} {a[1]}/{a[2]} ср{a[3]:+.0%} пр{a[4]:.0%}")
    print(f"{nm:58s} | " + " | ".join(cells))
