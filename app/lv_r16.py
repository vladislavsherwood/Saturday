"""LV круг 16: HOLD (2026-06…11) для финалистов LV-A/LV-B (классовый размер) и схемы «6 ликвидных»: сделки, портфель, +10 б.п., по месяцам. Запуск: python3 lv_r16.py"""
import numpy as np

import lv_lib as V
import lv_r10 as R10
import lv_r11 as R11
import lv_r12 as R12
import lv_r15 as R15

if __name__ == "__main__":
    p = V.PERIODS["HOLD"]
    for xs in (0.0, 0.001):
        R, _ = R11.legs_v("HOLD") if xs == 0 else (V.cat(*__import__("lv_r1").legs(p, xs=xs, tag="x10")), p)
        F = R10.filt(R); r = R["r"] - R["fund"]
        c = np.array([R15.cls(s) for s in R["sym"]])
        k1 = (R["leg"] == 0) & F["plan"]; k2 = (R["leg"] == 1) & (c >= 1)
        print(f"\nиздержки +{xs * 1e4:.0f} б.п.: LC1 (план ≥ 1) n {k1.sum()} ср {r[k1].mean() * 1e4:+.0f} б.п. + {np.mean(r[k1] > 0):.0%} | "
              f"LC1 без плана n {(R['leg'] == 0).sum()} ср {r[R['leg'] == 0].mean() * 1e4:+.0f} | WL класс 1 n {k2.sum()} ср {r[k2].mean() * 1e4:+.0f} б.п. + {np.mean(r[k2] > 0):.0%}")
        for nm, o in (("LV-A (WL 0,36)", R15.run(R, p, 1.25, 0.36)), ("LV-B (WL 0,5)", R15.run(R, p, 1.25, 0.5)), ("6 ликвидных ×1,25", R12.run(R, p, 1.25)),
                      ("LV-B без плана", R15.run(R, p, 1.25, 0.5, plan=False))):
            print(V.pline(f"   {nm}", o))
            if xs == 0 and nm.startswith("LV-B ("):
                d = o["daily"]; ms = [d[min(i, len(d) - 1)] for i in range(0, len(d) + 30, 30)]
                print("      по 30 дней:", " ".join(f"{b / a - 1:+.1%}" for a, b in zip(ms[:-1], ms[1:])))
