"""c14: маржа-стресс для плеча на сигналах поверх схемы пользователя (combo3_margin.scheme6, ×1,45: паника и разворот ×1,45, дно ×2) и combo8 с F75p (три лесенки, c11_margin "F s0.75").
Плечо на сигнале задаётся матрицей LEVM (день решения × монета): все группы получают LEV = 2, а LEVM = k − 1 по правилу дня (k схемы, если семья не меняется).
Проверка: база через LEVM = база c11_margin (LEVM = 1) до цифры. Плечо лесенок — WLV[фаза] (c14_msim.sim6w). Падение капитала от пика — по минимумам дня.
Семьи (по первому условию правила): fng, dly, oi, panC (паника + OI < −8), panU (паника без OI), rev (btcr30 > 20), b60, У (есть условие c8_nbuy), dd50/dd70 (покупка при btcath > 50/70).
Запуск: python3 app/c14_margin.py "имя1;имя2" [ставка] > scratchpad/c14/m_*.txt"""
import os, sys, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'c7_margin.py')).read(); head = src[:src.index('ld = lambda f')]
NS = {'__file__': os.path.join(HERE, 'c7_margin.py'), '__name__': 'c7m'}; exec(compile(head, 'c7_margin_head', 'exec'), NS)
import combo3_margin as C3M, imp6_common as I6  # noqa: E402
import wk_r4 as WK  # noqa: E402  (включает отложенную панику pxm: k 0, m 2)
from c14_msim import sim6w  # noqa: E402
from combo_margin import SETS  # noqa: E402
SC = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/"
RULES = json.load(open(os.environ.get("C10B_RULES", SC + "margin_rules.json")))["combo8"]
LV = [(0.25, 0.15), (0.40, 0.25), (0.60, 0.35)]
RATE = float(sys.argv[2]) if len(sys.argv) > 2 else 0.11


def multi(rows, lv=LV, wlv=None):
    w = WK.wick(lv=lv); w["WPH"] = np.array([p for p, _ in rows], np.int64); w["WFM"] = np.array([[f * m for _, f in lv] for _, m in rows], float)
    w["WLV"] = np.array(wlv if wlv is not None else [1.0] * len(rows), float); return w


F75 = multi([(0, 1.0), (1, 0.75), (2, 0.75)])


def fam(r):
    i0 = r["conds"][0]["ind"]; inds = [c["ind"] for c in r["conds"]]
    if r["act"] <= 1:
        return "-"
    if i0 == "fng": return "fng"
    if i0 == "dly20_100f": return "dly"
    if i0 == "oidd30": return "oi"
    if i0 == "usdt": return "panC" if "oidd30" in inds else "panU"
    if i0 == "btcr30": return "rev"
    if i0 == "ago_qt": return "b60"
    return "?"


def levm(P, S, L, spec, lag):
    """LEVM (n × K) = k − 1 на день решения: k схемы по группе дня (как в базе, вкл. дни выдачи долга отложенной паники) + прибавки spec по семье правила дня:
    {семья: прибавка к k | ('=', k)}, 'pan' — обе паники, 'У' — правила с условием c8_nbuy, 'dd50'/'dd70' — покупки при btcath > X."""
    A, G, RI = P.plan3(S)
    R = S["rules"]; nr = len(R)
    Lv = np.array([L[g] if g < len(L) else 1.0 for g in range(8)])
    M = Lv[G] - 1.0
    F = np.array([fam(r) for r in R] + ["-"]); U = np.array([any(c["ind"] == "c8_nbuy" for c in r["conds"]) for r in R] + [False])
    RIx = np.where(RI < 0, nr, RI); FD = F[RIx]; buy = A > 1
    for key, v in spec.items():
        if key in ("dd50", "dd70"):
            ba = P.B.series("btcath"); m = buy & np.isfinite(ba) & (ba > (50 if key == "dd50" else 70))
        elif key == "У":
            m = buy & U[RIx]
        elif key == "pan":
            m = buy & ((FD == "panC") | (FD == "panU"))
        else:
            m = buy & (FD == key)
        M = np.where(m, (v[1] - 1.0) if isinstance(v, tuple) else M + v, M)
    M = np.maximum(M, 0.0)
    if lag: M = I6.sh(M, lag, 0.0)
    return M


def sim(P, A, G, W, Lm, s, sv, k, rate, MK, WA, w, LM, sl=slice(None)):
    return sim6w(P.B.C[sl], P.B.LO[sl], P.B.HI[sl], A[sl], G[sl], W[sl], LM[sl], int(s), Lm, sv, 0.15 / 365, rate,
                 k["WT"], k["SPL"], k["FEES"], k["FEEP"], k["PERP"], k["FUND"], k["MINO"], k["MINB"], k["hl"], k["MM"], k["MMSH"], k["LD"], k["XC"], 0.0, MK,
                 w["WK"], w["WF"], w["WEV"], WK.DAYN[sl], WA, WK.WSTM, w["WFEE"], w["WEXIT"], w["WMIN"], w["WGD"], w.get("SK", WK.E0), w.get("SF", WK.E0), w["WPH"], w["WFM"], w["WLV"])


def runs(P, S, L, w, spec=None, perps=False, lags=(-1, 0, 1), rate=RATE):
    """spec None — база c11 (LEVM = 1, L схемы); иначе L = 2 по всем группам и LEVM по spec."""
    WA = WK.wage(P); out = {}
    if perps:
        ok = np.where(np.isfinite(P.B.C).any(axis=1))[0]; last = int(ok[-1]); sl = slice(0, last + 1)
        st = [int(s) for s in WK.STARTS if s < last - 90]
        k = I6.cfg(P, WT=(0.5, 0.5), SPL=C3M.SPLIT, hlx=True, hl=2, perp_all=True, fund=0.10 / 365, mino=1.0, minb=1.0)
        MK = np.array([2.0, 1.0, 1.0, 2.0]); r_ = rate / 365
    else:
        sl = slice(None); st = [int(s) for s in WK.STARTS]
        k = I6.cfg(P, WT=(0.5, 0.5), SPL=C3M.SPLIT); MK = np.ones(len(P.B.coins)); r_ = rate / 365
    for lag in lags:
        A, G = P.mats(S, all_lag=lag)
        if spec is None:
            Lm = P.B.levmat(L); LM = np.ones(P.B.C.shape)
        else:
            Lm = P.B.levmat([2.0] * 8); LM = levm(P, S, L, spec, lag)
        W = np.zeros(P.B.C.shape)
        if not perps:
            W = P.W * 0.2
            if lag: W = I6.sh(W, lag, 0.0)
        R = [sim(P, A, G, W, Lm, s, 1.0, k, r_, MK, WA, w, LM, sl) for s in st]
        x = np.array([q[1] for q in R]) * 100
        o = {"med": float(np.median(x)), "worst": float(x.min()), "liq": int(sum(q[0] > 0 for q in R)), "lvl": float(min(q[2] for q in R)),
             "paid": float(np.median([q[4] for q in R]) * 100), "mdd": float(max(q[8] for q in R)) * 100, "mddm": float(np.median([q[8] for q in R])) * 100}
        R20 = [sim(P, A, G, W, Lm, s, 0.8, k, r_, MK, WA, w, LM, sl) for s in st]; R30 = [sim(P, A, G, W, Lm, s, 0.7, k, r_, MK, WA, w, LM, sl) for s in st]
        o["l20"] = int(sum(q[0] > 0 for q in R20)); o["l30"] = int(sum(q[0] > 0 for q in R30)); o["lvl30"] = float(min(q[2] for q in R30)); o["mdd30"] = float(max(q[8] for q in R30)) * 100
        out[lag] = o
    return out


S, L = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
VARS = {"база (c11, LEVM 1)": (None, F75), "база через LEVM (проверка)": ({}, F75), "без базового плеча (scheme6 lp=lr=1, дно 1)": ({"fng": ("=", 1.0), "oi": ("=", 1.0), "panC": ("=", 1.0), "panU": ("=", 1.0), "rev": ("=", 1.0)}, F75)}
for f in ("fng", "dly", "oi", "panC", "panU", "pan", "rev", "b60", "У", "dd50", "dd70"):
    for a in (0.25, 0.5, 1.0):
        VARS[f"{f} +{a}"] = ({f: a}, F75)
for a in (0.25, 0.5, 1.0):
    VARS[f"wk +{a}"] = ({}, multi([(0, 1.0), (1, 0.75), (2, 0.75)], wlv=[1 + a, 1, 1]))
    VARS[f"wkx +{a}"] = ({}, multi([(0, 1.0), (1, 0.75), (2, 0.75)], wlv=[1, 1 + a, 1 + a]))
    VARS[f"wk+wkx +{a}"] = ({}, multi([(0, 1.0), (1, 0.75), (2, 0.75)], wlv=[1 + a, 1 + a, 1 + a]))


def parse(nm):
    """имя из VARS или сочетание через «&» (spec складываются, WLV перемножаются как прибавки)."""
    if nm in VARS: return VARS[nm]
    spec, wlv = {}, np.ones(3)
    for part in nm.split("&"):
        part = part.strip()
        if part in VARS: sp, w = VARS[part]
        elif part == "w0": sp, w = VARS["без базового плеча (scheme6 lp=lr=1, дно 1)"]  # мир 0: снять плечо схемы
        elif " =" in part: f_, k_ = part.split(" ="); sp, w = {f_: ("=", float(k_))}, F75  # «семья =k» — плечо k вместо схемы
        else:  # «семья +a» с любым a; wk / wkx / wk+wkx — плечо лесенок
            f_, a_ = part.split(" +"); a_ = float(a_)
            if f_ in ("wk", "wkx", "wk+wkx"): sp, w = {}, multi([(0, 1.0), (1, 0.75), (2, 0.75)], wlv=[1 + a_ if f_ != "wkx" else 1, 1 + a_ if f_ != "wk" else 1, 1 + a_ if f_ != "wk" else 1])
            else: sp, w = {f_: a_}, F75
        for k_, v in (sp or {}).items(): spec[k_] = spec.get(k_, 0.0) + v if not isinstance(v, tuple) else v
        wlv = wlv + (w["WLV"] - 1.0)
    return spec, multi([(0, 1.0), (1, 0.75), (2, 0.75)], wlv=list(wlv))


if __name__ == "__main__":
    want = sys.argv[1].split(";") if len(sys.argv) > 1 else list(VARS)
    PS = {pn: I6.LP(SETS[pn]) for pn in SETS}
    PP = I6.LP([("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]); WK.fill(PP)
    t0 = time.time(); RES = {}
    print(f"ставка {RATE * 100:.0f}%", flush=True)
    for nm in want:
        spec, w = parse(nm); row = {}
        bad, lv, lv30, md, md30, ms = [], 99.0, 99.0, 0.0, 0.0, []
        for pn, P in PS.items():
            o = runs(P, S, L, w, spec); row[pn] = o
            for lag, q in o.items():
                lv = min(lv, q["lvl"]); lv30 = min(lv30, q["lvl30"]); md = max(md, q["mdd"]); md30 = max(md30, q["mdd30"])
                if q["liq"] or q["l20"] or q["l30"]: bad.append(f"{pn} сдвиг {lag}: {q['liq']}/{q['l20']}/{q['l30']}")
            ms.append(f"{pn} {o[-1]['med']:+.0f}/{o[0]['med']:+.0f}/{o[1]['med']:+.0f} (худш. {min(q['worst'] for q in o.values()):+.0f})")
        o = runs(PP, S, L, w, spec, perps=True); row["perps"] = o
        for lag, q in o.items():
            if q["liq"] or q["l20"] or q["l30"]: bad.append(f"перпы сдвиг {lag}: {q['liq']}/{q['l20']}/{q['l30']}")
        print(f"[{nm}] {'0 ликв.' if not bad else 'ЛИКВ ' + '; '.join(bad[:6])} | запас {lv:.2f} (−30%: {lv30:.2f}) | падение капитала макс. {md:.0f}% (−30%: {md30:.0f}%) | " + " | ".join(ms) +
              " | перпы " + "/".join(f"{q['med']:+.0f}" for q in o.values()) + f" запас {min(q['lvl'] for q in o.values()):.2f} (−30%: {min(q['lvl30'] for q in o.values()):.2f}) [{time.time() - t0:.0f} с]", flush=True)
        RES[nm] = {"row": row, "bad": bad, "lvl": lv, "lvl30": lv30, "mdd": md, "mdd30": md30}
    json.dump(RES, open(os.environ.get("C14_OUT", "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c14/m.json"), "w"), ensure_ascii=False, default=float)
