"""LV круг 7: реалистичный портфель — LC1 по рынку (K, номинал nf_lc), WL лимитками на всех монетах (исполняются одновременно; номинал nf_wl, Kr), кросс-маржа.
Варианты защиты WL: нет / не выставлять лимитки при обвале BTC (z1ч < −2 на прошлой свече) / снять лимитки после ≥ 2 исполнений WL за прошлый час /
лимитки только на 6 самых ликвидных монетах (BTC ETH SOL XRP DOGE BNB). Запуск: python3 lv_r7.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1
import st5_lib as S

LIQ6 = {"BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "BNBUSDT"}


def btc_z_prev(R):
    b = S.load("BTCUSDT"); z = S.zret(b, 12); j = np.searchsorted(b["t"], R["t_in"]) - 1
    return z[np.clip(j, 0, len(z) - 1)]


def wl_prev_fills(R, win=3600000):
    """число исполнений WL за прошлый час (до свечи входа, не включая её)"""
    t = R["t_in"][R["leg"] == 1]; t = np.sort(t)
    return np.searchsorted(t, R["t_in"], side="left") - np.searchsorted(t, R["t_in"] - win, side="left")


def weights(R, nf_lc, nf_wl, var):
    w = np.where(R["leg"] == 0, nf_lc, nf_wl).astype(float)
    wl = R["leg"] == 1
    if var == "btc": w[wl & (btc_z_prev(R) < -2)] = 0
    if var == "prev": w[wl & (wl_prev_fills(R) >= 2)] = 0
    if var == "liq6": w[wl & ~np.isin(R["sym"], list(LIQ6))] = 0
    if var == "liq6x3": w[wl & np.isin(R["sym"], list(LIQ6))] *= 3; w[wl & ~np.isin(R["sym"], list(LIQ6))] = 0
    return w


def run(R, p, nf_lc, K, nf_wl, Kr, var, **kw):
    w = weights(R, nf_lc, nf_wl, var)
    return V.port(R, p, nf=1.0, w=w, L=None, cap=50, K=K, Kr=Kr, cross=1, rest=(R["leg"] == 1).astype(int), **kw)


if __name__ == "__main__":
    data = {pn: (V.cat(*R1.legs(V.PERIODS[pn])), V.PERIODS[pn]) for pn in ("DEV2", "OLD")}
    ok = []
    for var, nf_lc, K, nf_wl, Kr in itertools.product(("нет", "btc", "prev", "liq6", "liq6x3"), (0.3, 0.5, 0.75), (2, 3), (0.0, 0.03, 0.05, 0.08, 0.12), (1, 64)):
        if nf_wl == 0 and (var != "нет" or Kr != 64): continue
        o = {pn: run(R, p, nf_lc, K, nf_wl, Kr, var) for pn, (R, p) in data.items()}
        a, b = o["DEV2"], o["OLD"]; g = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in o.values())
        cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
        print(f"WL-защита {var:6s} LC1 номинал {nf_lc} K {K} | WL номинал {nf_wl} Kr {Kr:2d}: DEV2 {cg(a)} −{a['mdd']:.0%} | OLD {cg(b)} −{b['mdd']:.0%} "
              f"| макс.номинал {a['maxexp']:.1f}/{b['maxexp']:.1f}× {'*' if g else ''}")
        if g: ok.append((min(a["cagr"], b["cagr"]), var, nf_lc, K, nf_wl, Kr, a, b))
    print("\nлучшие допустимые:")
    for sc, var, nf_lc, K, nf_wl, Kr, a, b in sorted(ok, key=lambda x: -x[0])[:20]:
        print(f"{var:6s} LC1 {nf_lc}×K{K} WL {nf_wl} Kr {Kr}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} | макс.номинал {a['maxexp']:.1f}/{b['maxexp']:.1f}×")
