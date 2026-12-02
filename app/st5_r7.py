"""Круг 7: отложенная проверка HOLD (2026-06…2026-11) для G1/G2 из журнала. Запуск: python3 st5_r7.py"""
import numpy as np

import st5_lib as S
import st5_r6 as R

for nm, D, H, tpr in (("G1 −21σ тейк ½ 4ч план≥1", 21, 48, 0.5), ("G2 −17σ тейк 0,8 4ч план≥1", 17, 48, 0.8)):
    for xs in (0.0, 0.001):
        T = R.trades(D, H, tpr, "notsell", S.HOLD, xslip=xs)
        R.rep(f"{nm} [HOLD] +{xs * 1e4:.0f} б.п.", T)
        if T:
            eq, cagr, mdd, n = R.port(T, 0.1)
            print(f"{'':58s}   портфель f 10%: итог ×{eq:.3f} за полгода, просадка −{mdd:.1%}, сделок {n}")
            for s, day, r, t0, t1 in sorted(T, key=lambda x: x[3]):
                import datetime as dt
                print(f"      {dt.datetime.utcfromtimestamp(t0 / 1000):%Y-%m-%d %H:%M} {s:14s} {r * 100:+6.2f}%")
