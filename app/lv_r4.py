"""LV круг 4: плечо и номинал по монетам ∝ 1/σ (σ 5-мин свечи за 3 дня на момент сигнала). (а) MAE в σ против MAE в %, (б) портфель с выравниванием риска.
Запуск: python3 lv_r4.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1
import st5_lib as S

_SG = {}


def sig_at(R):
    """σ 5-мин свечи за 3 дня на свече сигнала каждой сделки"""
    out = np.zeros(len(R["r"]))
    for s in set(R["sym"]):
        if s not in _SG:
            d = S.load(s); _SG[s] = S.roll_std(S.lr(d), 864)
        k = R["sym"] == s; out[k] = _SG[s][R["i_sig"][k]]
    return out


def disp(nm, R):
    m = V.mae(R); sg = sig_at(R); z = m / sg
    a = []; b = []
    for s in sorted(set(R["sym"])):
        k = R["sym"] == s
        if k.sum() < 15: continue
        a.append(np.percentile(m[k], 1)); b.append(np.percentile(z[k], 1))
    a = np.array(a); b = np.array(b)
    print(f"{nm}: 1-й перцентиль MAE по монетам — в %: медиана {np.median(a) * 100:.1f}%, разброс (CV) {np.std(a) / abs(np.mean(a)):.2f} | в σ: медиана {np.median(b):.0f}σ, CV {np.std(b) / abs(np.mean(b)):.2f}"
          f" | общий 1%: {np.percentile(m, 1) * 100:.1f}% / {np.percentile(z, 1):.0f}σ, худший {m.min() * 100:.0f}% / {z.min():.0f}σ")
    return sg


if __name__ == "__main__":
    data = {}
    for pn in ("DEV2", "OLD"):
        lc, wl = R1.legs(V.PERIODS[pn]); disp(f"LC1 [{pn}]", lc); disp(f"WL [{pn}]", wl)
        R = V.cat(lc, wl); sg = sig_at(R); data[pn] = (R, V.PERIODS[pn], sg)
    ref = np.median(np.r_[data["DEV2"][2], data["OLD"][2]])
    print(f"\nσ опорная (медиана) {ref * 100:.3f}% на 5 мин")
    ok = []
    for cross, K, nf, cl in itertools.product((1,), (2, 3, 5), (0.2, 0.3, 0.5, 0.75, 1.0), (1.0, 2.0, 3.0)):
        res = {}
        for pn, (R, p, sg) in data.items():
            w = np.clip(ref / sg, 1 / cl, cl)            # номинал ∝ 1/σ, ограничен в cl раз от базового
            res[pn] = V.port(R, p, nf=nf, L=None, cap=50, K=K, cross=cross, w=w)
        a, b = res["DEV2"], res["OLD"]
        good = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in res.values())
        print(f"K {K} номинал {nf} ∝1/σ (не больше ×{cl}): DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} {'*' if good else ''}")
        if good: ok.append((min(a["cagr"], b["cagr"]), K, nf, cl, a, b))
    print("\nлучшие допустимые:")
    for sc, K, nf, cl, a, b in sorted(ok, key=lambda x: -x[0])[:10]:
        print(f"K {K} номинал {nf} ×{cl}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} номинал≤{a['maxexp']:.1f}× | OLD {b['cagr']:+.0%} −{b['mdd']:.0%} номинал≤{b['maxexp']:.1f}×")
