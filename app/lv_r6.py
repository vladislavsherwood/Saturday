"""LV круг 6: пара «лонг монеты в каскаде (LC1/WL) / шорт BTC на β·номинал». β — по 5-мин доходностям за 3 дня до сигнала.
Путь пары: V = 1 + (монета/вход − 1) − β·(BTC/вход − 1); минимум свечи пары = минимум монеты − β·(максимум BTC − 1) (консервативно).
Издержки шорта BTC: тейкер + 1 б.п. на вход и выход, фандинг BTC (шорт получает при ставке > 0). Только кросс-маржа (иначе хедж не засчитывается).
Запуск: python3 lv_r6.py"""
import itertools

import numpy as np

import lv_lib as V
import lv_r1 as R1
import st5_lib as S


def beta_series(d, b, w=864):
    j = np.searchsorted(b["t"], d["t"]); j = np.minimum(j, len(b["t"]) - 1); ok = b["t"][j] == d["t"]
    rb = np.where(ok, S.lr(b)[j], 0.0); rc = S.lr(d)
    m = V.S.roll_mean(rb * rc, w) - V.S.roll_mean(rb, w) * V.S.roll_mean(rc, w); v = V.S.roll_mean(rb * rb, w) - V.S.roll_mean(rb, w) ** 2
    return np.clip(np.nan_to_num(m / np.where(v > 0, v, np.nan), nan=1.0), 0.0, 3.0)


def pair(R, conservative=True):
    b = S.load("BTCUSDT"); Fb = V.fund_cum(b); out = {k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in R.items()}
    O, H, Lo, C = R["O"].copy(), R["H"].copy(), R["Lo"].copy(), R["C"].copy(); beta = np.zeros(len(R["r"])); BS = {}
    for i in range(len(R["r"])):
        s = R["sym"][i]
        if s == "BTCUSDT": continue
        if s not in BS: BS[s] = beta_series(S.load(s), b)
        d = S.load(s); bt = BS[s][R["i_sig"][i]]; beta[i] = bt
        j0 = int(np.searchsorted(b["t"], R["t_in"][i])); n = R["ln"][i]; a = R["off"][i]
        if j0 + n > len(b["t"]) or b["t"][j0] != R["t_in"][i]: beta[i] = 0; continue
        # лимитный вход (WL) исполняется внутри свечи провала — шорт BTC ставим после исполнения, консервативно по минимуму BTC этой свечи
        p0 = b["l"][j0] if R["leg"][i] == 1 else b["o"][j0]
        bo, bh, bl, bc = b["o"][j0:j0 + n] / p0, b["h"][j0:j0 + n] / p0, b["l"][j0:j0 + n] / p0, b["c"][j0:j0 + n] / p0
        if R["leg"][i] == 1: bh = bh.copy(); bh[0] = 1.0; bo = bo.copy(); bo[0] = 1.0   # в свече входа хедж открыт по p0
        O[a:a + n] = O[a:a + n] - bt * (bo - 1)
        Lo[a:a + n] = Lo[a:a + n] - bt * ((bh if conservative else bc) - 1)
        H[a:a + n] = H[a:a + n] - bt * ((bl if conservative else bc) - 1)
        C[a:a + n] = C[a:a + n] - bt * (bc - 1)
        k = j0 + n - 1; bex = b["c"][k] / p0
        out["r"][i] = R["r"][i] - bt * (bex - 1) - bt * 2 * (S.TAKER + 0.0001)
        out["fund"][i] = R["fund"][i] - bt * (Fb[k + 1] - Fb[j0])
    out.update(O=O, H=H, Lo=Lo, C=C); out["beta"] = beta
    return out


if __name__ == "__main__":
    data = {}
    for pn in ("DEV2", "OLD"):
        lc, wl = R1.legs(V.PERIODS[pn]); R = V.cat(lc, wl); P = pair(R); Pm = pair(R, False)
        for nm, X in (("голый", R), ("пара", P)):
            m = V.mae(X); r = X["r"] - X["fund"]
            yr = X["t_in"] // 31557600000 + 1970
            print("     по годам/ногам:", " ".join(f"{y % 100}:{np.log1p(r[yr == y]).sum():+.1f}" for y in sorted(set(yr))), "| LC1", f"{r[X['leg'] == 0].mean() * 1e4:+.0f}", "WL", f"{r[X['leg'] == 1].mean() * 1e4:+.0f}")
            print(f"[{pn}] {nm}: n {len(r)} ср {r.mean() * 1e4:+.0f} б.п. + {np.mean(r > 0):.0%} MAE 1% {np.percentile(m, 1) * 100:.1f}% худш {m.min() * 100:.0f}%"
                  + (f" β медиана {np.median(P['beta'][P['beta'] > 0]):.2f}" if nm == "пара" else ""))
        data[pn] = (R, P, Pm, V.PERIODS[pn])
    ok = []
    for K, nf in itertools.product((2, 3, 5), (0.3, 0.5, 0.75, 1.0, 1.5, 2.0)):
        line = f"K {K} номинал {nf}:"
        for nm, idx in (("голый", 0), ("пара", 1), ("пара (хедж по закрытию)", 2)):
            o = {pn: V.port(v[idx], v[3], nf=nf, L=None, cap=50, K=K, cross=1) for pn, v in data.items()}
            a, b = o["DEV2"], o["OLD"]; g = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in o.values())
            cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
            line += f" | {nm} {cg(a)}/{cg(b)} −{a['mdd']:.0%}/−{b['mdd']:.0%}{'*' if g else ' '}"
            if g: ok.append((min(a["cagr"], b["cagr"]), nm, K, nf, a, b))
        print(line)
    print("\nлучшие допустимые:")
    for sc, nm, K, nf, a, b in sorted(ok, key=lambda x: -x[0])[:12]:
        print(f"{nm} K {K} номинал {nf}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} | OLD {b['cagr']:+.0%} −{b['mdd']:.0%}")
