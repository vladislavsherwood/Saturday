"""LV круг 11: плато параметров LC1 и WL в реалистичном портфеле (LC1 с фильтром плана combo7, WL на 6 ликвидных монетах, кросс, K 2, Kr 1, номинал ×mult).
Запуск: python3 lv_r11.py"""
import itertools
from multiprocessing import Pool

import numpy as np

import lv_lib as V
import lv_r1 as R1
import lv_r7 as R7
import lv_r10 as R10
import st5_ev2 as E
import st5_lib as S
import sx_r2 as R2

BASE_LC, BASE_WL = 0.3, 0.36


def LCv(z, x, H):
    def mk(d):
        M = E.met(d)
        if M is None: return np.zeros(len(d["c"])), {"hold": H}
        c = (S.zret(d, 12) < -z) & (E.chg(M["oi"], 12) < -x)
        return S.first(c).astype(float), {"hold": H, "cool": 12}
    return mk


def legs_v(pn, lcp=None, wlp=None):
    p = V.PERIODS[pn]; lc0, wl0 = R1.legs(p)
    lc = lc0 if lcp is None else V.gen(LCv(*lcp), p, name=f"r11_LC_{lcp[0]}_{lcp[1]}_{lcp[2]}")
    wl = wl0 if wlp is None else V.gen(R2.WLs(wlp[0], wlp[1], wlp[2], 0, None), p, name=f"r11_WL_{wlp[0]}_{wlp[1]}_{wlp[2]}")
    return V.cat(lc, wl), p


def evalR(R, p, mult=1.25, plan=True, **kw):
    w = R7.weights(R, BASE_LC * mult, BASE_WL * mult, "liq6")
    if plan:
        F = R10.filt(R); w[(R["leg"] == 0) & ~F["plan"]] = 0
    return V.port(R, p, nf=1.0, w=w, L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int), **kw)


def job(a):
    kind, par = a; out = {}
    for pn in ("DEV2", "OLD"):
        R, p = legs_v(pn, par if kind == "LC" else None, par if kind == "WL" else None); out[pn] = evalR(R, p)
    return kind, par, out


if __name__ == "__main__":
    jobs = [("LC", (z, x, H)) for z, x, H in itertools.product((2.5, 3.0, 3.5), (0.02, 0.03, 0.04), (144, 288, 432))]
    jobs += [("WL", (D, tp, H)) for D, tp, H in itertools.product((14, 17, 21), (0.5, 1.0), (24, 48, 96))]
    with Pool(4) as pool:
        for kind, par, o in pool.imap(job, jobs):
            a, b = o["DEV2"], o["OLD"]; g = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in o.values())
            cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
            print(f"{kind} {par}: DEV2 {cg(a)} −{a['mdd']:.0%} | OLD {cg(b)} −{b['mdd']:.0%} {'*' if g else ''}", flush=True)
