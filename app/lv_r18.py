"""LV круг 18: WL зафиксирован 0,3 счёта на монету класса 1; размер LC1 (×m) и K подбираются при ограничениях просадки и синтетического обвала.
Запуск: python3 lv_r18.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r10 as R10
import lv_r11 as R11
import lv_r15 as R15

WL_N = 0.30


def weights(R, m_lc, plan=True):
    c = np.array([R15.cls(s) for s in R["sym"]])
    w = np.where(R["leg"] == 0, 0.3 * m_lc * c, np.where(c >= 1, WL_N, 0.0))
    if plan:
        F = R10.filt(R); w[(R["leg"] == 0) & ~F["plan"]] = 0
    return w


def run(R, p, m_lc, K=2, plan=True, **kw):
    return V.port(R, p, nf=1.0, w=weights(R, m_lc, plan), L=None, cap=50, K=K, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int), **kw)


if __name__ == "__main__":
    data = {pn: R11.legs_v(pn) for pn in ("DEV2", "OLD", "HOLD")}
    for K, m in itertools.product((2, 3), (1.25, 1.5, 2.0, 2.5, 3.0)):
        syn = 4 * WL_N * 0.3 + K * 0.3 * m * 0.5 * 0.5     # LC1 на альтах класса 0,5 падают на 50%
        syn1 = 4 * WL_N * 0.3 + K * 0.3 * m * 1.0 * 0.3   # или LC1 на монетах класса 1 падают на 30%
        s = f"K {K} LC1 ×{m} (класс 1: {0.3 * m:.2f}, класс 0,5: {0.15 * m:.2f}) синтетика {max(syn, syn1):.0%}"
        for pn, (R, p) in data.items():
            o = run(R, p, m, K)
            s += f" | {pn} {'РАЗОР' if o['ruined'] else f'{o[chr(99) + chr(97) + chr(103) + chr(114)]:+.0%}'} −{o['mdd']:.0%}"
        print(s, flush=True)
