"""LV круг 10: режимные фильтры (SMA200 монеты, SMA200 BTC, план combo7, высокая волатильность) для LC1 и WL в реалистичном портфеле. Запуск: python3 lv_r10.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1
import lv_r7 as R7
import st5_lib as S

_F = {}


def feats(s):
    if s not in _F:
        d = S.load(s); s200 = S.daily_regime(d)[0]; pl = S.plan_day(d)
        sg = S.roll_std(S.lr(d), 864); med = np.full(len(sg), np.nan)
        step = 288
        for i in range(90 * 288, len(sg), step):
            med[i:i + step] = np.nanmedian(sg[i - 90 * 288:i:12])
        _F[s] = {"s200": s200, "plan": pl, "volr": sg / med}
    return _F[s]


def filt(R):
    n = len(R["r"]); out = {k: np.ones(n, bool) for k in ("sma", "btc", "plan", "vol")}
    fb = feats("BTCUSDT"); b = S.load("BTCUSDT")
    for s in set(R["sym"]):
        k = R["sym"] == s; i = R["i_sig"][k]; F = feats(s)
        out["sma"][k] = ~(F["s200"][i] < 1)
        out["plan"][k] = F["plan"][i] >= 1
        out["vol"][k] = ~(F["volr"][i] > 2)
        j = np.clip(np.searchsorted(b["t"], R["t_in"][k]) - 1, 0, len(b["t"]) - 1); out["btc"][k] = ~(fb["s200"][j] < 1)
    return out


if __name__ == "__main__":
    data = {}
    for pn in ("DEV2", "OLD"):
        R = V.cat(*R1.legs(V.PERIODS[pn])); data[pn] = (R, V.PERIODS[pn], filt(R))
        r = R["r"] - R["fund"]; m = V.mae(R)
        for f in ("sma", "btc", "plan", "vol"):
            for lg, ln in ((0, "LC1"), (1, "WL")):
                k = R["leg"] == lg
                for v, vn in ((True, "проходит"), (False, "отсечено")):
                    kk = k & (data[pn][2][f] == v)
                    if kk.sum() < 5: continue
                    print(f"[{pn}] {ln} {f:4s} {vn:8s} n {kk.sum():4d} ср {r[kk].mean() * 1e4:+5.0f} б.п. + {np.mean(r[kk] > 0):.0%} MAE 1% {np.percentile(m[kk], 1) * 100:6.1f}%")
    base = (0.3, 0.36)
    ok = []
    for f_lc, f_wl, mult in itertools.product(("нет", "sma", "btc", "plan", "vol"), ("нет", "sma", "btc", "plan", "vol"), (1.0, 1.5, 2.0)):
        o = {}
        for pn, (R, p, F) in data.items():
            w = R7.weights(R, base[0] * mult, base[1] * mult, "liq6")
            if f_lc != "нет": w[(R["leg"] == 0) & ~F[f_lc]] = 0
            if f_wl != "нет": w[(R["leg"] == 1) & ~F[f_wl]] = 0
            o[pn] = V.port(R, p, nf=1.0, w=w, L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int))
        a, b = o["DEV2"], o["OLD"]; g = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in o.values())
        cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
        print(f"фильтр LC1 {f_lc:4s} WL {f_wl:4s} номинал ×{mult}: DEV2 {cg(a)} −{a['mdd']:.0%} | OLD {cg(b)} −{b['mdd']:.0%} {'*' if g else ''}")
        if g: ok.append((min(a["cagr"], b["cagr"]), f_lc, f_wl, mult, a, b))
    print("\nлучшие допустимые:")
    for sc, f_lc, f_wl, mult, a, b in sorted(ok, key=lambda x: -x[0])[:15]:
        print(f"LC1 {f_lc} WL {f_wl} ×{mult}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} | номинал≤{a['maxexp']:.1f}/{b['maxexp']:.1f}×")
