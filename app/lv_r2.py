"""LV круг 2: портфель SX-A с плечом — сетка (доля маржи m, плечо L, число позиций K, изолированная/кросс). Запуск: python3 lv_r2.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1

MS = (0.05, 0.1, 0.15, 0.2, 0.3, 0.5)
LS = (1, 2, 3, 4, 5)
KS = (2, 3, 5, 8, 64)


def grid(R, p, cross):
    out = {}
    for m, L, K in itertools.product(MS, LS, KS):
        out[(m, L, K)] = V.port(R, p, m=m, L=L, cap=50, K=K, cross=cross)
    return out


if __name__ == "__main__":
    data = {}
    for pn in ("DEV2", "OLD"):
        p = V.PERIODS[pn]; lc, wl = R1.legs(p); data[pn] = (V.cat(lc, wl), p)
    res = {}
    for cross in (0, 1):
        for pn, (R, p) in data.items(): res[(cross, pn)] = grid(R, p, cross)
    for cross in (0, 1):
        print(f"\n=== {'КРОСС' if cross else 'ИЗОЛИРОВАННАЯ'} маржа: в год DEV2 / OLD, просадка DEV2 / OLD, ликвидаций; * = допустимо (0 разорений, просадка ≤ 50% в обоих) ===")
        for L, K in itertools.product(LS, KS):
            row = []
            for m in MS:
                a = res[(cross, "DEV2")][(m, L, K)]; b = res[(cross, "OLD")][(m, L, K)]
                ok = (not a["ruined"]) and (not b["ruined"]) and a["mdd"] <= 0.5 and b["mdd"] <= 0.5
                cg = lambda o: "разор" if o["ruined"] else f"{o['cagr']:+.0%}"  # noqa: E731
                row.append(f"m{m:.0%}:{cg(a)}/{cg(b)} −{a['mdd']:.0%}/−{b['mdd']:.0%} л{a['nliq']}/{b['nliq']}{'*' if ok else ' '}")
            print(f"L {L}× K {K:2d} | " + " | ".join(row))
    print("\n=== лучшие допустимые (по минимуму из годовых DEV2 и OLD) ===")
    allok = []
    for cross in (0, 1):
        for k in res[(cross, "DEV2")]:
            a = res[(cross, "DEV2")][k]; b = res[(cross, "OLD")][k]
            if a["ruined"] or b["ruined"] or a["mdd"] > 0.5 or b["mdd"] > 0.5: continue
            allok.append((min(a["cagr"], b["cagr"]), cross, k, a, b))
    for sc, cross, k, a, b in sorted(allok, key=lambda x: -x[0])[:25]:
        print(f"{'кросс' if cross else 'изол '} m {k[0]:.0%} L {k[1]}× K {k[2]:2d}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} ликв {a['nliq']} номинал≤{a['maxexp']:.1f}× | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} ликв {b['nliq']} номинал≤{b['maxexp']:.1f}×")
