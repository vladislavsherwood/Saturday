"""c29 круг 6: идеи Т, М, С — плацебо (а), устойчивость к векселям и к базе (доля 10%): соседи, издержки, позже, без инструмента, без лучшего квартала; плацебо (б). Запуск: python3 c29_r6.py [T M S]"""
import sys

import numpy as np

import c29_ideas as I
import c29_judge as J
import c29_lib as L

F = .10
def bestq(s):
    mon = np.array([d.month for d in L.DATES]); g = {}; lg = np.log1p(np.nan_to_num(s))
    for y in range(2018, 2027):
        for q in range(4): k = (L.YEAR == y) & ((mon - 1) // 3 == q); g[y, q] = (lg[k].sum(), k)
    b = max(g, key=lambda z: g[z][0]); z = s.copy(); z[g[b][1]] = L.TB[g[b][1]]; return b, np.exp(g[b][0]) - 1, z
def table(lg, nm, V):
    lg(f"\n## {nm}, доля 10%: к базе и к векселям (Δмед / Δp10 / Σ одного счёта)")
    for k, z in V.items():
        b0, t0, m = L.evalmix("combo8", z, 0.0), L.evalmix("combo8", J.tb_like(z), F), L.evalmix("combo8", z, F); a, b = J.cmp_(m, b0), J.cmp_(m, t0); y = J.yr_delta("combo8", z, F, J.tb_like(z)); h = L.own(z, "2024-01-01")
        lg(f"  {k:30s} к базе {a['dm']:+.3f} {a['dp']:+.3f} {J.yr_delta('combo8', z, F, None).sum():+.3f} | к векселям {b['dm']:+.3f} {b['dp']:+.3f} {y.sum():+.3f}, лет лучше {(y > 0).sum()}/7, стартов {b['up']}/{b['n']}, просадка {b['dd']:+.1%} | сама с 2024 {h['cagr']:+.1%} (векс. {h['tb']:+.1%})")
def plc(lg, nm, real, P, n):
    a = [L.own(real)["cagr"], L.own(real, "2024-01-01")["cagr"]]; P = np.array(P); lg(f"плацебо (а) {nm} ({n}): весь срок настоящее {a[0]:+.1%}, середина {np.median(P[:, 0]):+.1%}, 95% {np.quantile(P[:, 0], .95):+.1%}, выше в {np.mean(P[:, 0] < a[0]):.0%}; с 2024 настоящее {a[1]:+.1%}, середина {np.median(P[:, 1]):+.1%}, 95% {np.quantile(P[:, 1], .95):+.1%}, выше в {np.mean(P[:, 1] < a[1]):.0%}")
def pb(lg, s):
    r, p = J.shift_placebo(s, F); lg(f"плацебо (б): Δмед {r[0]:+.3f} против {np.median(p[:, 0]):+.3f} (лучше {np.mean(p[:, 0] < r[0]):.0%}); Σ счёта {r[1]:+.3f} против {np.median(p[:, 1]):+.3f} (лучше {np.mean(p[:, 1] < r[1]):.0%}); просадка {r[2]:+.1%} против {np.median(p[:, 2]):+.1%} (лучше {np.mean(p[:, 2] > r[2]):.0%})")
if __name__ == "__main__":
    W = sys.argv[1:] or ["T", "M", "S"]; lg = L.Log("r6_" + "".join(W)); rng = np.random.default_rng(6)
    if "T" in W:
        s = I.worst(I.T); (y, q), g, z = bestq(s); lg(f"Т: лучший квартал {y} Q{q + 1} {g:+.0%}")
        table(lg, "Т", {"главная": s, "20/50/100": I.worst(I.T, ns=(20, 50, 100)), "100/150/200": I.worst(I.T, ns=(100, 150, 200)), "знак 30/90/180": I.worst(I.T, mode="mom", ns=(30, 90, 180)), "без поправки на волат.": I.worst(I.T, tv=0), "лонг/шорт": I.worst(I.T, short=True), "+10 б.п.": I.worst(I.T, cost=.002), "на 2 дня позже": I.T(lag=2)[0], "без лучшего квартала": z})
        t, c = I.btc_full(); w = I.T_w(c); a = int(np.argmax(t >= L.T0 - 3)); P = []
        for _ in range(200): v = w.copy(); v[a:] = np.roll(w[a:], int(rng.integers(90, len(w) - a - 90))); x = I.T(w=v)[0]; P.append((L.own(x)["cagr"], L.own(x, "2024-01-01")["cagr"]))
        plc(lg, "Т, доли сдвинуты по времени", s, P, 200); pb(lg, s)
    if "M" in W:
        s = I.worst(I.M); (y, q), g, z = bestq(s); lg(f"\nМ: лучший квартал {y} Q{q + 1} {g:+.0%}")
        table(lg, "М", {"главная": s, "только лонг": I.worst(I.M, longonly=True), "раз в неделю": I.worst(I.M, weekly=True), "цель 8%": I.worst(I.M, tv=.08), "цель 16%": I.worst(I.M, tv=.16), "окно 3 мес": I.worst(I.M, looks=(63,)), "окно 12 мес": I.worst(I.M, looks=(252,)), "+10 б.п.": I.worst(I.M, cost=.0015), "без лучшего квартала": z, **{"без " + e: I.worst(I.M, drop=e) for e in I.ETF}})
        P = []
        for _ in range(200): x = I.M(sigf=lambda i, p: rng.choice([-1, -1 / 3, 1 / 3, 1], len(I.ETF))); P.append((L.own(x)["cagr"], L.own(x, "2024-01-01")["cagr"]))
        plc(lg, "М, случайные стороны", s, P, 200); pb(lg, s)
    if "S" in W:
        import c29_xs as X
        w = lambda **k: min((X.run(lag=0, **k), X.run(lag=1, **k)), key=lambda v: np.nansum(np.log1p(v))); s = w(); (y, q), g, z = bestq(s); lg(f"\nС: лучший квартал {y} Q{q + 1} {g:+.0%}"); con = X.run(detail=True)[1]
        table(lg, "С", {"главная": s, "14 дн": w(look=14), "56 дн": w(look=56), "20 монет": w(n=20, m=4), "50 монет": w(n=50, m=10), "по 3 монеты": w(m=3), "по 10 монет": w(m=10), "издержки ×2": w(cost=.0019), "на 2 дня позже": X.run(lag=2), "без лучшего квартала": z, "без лучшей монеты": w(drop=int(np.argmax(con)))})
        pb(lg, s); J.judge(lg, "С", s, modes=("hold",)); [J.judge(lg, "С", s, b, modes=("hold",)) for b in ("K", "E1")]; J.link(lg, "С", s)
