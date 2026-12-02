"""Круг 3: проверочная выборка для финалистов, записанных в журнале до расчёта (F1–F4). Запуск: python3 st5_r3.py"""
import numpy as np

import st5_lib as S


def crash(k, Z, up=False):
    def mk(d):
        c = S.zret(d, k) < -Z
        if up: c &= S.daily_regime(d)[0] > 1
        return S.first(c).astype(float)
    return mk


F = [("F1 обвал 2ч z<−5, 4ч", crash(24, 5)), ("F2 = F1 выше SMA200", crash(24, 5, True)), ("F3 обвал 4ч z<−4, 4ч", crash(48, 4)), ("F4 обвал 1ч z<−5, 4ч", crash(12, 5))]
for xs in (0.0, 0.001, 0.003):
    print(f"\n===== доп. проскальзывание {xs * 1e4:.0f} б.п. на сторону =====")
    for nm, mk in F:
        S.report(f"{nm} | (а) 2024–26, монеты разработки", S.collect(mk, S.DEV, "test", hold=48, xslip=xs))
        S.report(f"{nm} | (б) новые монеты, вся история", S.collect(mk, S.NEW, None, hold=48, xslip=xs))
