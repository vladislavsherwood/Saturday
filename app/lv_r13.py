"""LV круг 13: вероятность разорения и просадки — блочный бутстрэп дневных доходностей счёта (блок 5 дней), горизонт 1 и 3 года, для множителей ×0,75…×2.
Запуск: python3 lv_r13.py"""
import numpy as np

import lv_lib as V
import lv_r11 as R11
import lv_r12 as R12

if __name__ == "__main__":
    data = {pn: R11.legs_v(pn) for pn in ("DEV2", "OLD")}
    for mult in (0.75, 1.0, 1.25, 1.5, 2.0):
        dd = []; dl = []
        for pn, (R, p) in data.items():
            o = R12.run(R, p, mult); dd.append(o["daily"]); dl.append(o["dlow"])
            pd1, pr1, med1 = V.boot_ruin(o["daily"], o["dlow"], years=1.0, nsim=3000)
            print(f"×{mult} [{pn}] за 1 год: P(просадка > 50%) {pd1:.1%}, P(разорение −90%) {pr1:.2%}, медиана итога ×{med1:.2f}")
        # склейка DEV2+OLD (нормированные ряды) — смесь режимов
        a = np.r_[dd[1] / dd[1][0], dd[1][-1] / dd[1][0] * dd[0] / dd[0][0]]; b = np.r_[dl[1] / dd[1][0], dd[1][-1] / dd[1][0] * dl[0] / dd[0][0]]
        for yrs in (1.0, 3.0):
            pd_, pr_, med_ = V.boot_ruin(a, b, years=yrs, nsim=3000, seed=7)
            print(f"×{mult} [OLD+DEV2] за {yrs:.0f} г.: P(просадка > 50%) {pd_:.1%}, P(разорение −90%) {pr_:.2%}, медиана итога ×{med_:.1f}")
