"""c29 круг 7 (ПОСЛЕ просмотра круга 6 — только объяснение, в зачёт не идёт): сосед «Т лонг/шорт BTC» с фактическим фандингом и бесплатным залогом. Запуск: python3 c29_r7.py"""
import numpy as np

import c29_ideas as I
import c29_judge as J
import c29_lib as L
import c29_lv as LV

z = np.load(LV.S.DIR + "/BTCUSDT_fund.npz"); f = np.zeros(L.N); d = ((z["t"] - 60000) // 86400000).astype(int) - L.T0; k = (d >= 0) & (d < L.N); np.add.at(f, d[k], z["r"][k])


def LS(lag=0, cost=.001, tb=True, sides=(1, 1), **kw):
    """перп в обе стороны: фандинг платится лонгом и получается шортом; tb=False — на залог дохода нет"""
    t, c = I.btc_full(); p = I.T_w(c, short=True, **kw); p = np.where(p > 0, p * sides[0], p * sides[1]); n = len(c); r = np.r_[0.0, c[1:] / c[:-1] - 1]; pos = np.full(n, np.nan); pos[2 + lag:] = p[:-(2 + lag)]
    dw = np.abs(np.diff(np.r_[0.0, np.nan_to_num(pos), 0.0]))[1:]; dw[-1] = 0; o = np.full(L.N, np.nan)
    for i in range(n):
        j = t[i] - L.T0
        if 0 <= j < L.N and np.isfinite(pos[i]): o[j] = pos[i] * r[i] - pos[i] * f[j] + (L.TB[j] if tb else 0) - dw[i] * cost
    return o


lg = L.Log("r7"); w = lambda **k: min((LS(lag=0, **k), LS(lag=1, **k)), key=lambda v: np.nansum(np.log1p(v)))
for nm, s in {"лонг/шорт, фандинг, залог под векселя": w(), "то же, залог без дохода": w(tb=False), "20/50/100": w(ns=(20, 50, 100)), "100/150/200": w(ns=(100, 150, 200)), "+10 б.п.": w(cost=.002), "только шорт": w(sides=(0, 1)), "только лонг": w(sides=(1, 0))}.items():
    a, h, g = L.own(s, "2018-01-01", "2024-01-01"), L.own(s, "2024-01-01"), L.own(s, "2026-06-01"); b0, t0, m = L.evalmix("combo8", s, 0.0), L.evalmix("combo8", J.tb_like(s), .1), L.evalmix("combo8", s, .1); x, v = J.cmp_(m, b0), J.cmp_(m, t0); y = J.yr_delta("combo8", s, .1, J.tb_like(s))
    lg(f"{nm:40s} 18–23 {a['cagr']:+.1%} −{a['mdd']:.0%} | с 2024 {h['cagr']:+.1%} −{h['mdd']:.0%} | с 06.2026 {g['tot']:+.1%} | годы {' '.join(f'{q:+.2f}' for q in L.syears(s))} | смесь 10%: к базе {x['dm']:+.3f}/{x['dp']:+.3f} ({x['up']}/{x['n']}), к векселям {v['dm']:+.3f}/{v['dp']:+.3f} ({v['up']}/{v['n']}) просадка {v['dd']:+.1%} Σ {y.sum():+.3f} лет {(y > 0).sum()}/7")
J.link(lg, "Т лонг/шорт", w())
