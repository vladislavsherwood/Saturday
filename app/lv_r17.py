"""LV круг 17: стресс LV-A (классовый размер ×1,25, WL 0,36, кросс): проскальзывание, задержка 2 свечи, марк хуже фитиля, фандинг ×3, плечо выше; синтетический обвал.
Запуск: python3 lv_r17.py"""
import numpy as np

import lv_lib as V
import lv_r1 as R1
import lv_r11 as R11
import lv_r15 as R15
import sx_r2 as R2
import sx_r3 as R3

MULT, NFW = 1.25, 0.36

if __name__ == "__main__":
    for pn in ("DEV2", "OLD", "HOLD"):
        p = V.PERIODS[pn]; R, _ = R11.legs_v(pn)
        print(V.pline(f"[{pn}] LV-A база", R15.run(R, p, MULT, NFW)))
        for xs in (0.001, 0.003):
            Rx = V.cat(*R1.legs(p, xs=xs, tag=f"x{int(xs * 1e4)}"))
            print(V.pline(f"[{pn}] проскальзывание +{xs * 1e4:.0f} б.п.", R15.run(Rx, p, MULT, NFW, xslip=0.0)))
        lc = V.gen(R3.LC(1, 0.03, 288, 0.0, 0.0), p, name="LC1_d2", delays=(2,)); wl = V.gen(R2.WLs(17, 1.0, 48, 0, None), p, name="WL17_d2", delays=(2,))
        print(V.pline(f"[{pn}] задержка 2 свечи", R15.run(V.cat(lc, wl), p, MULT, NFW)))
        for wk in (0.02, 0.05):
            print(V.pline(f"[{pn}] марк хуже фитиля на {wk:.0%}", R15.run(R, p, MULT, NFW, wick=wk)))
        Rf = dict(R); Rf["fund"] = R["fund"] * 3
        print(V.pline(f"[{pn}] фандинг ×3", R15.run(Rf, p, MULT, NFW)))
        for m in (1.5, 2.0):
            print(V.pline(f"[{pn}] множитель ×{m}", R15.run(R, p, m, NFW)))
        Rx = V.cat(*R1.legs(p, xs=0.001, tag="x10")); Rx["fund"] = Rx["fund"] * 3
        print(V.pline(f"[{pn}] всё сразу: +10 б.п., марк −2%, фандинг ×3", R15.run(Rx, p, MULT, NFW, wick=0.02)))
    print("\n=== синтетический обвал (доля счёта, потерянная мгновенно) ===")
    wl_n = 4 * NFW * MULT; lc_n = 2 * 0.3 * MULT * 0.5
    for x in (0.2, 0.3, 0.4):
        loss = wl_n * x + lc_n * 0.5
        print(f"4 лимитки WL по {NFW * MULT:.2f} (итого {wl_n:.2f}×) падают ещё на {x:.0%} + 2 LC1 по {0.3 * MULT * 0.5:.2f} падают на 50%: потеря {loss:.0%} счёта "
              f"(поддерживающая маржа кросс-счёта ≈ {(wl_n * 0.02 + lc_n * 0.05) * 100:.0f}% — {'ликвидация счёта' if 1 - loss < (wl_n * (1 - x) * 0.02 + lc_n * 0.5 * 0.05) else 'счёт жив'})")
