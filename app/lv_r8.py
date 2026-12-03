"""LV круг 8: размер по силе сигнала (LC1 по падению OI за 1 ч) и лесенка WL (вторая лимитка −25σ/−30σ на 6 ликвидных монетах). Реалистичное исполнение лимиток.
Запуск: python3 lv_r8.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1
import lv_r7 as R7
import st5_ev2 as E
import st5_lib as S
import sx_r2 as R2


def oi_drop(R):
    out = np.zeros(len(R["r"]))
    for s in set(R["sym"]):
        d = S.load(s); M = E.met(d)
        if M is None: continue
        ch = E.chg(M["oi"], 12); k = R["sym"] == s; out[k] = ch[R["i_sig"][k]]
    return out


def build(pn):
    p = V.PERIODS[pn]; lc, wl = R1.legs(p)
    w25 = V.gen(R2.WLs(25, 1.0, 48, 0, None), p, name="WL25"); w30 = V.gen(R2.WLs(30, 1.0, 48, 0, None), p, name="WL30")
    R = V.cat(lc, wl, w25, w30, legs=[0, 1, 2, 3])
    R["oi"] = oi_drop(R)
    return R, p


def run(R, p, nf_lc, g5, g8, nf_wl, ladder, lad_mult, K=2, **kw):
    lg = R["leg"]; liq = np.isin(R["sym"], list(R7.LIQ6))
    w = np.zeros(len(lg))
    lcw = np.where(R["oi"] < -0.08, g8, np.where(R["oi"] < -0.05, g5, 1.0))
    w[lg == 0] = nf_lc * lcw[lg == 0]
    w[(lg == 1) & liq] = nf_wl
    if ladder: w[(lg == ladder) & liq] = nf_wl * lad_mult
    rest = (lg >= 1).astype(int)
    # лесенка — отдельная позиция на той же монете: номер монеты сдвигаем по ноге
    R2_ = dict(R); R2_["sym"] = np.array([s + ("" if l < 2 else f"#{l}") for s, l in zip(R["sym"], lg)])
    return V.port(R2_, p, nf=1.0, w=w, L=None, cap=50, K=K, Kr=3 if ladder else 1, cross=1, rest=rest, lev_by_coin={s + f"#{l}": V.maxlev(s) for s in R7.LIQ6 for l in (2, 3)}, **kw)


if __name__ == "__main__":
    data = {pn: build(pn) for pn in ("DEV2", "OLD")}
    for pn, (R, p) in data.items():
        r = R["r"] - R["fund"]
        for nm, k in (("LC1 OI −3…−5%", (R["leg"] == 0) & (R["oi"] >= -0.05)), ("LC1 OI −5…−8%", (R["leg"] == 0) & (R["oi"] < -0.05) & (R["oi"] >= -0.08)),
                      ("LC1 OI < −8%", (R["leg"] == 0) & (R["oi"] < -0.08)), ("WL −17σ (6 монет)", (R["leg"] == 1) & np.isin(R["sym"], list(R7.LIQ6))),
                      ("WL −25σ (6 монет)", (R["leg"] == 2) & np.isin(R["sym"], list(R7.LIQ6))), ("WL −30σ (6 монет)", (R["leg"] == 3) & np.isin(R["sym"], list(R7.LIQ6)))):
            m = V.mae(V.sub(R, k)) if k.sum() else np.zeros(1)
            print(f"[{pn}] {nm:20s} n {k.sum():4d} ср {r[k].mean() * 1e4:+5.0f} б.п. + {np.mean(r[k] > 0):.0%} MAE 1% {np.percentile(m, 1) * 100:.1f}%")
    ok = []
    for nf_lc, (g5, g8), nf_wl, (lad, lm) in itertools.product((0.2, 0.3, 0.4), ((1, 1), (1.5, 2.5), (2, 3), (1.5, 1.5), (1, 2)), (0.24, 0.36),
                                                            ((0, 0), (2, 1.0), (2, 2.0), (3, 1.0), (3, 2.0))):
        o = {pn: run(R, p, nf_lc, g5, g8, nf_wl, lad, lm) for pn, (R, p) in data.items()}
        a, b = o["DEV2"], o["OLD"]; g = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in o.values())
        cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
        print(f"LC1 {nf_lc} вес OI−5% ×{g5} OI−8% ×{g8} | WL {nf_wl} лесенка {['нет', '', '−25σ', '−30σ'][lad]} ×{lm}: DEV2 {cg(a)} −{a['mdd']:.0%} | OLD {cg(b)} −{b['mdd']:.0%} "
              f"| номинал≤{a['maxexp']:.1f}/{b['maxexp']:.1f}× {'*' if g else ''}")
        if g: ok.append((min(a["cagr"], b["cagr"]), nf_lc, g5, g8, nf_wl, lad, lm, a, b))
    print("\nлучшие допустимые:")
    for sc, nf_lc, g5, g8, nf_wl, lad, lm, a, b in sorted(ok, key=lambda x: -x[0])[:15]:
        print(f"LC1 {nf_lc} ×{g5}/×{g8} WL {nf_wl} лесенка {['нет', '', '−25σ', '−30σ'][lad]} ×{lm}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} | номинал≤{a['maxexp']:.1f}/{b['maxexp']:.1f}×")
