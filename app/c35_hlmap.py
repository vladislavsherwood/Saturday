"""c35: Hyperliquid на дату — LIST[день, монета] (в этот день там были сделки), доходы HL, фандинг HL (c35_hl.py funding). python3 c35_hlmap.py need — список блоков фандинга по позициям"""
import json
import sys

import numpy as np

import c35_lib as E

D = json.load(open(E.SP + "hl_day.json")); ALIAS = {"RENDERUSDT": "RENDER", "RNDRUSDT": "RNDR", "RONINUSDT": "RON", "1000SHIBUSDT": "kSHIB", "NEIROUSDT": "kNEIRO", "NEIROETHUSDT": "NEIROETH", "RAYSOLUSDT": "RAY", "JELLYJELLYUSDT": "JELLY", "HPOSUSDT": "HPOS", "LUNA2USDT": "LUNA2", "DODOXUSDT": "DODO", "1000RATSUSDT": "RATS", "BROCCOLI714USDT": "BROCCOLI"}


def hl(s): b = s[:-4]; return ALIAS.get(s) or ("k" + b[4:] if b.startswith("1000") and "k" + b[4:] in D else b)


NM = [hl(s) for s in E.SY]; LIST = np.zeros((E.ND, E.K), bool); HC = np.full((E.ND, E.K), np.nan); HV = np.zeros((E.ND, E.K)); BADMAP = []
for k, n in enumerate(NM):
    if n in D:
        for t, c, v, _ in D[n]["k"]:
            i = int(t // 86400000) - E.E0
            if 0 <= i < E.ND: LIST[i, k] = True; HC[i, k] = c; HV[i, k] = v
        x, y = np.diff(np.log(HC[:, k])), np.diff(np.log(E.C[:, k])); g = np.isfinite(x) & np.isfinite(y)
        q = np.corrcoef(x[g], y[g])[0, 1] if g.sum() > 20 else np.nan
        if not q > .6: BADMAP.append((E.SY[k], n, int(g.sum()), round(float(q), 2))); LIST[:, k] = False; HV[:, k] = 0
OKV = np.vstack([HV[max(0, i - 29):i + 1].mean(0) for i in range(E.ND)])


def fund():
    """FE и FR на ставках HL (почасовые, прибавлены к дню; цена выплаты — закрытие прошлых суток × середина дня)"""
    F = np.zeros((E.ND, E.K)); have = np.zeros((E.ND, E.K), bool); ix = {}
    for k, n in enumerate(NM): ix.setdefault(n, []).append(k)
    for key, v in json.load(open(E.SP + "hl_fund.json")).items():
        for t, r in v:
            i = int((t - 60000) // 86400000) - E.E0
            if 0 <= i < E.ND:
                for k in ix.get(key.split()[0], []): F[i, k] += r; have[i, k] = True
    return F * (1 + E.R / 2), F, have


if __name__ == "__main__":
    print("не сошлись по цене:", BADMAP); 
    for d in ("2023-07-01", "2024-01-01", "2024-07-01", "2025-01-01", "2025-07-01", "2026-01-01", "2026-07-01", "2026-12-20"): i = E.di(d); a = E.uni(i); print(d, "из 30 монет отбора есть на HL", int(LIST[i, a].sum()), "| всего пригодных", len(E.uni(i, 999, listed=LIST)), "| оборот HL 30-й монеты, млн", round(np.sort(OKV[i, E.uni(i, 30, listed=LIST)])[0] / 1e6, 2))
    if len(sys.argv) > 1:
        N = set()
        for kw in ({},):
            TG, has = E.targets(listed=LIST, **kw); U = np.zeros((E.ND, E.K), bool)
            for i in np.where((TG != 0).any(1))[0]: U[i:i + 11] |= TG[i] != 0
            for i, k in np.argwhere(U & LIST):
                if i >= E.di("2023-05-01"): N.add((NM[k], (i + E.E0) // 20 * 20 * 86400000))
            print(len(N))
        open(E.SP + "hl_need.txt", "w").write("\n".join(f"{c} {t}" for c, t in sorted(N, key=lambda x: (-x[1], x[0]))))
