"""c29 круг 1: идеи Т и М сами по себе (главная точка и соседи, без подбора): доход, просадка, по годам, старое / отложенное (с 2024), 2026. Запуск: python3 c29_r1.py"""
import numpy as np

import c29_ideas as I
import c29_lib as L

lg = L.Log("r1"); sh = lambda y: " ".join(f"{x:+.2f}" for x in y)
def line(nm, s):
    a, b, c = L.own(s, "2018-01-01", "2024-01-01"), L.own(s, "2024-01-01"), L.own(s, "2026-01-01"); lg(f"{nm:34s} 2018–23 {a['cagr']:+6.1%} −{a['mdd']:.0%} Ш {a['sh']:+.2f} | с 2024 {b['cagr']:+6.1%} −{b['mdd']:.0%} Ш {b['sh']:+.2f} (векс. {b['tb']:+.1%}) | 2026 {c['tot']:+.1%} | годы 2020–26 {sh(L.syears(s))}")
if __name__ == "__main__":
    t, c = I.btc_full(); r = np.full(L.N, np.nan); x = np.r_[0, c[1:] / c[:-1] - 1]
    for a, b in zip(t, x):
        if 0 <= a - L.T0 < L.N: r[a - L.T0] = b
    line("BTC держать", r); line("векселя", L.TB)
    lg("\nТ — тренд BTC")
    for nm, kw in {"Т ГЛАВНАЯ 50/100/200": {}, "20/50/100": dict(ns=(20, 50, 100)), "100/150/200": dict(ns=(100, 150, 200)), "знак 30/90/180": dict(mode="mom", ns=(30, 90, 180)), "без поправки на волат.": dict(tv=0), "лонг/шорт (без фандинга)": dict(short=True), "+10 б.п.": dict(cost=.002)}.items():
        line(nm, I.worst(I.T, **kw))
    line("на 2 дня позже", I.T(lag=2)[0])
    lg("\nМ — тренды вне крипты")
    for nm, kw in {"М ГЛАВНАЯ 1/3/12 мес": {}, "только лонг": dict(longonly=True), "раз в неделю": dict(weekly=True), "цель 8%": dict(tv=.08), "цель 16%": dict(tv=.16), "окно 3 мес": dict(looks=(63,)), "окно 12 мес": dict(looks=(252,)), "+10 б.п.": dict(cost=.0015)}.items():
        line(nm, I.worst(I.M, **kw))
    for s in I.ETF: line(f"без {s}", I.worst(I.M, drop=s))
    f = I.M(full=True); d = sorted(f); v = np.array([f[k] for k in d]); y = np.array([k.year for k in d]); lg("\nМ с 2006 г., лог по годам:", " ".join(f"{a}:{np.log1p(v[y == a]).sum():+.2f}" for a in sorted(set(y))))
