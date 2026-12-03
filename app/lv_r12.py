"""LV круг 12: кривая «плечо → рост / просадка / ликвидации» для финальной схемы.
(а) кросс-маржа: множитель номинала (плечо счёта) 0,25…4, точка Келли (максимум роста) и выбор по ограничению просадки;
(б) изолированная маржа: тот же номинал, плечо позиции L = 1…40× (маржа = номинал / L) — сколько ликвидаций добавляет высокое плечо.
Запуск: python3 lv_r12.py [мн. по умолчанию 1.25]"""
import sys

import numpy as np

import lv_lib as V
import lv_r11 as R11
import lv_r7 as R7
import lv_r10 as R10


def weights(R, mult, plan=True):
    w = R7.weights(R, R11.BASE_LC * mult, R11.BASE_WL * mult, "liq6")
    if plan:
        F = R10.filt(R); w[(R["leg"] == 0) & ~F["plan"]] = 0
    return w


def run(R, p, mult, cross=1, L=None, **kw):
    return V.port(R, p, nf=1.0, w=weights(R, mult), L=L, cap=50, K=2, Kr=1, cross=cross, rest=(R["leg"] == 1).astype(int), **kw)


if __name__ == "__main__":
    M0 = float(sys.argv[1]) if len(sys.argv) > 1 else 1.25
    data = {pn: R11.legs_v(pn) for pn in ("DEV2", "OLD")}
    print("=== (а) кросс-маржа: множитель номинала → рост / просадка / макс. номинал счёта ===")
    best = {}
    for mult in (0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0):
        s = f"×{mult:4.2f}"
        for pn, (R, p) in data.items():
            o = run(R, p, mult)
            s += f" | {pn}: {'РАЗОРЕНИЕ' if o['ruined'] else f'{o[chr(99) + chr(97) + chr(103) + chr(114)]:+5.0%}'} −{o['mdd']:.0%} номинал≤{o['maxexp']:.1f}×"
            if not o["ruined"] and o["cagr"] > best.get(pn, (-9, 0))[0]: best[pn] = (o["cagr"], mult)
        print(s)
    print("максимум роста (Келли):", {k: f"×{v[1]} ({v[0]:+.0%})" for k, v in best.items()})
    print(f"\n=== (б) изолированная маржа, номинал ×{M0}: плечо позиции → рост / просадка / ликвидации (плечо не выше максимума монеты) ===")
    for L in (1, 2, 3, 4, 5, 7, 10, 15, 20, 40):
        s = f"L {L:2d}×"
        for pn, (R, p) in data.items():
            o = run(R, p, M0, cross=0, L=L)
            s += f" | {pn}: {'РАЗОРЕНИЕ' if o['ruined'] else f'{o[chr(99) + chr(97) + chr(103) + chr(114)]:+5.0%}'} −{o['mdd']:.0%} ликв {o['nliq']}/{o['taken']}"
        print(s)
    print(f"\n=== (в) кросс-маржа, номинал ×{M0}, плечо позиции L (кросс: плечо задаёт только начальную маржу; ликвидация — по счёту) ===")
    for L in (3, 10, 40):
        s = f"L {L:2d}×"
        for pn, (R, p) in data.items():
            o = run(R, p, M0, cross=1, L=L)
            s += f" | {pn}: {'РАЗОРЕНИЕ' if o['ruined'] else f'{o[chr(99) + chr(97) + chr(103) + chr(114)]:+5.0%}'} −{o['mdd']:.0%} сделок {o['taken']}"
        print(s)
