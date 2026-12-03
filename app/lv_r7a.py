"""LV круг 7а: кучность сигналов — MAE и доход сделок по размеру «кучи» (сигналов на всех монетах за ±1 ч) и по обвалу BTC в момент входа."""
import numpy as np

import lv_lib as V
import lv_r1 as R1
import st5_lib as S


def cluster(R, win=3600000):
    t = R["t_in"]; o = np.argsort(t); ts = t[o]
    lo = np.searchsorted(ts, t - win); hi = np.searchsorted(ts, t + win, side="right"); return hi - lo


def btc_z(R):
    b = S.load("BTCUSDT"); z = S.zret(b, 12); j = np.searchsorted(b["t"], R["t_in"]) - 1
    return z[np.clip(j, 0, len(z) - 1)]


if __name__ == "__main__":
    for pn in ("DEV2", "OLD"):
        lc, wl = R1.legs(V.PERIODS[pn]); R = V.cat(lc, wl); cs = cluster(R); bz = btc_z(R); m = V.mae(R); r = R["r"] - R["fund"]
        for nm, k in (("одиночные (1)", cs == 1), ("2–3", (cs >= 2) & (cs <= 3)), ("4–7", (cs >= 4) & (cs <= 7)), ("≥ 8", cs >= 8),
                      ("BTC z1ч > −2", bz > -2), ("BTC z1ч −2…−3", (bz <= -2) & (bz > -3)), ("BTC z1ч < −3", bz <= -3)):
            for lg, ln in ((0, "LC1"), (1, "WL")):
                kk = k & (R["leg"] == lg)
                if kk.sum() < 5: continue
                print(f"[{pn}] {ln:3s} {nm:16s} n {kk.sum():4d} ср {r[kk].mean() * 1e4:+5.0f} б.п. + {np.mean(r[kk] > 0):.0%} MAE медиана {np.median(m[kk]) * 100:5.1f}% 1% {np.percentile(m[kk], 1) * 100:6.1f}% худш {m[kk].min() * 100:4.0f}%")
