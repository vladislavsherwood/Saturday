"""LV круг 15: номинал по классу риска Hyperliquid (максимальное плечо монеты) — c = 1 (≥20×), 0,5 (10×), 0,25 (≤5×); WL только на монетах класса 1.
Исходные 22 монеты, новые 15 и все 37 вместе; DEV2, OLD, HOLD. Запуск: python3 lv_r15.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r10 as R10
import lv_r11 as R11
import lv_r14 as R14
import st5_lib as S


def cls(s):
    L = V.maxlev(s); return 1.0 if L >= 20 else (0.5 if L >= 10 else 0.25)


def weights(R, mult, nf_wl=0.5, plan=True):
    c = np.array([cls(s) for s in R["sym"]])
    w = np.where(R["leg"] == 0, 0.3 * mult * c, np.where(c >= 1, nf_wl * mult, 0.0))
    if plan:
        F = R10.filt(R); w[(R["leg"] == 0) & ~F["plan"]] = 0
    return w


def run(R, p, mult, nf_wl=0.5, plan=True, **kw):
    return V.port(R, p, nf=1.0, w=weights(R, mult, nf_wl, plan), L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int), **kw)


def sets(pn):
    p = V.PERIODS[pn]; R0, _ = R11.legs_v(pn); lc, wl = R14.legs_new(p, pn)
    Rn = V.cat(lc, wl) if lc is not None else None
    return {"22 исходные": R0, "15 новых": Rn, "все 37": V.cat(R0, Rn, legs=None) if Rn is not None else R0}, p


def fix_legs(Rall, R0, Rn):
    return Rall


if __name__ == "__main__":
    for pn in ("DEV2", "OLD", "HOLD"):
        p = V.PERIODS[pn]; R0, _ = R11.legs_v(pn); lc, wl = R14.legs_new(p, pn); Rn = V.cat(lc, wl)
        Ra = V.cat(*[V.sub(R0, R0["leg"] == 0), V.sub(Rn, Rn["leg"] == 0)]); Rb = V.cat(*[V.sub(R0, R0["leg"] == 1), V.sub(Rn, Rn["leg"] == 1)])
        Rall = V.cat(Ra, Rb)            # leg 0 = LC1, leg 1 = WL
        for (nm, R), mult, nfw in itertools.product((("22 исходные", R0), ("15 новых", Rn), ("все 37", Rall)), (1.0, 1.25, 1.5), (0.36, 0.5, 0.6)):
            if nm == "15 новых" and nfw != 0.5: continue
            o = run(R, p, mult, nfw)
            print(V.pline(f"[{pn}] {nm} ×{mult} WL {nfw}", o), flush=True)
