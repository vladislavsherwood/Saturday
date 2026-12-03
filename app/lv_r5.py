"""LV круг 5: короткие удержания после каскада ликвидаций (LCs) и на фитиле (WLs) — окупается ли изолированное плечо 5–20×.
Запуск: python3 lv_r5.py  (параллельно 4 процесса)"""
import itertools
import sys
from multiprocessing import Pool

import numpy as np

import lv_lib as V
import st5_ev2 as E
import st5_lib as S
import sx_r2 as R2


def LCs(x, H, tp, sl, confirm):
    def mk(d):
        M = E.met(d)
        if M is None: return np.zeros(len(d["c"])), {"hold": H}
        c = (S.zret(d, 12) < -3) & (E.chg(M["oi"], 12) < -x); s = S.first(c).astype(float)
        if confirm:
            cl = d["c"]; up = np.r_[False, cl[1:] > cl[:-1]]; out = np.zeros(len(cl)); idx = np.nonzero(s)[0]
            for i in idx:
                for j in range(i + 1, min(i + 13, len(cl))):
                    if up[j]: out[j] = 1; break
            s = out
        return s, {"hold": H, "tp": tp, "sl": sl, "cool": 12}
    return mk


def run(args):
    kind, par = args
    out = []
    for pn in (("DEV2", "P23") if kind == "LC" else ("DEV2", "OLD")):
        p = V.PERIODS[pn]
        mk = LCs(*par) if kind == "LC" else R2.WLs(par[0], par[1], par[2], 0, par[3] if par[3] else None)
        R = V.gen(mk, p, name=f"r5_{kind}_{'_'.join(map(str, par))}")
        if R is None: out.append((pn, None)); continue
        m = V.mae(R); r = R["r"] - R["fund"]
        st = {"n": len(r), "avg": r.mean() * 1e4, "win": (r > 0).mean(), "q1": np.percentile(m, 1) * 100, "worst": m.min() * 100}
        pf = {L: V.port(R, p, m=0.1, L=L, cap=50, K=3, cross=0) for L in (3, 5, 10, 20)}
        out.append((pn, (st, pf)))
    return kind, par, out


if __name__ == "__main__":
    jobs = []
    for x, H, (tp, sl), cf in itertools.product((0.03, 0.06), (6, 12, 24), ((0, 0), (0.015, 0), (0, 0.03), (0.015, 0.03), (0.03, 0.03), (0.01, 0.02)), (0, 1)):
        jobs.append(("LC", (x, H, tp, sl, cf)))
    for D, tpr, H, sl in itertools.product((14, 17, 21), (0.5, 1.0), (6, 12), (0, 0.03)):
        jobs.append(("WL", (D, tpr, H, sl)))
    with Pool(4) as pool:
        for kind, par, out in pool.imap(run, jobs):
            line = f"{kind} {par}"
            for pn, v in out:
                if v is None: line += f" | {pn}: нет"; continue
                st, pf = v
                line += (f" | {pn}: n {st['n']} ср {st['avg']:+.0f} б.п. +{st['win']:.0%} MAE1% {st['q1']:.1f}% худш {st['worst']:.0f}% | "
                         + " ".join(f"{L}×:{'РАЗОР' if o['ruined'] else f'{o[chr(99)+chr(97)+chr(103)+chr(114)]:+.0%}'}/−{o['mdd']:.0%}/л{o['nliq']}" for L, o in pf.items()))
            print(line, flush=True)
