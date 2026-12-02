"""LV круг 1: SX-A (LC1 + WL без стопа) — распределение худшего движения против позиции (MAE), доля ликвидаций и доход на маржу при изолированном плече L.
Сверка стенда: портфель при L=1 против sx_lib.port. Запуск: python3 lv_r1.py"""
import numpy as np

import lv_lib as V
import st5_lib as S
import sx_lib as X
import sx_r2 as R2
import sx_r3 as R3


def legs(period, sl=0.0, xs=0.0, tag=""):
    lc = V.gen(R3.LC(1, 0.03, 288, 0.0, sl), period, name=f"LC1_sl{sl}{tag}", xslip=xs)
    wl = V.gen(R2.WLs(17, 1.0, 48, 0, sl if sl else None), period, name=f"WL17_sl{sl}{tag}", xslip=xs)
    return lc, wl


def lev_table(nm, R):
    mae = V.mae(R); r = R["r"] - R["fund"]; yr = (R["t_in"] // 31557600000 + 1970)
    q = np.percentile(mae, [50, 90, 99]) * 100
    print(f"\n{nm}: n {len(r)}, ср {r.mean() * 1e4:+.0f} б.п. на номинал (после фандинга, фандинг ср {R['fund'].mean() * 1e4:+.1f} б.п.), MAE медиана {q[0]:.1f}% 90% {q[1]:.1f}% 99% {q[2]:.1f}% худшая {mae.min() * 100:.1f}%")
    mm = np.array([V.mmr(s) for s in R["sym"]]); lmx = np.array([V.maxlev(s) for s in R["sym"]])
    for L in (1, 2, 3, 4, 5, 7, 10, 15, 20, 40):
        Le = np.minimum(L, lmx); dl = (1 / Le - mm) / (1 - mm); liq = mae <= -dl
        rm = np.where(liq, -1.0, Le * r)                # доход на маржу
        ys = " ".join(f"{y % 100}:{np.log1p(np.maximum(rm[yr == y], -0.999)).sum():+.1f}" for y in sorted(set(yr)))
        print(f"   L {L:2d}×: ликвидаций {liq.sum():4d} ({liq.mean():5.1%}) | доход на маржу ср {rm.mean() * 100:+6.2f}% медиана {np.median(rm) * 100:+6.2f}% "
              f"+ {np.mean(rm > 0):.0%} | Σlog {np.log1p(np.maximum(rm, -0.999)).sum():+7.1f} | {ys}")


if __name__ == "__main__":
    for pn in ("DEV2", "P23", "OLD", "HOLD"):
        p = V.PERIODS[pn]; lc, wl = legs(p)
        if lc is not None: lev_table(f"LC1 [{pn}]", lc)
        lev_table(f"WL −17σ [{pn}]", wl)
    print("\n=== сверка: портфель f 10% / 20% при L=1 (sx_lib.port — по закрытым сделкам; lv — по минимумам свечей) ===")
    for pn in ("DEV2", "P23"):
        p = V.PERIODS[pn]; lc, wl = legs(p); R = V.cat(lc, wl)
        T = X.trades(R3.LC(1, 0.03, 288, 0.0, 0.0), p) + X.trades(R2.WLs(17, 1.0, 48, 0, None), p)
        for f, cap in ((0.1, 1.0), (0.2, 2.0)):
            eq, cagr, mdd, n = X.port(T, f, cap)
            o = V.port(R, p, m=f, L=1, cap=cap)
            print(f"[{pn}] f {f:.0%} cap {cap:.0f}: sx ×{eq:.2f} {cagr:+.0%} −{mdd:.0%} n {n} | lv ×{o['eq']:.2f} {o['cagr']:+.0%} −{o['mdd']:.0%} n {o['taken']}")
