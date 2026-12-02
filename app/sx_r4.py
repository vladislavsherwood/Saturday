"""SX круг 4: SX-A / SX-B (LC1 + WL) — портфель в DEV2/OLD и отложенная проверка HOLD. Запуск: python3 sx_r4.py"""
import numpy as np

import st5_lib as S
import sx_lib as X
import sx_r2 as R2
import sx_r3 as R3


def both(sl, period, xs=0.0):
    a = X.trades(R3.LC(1, 0.03, 288, 0.0, sl), period, xslip=xs)
    def wl(d):
        s, e = R2.WLs(17, 1.0, 48, 0, sl if sl else None)(d); return s, e
    b = X.trades(wl, period, xslip=xs)
    return a + b, a, b


for nm, sl in (("SX-A без стопа", 0.0), ("SX-B стоп 15%", 0.15)):
    for p, pn in ((S.DEV2, "DEV2"), ((1640995200000, S.OLD[1]), "2022–23"), (S.HOLD, "HOLD")):
        T, a, b = both(sl, p)
        X.summ(f"{nm} [{pn}]", T); X.summ(f"   LC1 [{pn}]", a); X.summ(f"   WL [{pn}]", b)
        if pn == "HOLD":
            X.summ(f"{nm} +10 б.п. [{pn}]", both(sl, p, 0.001)[0])
        for f, cap in ((0.1, 1.0), (0.2, 1.0), (0.2, 2.0), (0.33, 3.0)):
            eq, cagr, mdd, n = X.port(T, f, cap)
            print(f"      портфель f {f:.0%} потолок {cap:.0f}×: итог ×{eq:.2f}, в год {cagr:+.0%}, просадка −{mdd:.0%}, сделок {n}/{len(T)}")
