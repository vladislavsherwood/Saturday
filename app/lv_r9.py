"""LV круг 9: шорты — три новые идеи (S1 сквиз в медвежьем BTC, S2 альт против BTC, S3 разворот фандинга). Запуск: python3 lv_r9.py"""
import itertools
from multiprocessing import Pool

import numpy as np

import lv_lib as V
import lv_r6 as R6
import st5_ev2 as E
import st5_lib as S
import sx_lib as X

_B = {}


def btc_bear(d):
    if "bear" not in _B:
        b = S.load("BTCUSDT"); _B["bear"] = (b["t"], S.daily_regime(b)[0] < 1)
    t, br = _B["bear"]; j = np.clip(np.searchsorted(t, d["t"]), 0, len(t) - 1)
    return br[j] & (t[j] == d["t"])


def S1(H, sl):
    def mk(d):
        M = E.met(d)
        if M is None or d["sym"] == "BTCUSDT": return np.zeros(len(d["c"])), {"hold": H}
        c = btc_bear(d) & (S.zret(d, 12) > 3) & (E.chg(M["oi"], 12) < -0.03)
        return -S.first(c).astype(float), {"hold": H, "sl": sl, "cool": 12}
    return mk


def S2(H, z=4.0, oi=0.05):
    def mk(d):
        M = E.met(d)
        if M is None or d["sym"] == "BTCUSDT": return np.zeros(len(d["c"])), {"hold": H}
        b = S.load("BTCUSDT"); bt = R6.beta_series(d, b)
        j = np.clip(np.searchsorted(b["t"], d["t"]), 0, len(b["t"]) - 1); ok = b["t"][j] == d["t"]
        lb = np.where(ok, np.log(b["c"][j]), np.nan)
        rel = np.log(d["c"]) - bt * lb; rr = np.zeros(len(rel)); rr[1:] = np.diff(rel); rr = np.nan_to_num(rr)
        sd = S.roll_std(rr, 864); r24 = np.full(len(rel), np.nan); r24[24:] = rel[24:] - rel[:-24]
        c = (r24 / (sd * np.sqrt(24)) > z) & (E.chg(M["oi"], 24) > oi)
        return -S.first(c).astype(float), {"hold": H, "cool": 12}
    return mk


def S3(H):
    def mk(d):
        fr = d["fund"]; p = E.pctl(fr, 90 * 288)
        hi = np.zeros(len(fr), bool); hp = (p > 0.95).astype(float); cs = np.cumsum(np.r_[0, hp]); hi[288:] = (cs[288 + 1:] - cs[1:len(fr) - 288 + 1]) > 0
        c = hi & (p < 0.5) & (S.zret(d, 48) < -2)
        return -S.first(c).astype(float), {"hold": H, "cool": 12}
    return mk


def make(spec):
    k, args = spec
    return {"S1": S1, "S2": S2, "S3": S3}[k](*args)


def job(a):
    nm, spec = a; mk = make(spec); out = []
    for pn in ("DEV2", "P23"):
        T = X.trades(mk, V.PERIODS[pn]); o = X.summ(f"{nm} [{pn}]", T, show=False)
        T10 = X.trades(mk, V.PERIODS[pn], xslip=0.001); o10 = X.summ("", T10, show=False)
        out.append((pn, o, o10))
    return nm, out


if __name__ == "__main__":
    jobs = [(f"S1 сквиз/медвежий BTC, {H // 12}ч, стоп {sl or 'нет'}", ("S1", (H, sl))) for H, sl in itertools.product((48, 144, 288), (0.0, 0.1))]
    jobs += [(f"S2 альт/BTC z>{z} OI+{oi:.0%}, {H // 12}ч (только нога альта)", ("S2", (H, z, oi))) for H, z, oi in itertools.product((144, 288), (4.0, 5.0), (0.05, 0.10))]
    jobs += [(f"S3 разворот фандинга, {H // 12}ч", ("S3", (H,))) for H in (48, 144, 288)]
    with Pool(4) as p:
        for nm, out in p.imap(job, jobs):
            s = nm
            for pn, o, o10 in out:
                if o is None: s += f" | {pn}: нет сделок"; continue
                ys = " ".join(f"{y % 100}:{v:+.1f}" for y, v in sorted(o["years"].items()))
                s += (f" | {pn}: n {o['n']} ср {o['avg']:+.0f} б.п. (+10 б.п.: {o10['avg']:+.0f}) + {o['win']:.0%} без10 {o['ex10']:+.2f} мон {o['pos']}/{o['nc']} худш {o['worst'] * 100:+.0f}% {ys}")
            print(s, flush=True)
