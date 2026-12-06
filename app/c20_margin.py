"""c20: маржа ×1,45 (схема пользователя scheme6 + combo8 с F75p, стенд c11_margin) с правкой покупок правил ниже SMA 50 нед. BTC:
доля покупки правила (ACT > 1) → 1 + (ACT − 1) × k (не больше 2), когда закрытие BTC / SMA350 − 1 < −lo (на день решения). Без правки = c11_margin «F s0.75».
Часть «взнос × 3» точки Q в матрице долей не выражается (взнос в симуляторе маржи — постоянный) — здесь не проверяется.
Запуск: python3 app/c20_margin.py > scratchpad/c20/m1.txt"""
import os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import c11_margin as M  # noqa: E402
import data  # noqa: E402
from agent4d_margin import IDX  # noqa: E402

btc = data.history("BTC-USD")[0]; btc = btc[~btc.index.duplicated()].reindex(IDX).ffill()
D50 = (btc / btc.rolling(350).mean() - 1).values


def patch(P, lo, k):
    base = type(P).plan3.__get__(P)
    def plan3(S):
        A, G, RI = base(S)
        if k == 1:
            return A, G, RI
        m = (A > 1) & (D50[:, None] < -lo)
        return np.where(m, np.minimum(2.0, 1 + (A - 1) * k), A), G, RI
    P.plan3 = plan3


def run(nm, lo, k):
    S, L = M.C3M.scheme6({"base": 1, "rules": M.RULES}, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
    PS = {pn: M.I6.LP(M.SETS[pn]) for pn in M.SETS}
    PP = M.I6.LP([("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]); M.WK.fill(PP)
    for P in list(PS.values()) + [PP]:
        patch(P, lo, k)
    w = M.VARS["F s0.75"]; bad, lv, lv30, ms = [], 99.0, 99.0, []
    nch = 0
    for pn, P in PS.items():
        A0 = type(P).plan3.__get__(P)(S)[0]; A1 = P.plan3(S)[0]; nch += int(np.sum(A0 != A1))
        o = M.WK.runs(P, S, L, w)
        for lag, q in o.items():
            lv = min(lv, q["lvl"]); lv30 = min(lv30, q["lvl30"])
            if q["liq"] or q["l20"] or q["l30"]: bad.append(f"{pn} сдвиг {lag}: {q['liq']}/{q['l20']}/{q['l30']}")
        ms.append(f"{pn} {o[-1]['med']:+.0f}/{o[0]['med']:+.0f}/{o[1]['med']:+.0f}")
    print(f"[{nm}] изменено дней×монет {nch} | спот-маржа ×1,45: {'0 ликв.' if not bad else 'ЛИКВ ' + '; '.join(bad)} | запас {lv:.2f} (при −30%: {lv30:.2f}) | " + " | ".join(ms), flush=True)
    o = M.WK.runs(PP, S, L, w, perps=True)
    print(f"[{nm}] перпы 4 монеты ×1,45: " + " | ".join(f"сдвиг {lag:+d}: медиана {q['med']:+.0f}% худший {q['worst']:+.0f}% ликв {q['liq']}/−20% {q['l20']}/−30% {q['l30']} запас {q['lvl']:.2f} (−30%: {q['lvl30']:.2f})" for lag, q in o.items()), flush=True)


if __name__ == "__main__":
    t0 = time.time()
    for nm, lo, k in [("F75p (основа)", 0.2, 1), ("Q-часть: правила ×1,5 при SMA50н < −20%", 0.2, 1.5), ("правила ×2 при SMA50н < −20%", 0.2, 2)]:
        run(nm, lo, k)
    print(f"время {time.time() - t0:.0f} с")
