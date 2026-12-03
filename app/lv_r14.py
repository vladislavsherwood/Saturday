"""LV круг 14: монеты вне подбора (15 перпов) — сделки LC1/WL и финальная схема на них. Запуск: python3 lv_r14.py"""
import os

import numpy as np

import lv_lib as V
import lv_r7 as R7
import st5_lib as S
import sx_lib as X
import sx_r2 as R2
import sx_r3 as R3

NEWC = ["ARBUSDT", "OPUSDT", "APTUSDT", "INJUSDT", "TIAUSDT", "SEIUSDT", "AAVEUSDT", "UNIUSDT", "ATOMUSDT", "FILUSDT", "ETCUSDT", "WLDUSDT", "LDOUSDT", "CRVUSDT", "1000SHIBUSDT"]
ALLP = (1577836800000, S.HOLD[1])


def top_liq(coins, k=6):
    v = []
    for s in coins:
        d = S.load(s); t = d["t"]; m = (t >= 1735689600000) & (t < 1767225600000)
        v.append((d["qv"][m].sum(), s))
    return [s for _, s in sorted(v, reverse=True)[:k]]


def legs_new(p, tag):
    lc = V.gen(R3.LC(1, 0.03, 288, 0.0, 0.0), p, coins=NEWC, name=f"new_LC1_{tag}")
    wl = V.gen(R2.WLs(17, 1.0, 48, 0, None), p, coins=NEWC, name=f"new_WL17_{tag}")
    return lc, wl


if __name__ == "__main__":
    L6 = top_liq(NEWC); print("6 самых ликвидных новых (объём 2025):", L6)
    for pn, p in (("OLD", S.OLD), ("DEV2", S.DEV2), ("HOLD", S.HOLD), ("ВСЯ", ALLP)):
        T1 = X.trades(R3.LC(1, 0.03, 288, 0.0, 0.0), p, coins=NEWC); T2 = X.trades(R2.WLs(17, 1.0, 48, 0, None), p, coins=NEWC)
        X.summ(f"новые LC1 [{pn}]", T1); X.summ(f"новые WL −17σ [{pn}]", T2)
        X.summ(f"новые WL −17σ, 6 ликвидных [{pn}]", [t for t in T2 if t[0] in L6])
        if pn == "ВСЯ": continue
        lc, wl = legs_new(p, pn); R = V.cat(lc, wl)
        for mult in (1.0, 1.25, 1.5):
            w = np.where(R["leg"] == 0, 0.3 * mult, np.where(np.isin(R["sym"], L6), 0.36 * mult, 0.0))
            o = V.port(R, p, nf=1.0, w=w, L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int))
            print(V.pline(f"   схема на новых ×{mult} [{pn}]", o))
        w = np.where(R["leg"] == 0, 0.375, 0.0)
        print(V.pline(f"   только LC1 ×1,25 [{pn}]", V.port(R, p, nf=1.0, w=w, L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int))))
