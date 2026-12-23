"""c34: маржа ×1,45 с потолком на монету и частями Б, В (research/c34_journal.md). Стенд — c25_margin.py / c11_margin.py без изменений (combo8 + F75p, «F s0.75», 5 портфелей спот-маржи + 4 перпа, сдвиги −1/0/+1, стресс −20/−30%),
счёт — c34_msim.sim_cap. Запуск (venv c24): c34_margin.py closes | check | run [варианты через ;] | shock | fee. Вывод — scratchpad/c34/."""
import builtins, json, os, sys, time
import numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__)); SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; S_ = SP + "c24/dcache/"; os.environ["DCA_CACHE"] = S_.rstrip("/"); _o = builtins.open; OUT = SP + "c34/"
os.environ["C10B_RULES"] = SP + "c25/mr_base.json"
def op(p, *a, **k):
    if isinstance(p, str):
        q = os.path.abspath(p)
        if q.startswith(HERE + "/cache/") and os.path.exists(S_ + os.path.basename(q)): p = S_ + os.path.basename(q)
        if q in (HERE + "/found/market_extra.json", HERE + "/found/liq_extra.json"): p = S_ + os.path.basename(q)
    return _o(p, *a, **k)
builtins.open = op; sys.path.insert(0, HERE); MODE = sys.argv[1]; ARG = sys.argv[2:]; sys.argv = [HERE + "/c11_margin.py"]
src = _o(HERE + "/c11_margin.py").read(); g = {"__file__": HERE + "/c11_margin.py", "__name__": "c11m"}; exec(compile(src[:src.index('if __name__ == "__main__":')], "c11_margin", "exec"), g)
C3M, I6, WK, SETS, RULES, VARS = (g[k] for k in ("C3M", "I6", "WK", "SETS", "RULES", "VARS")); PX = g["NS"]["PX"]; A4D = g["NS"]["A4D"]
from c34_msim import sim_cap  # noqa: E402
import c11_msim  # noqa: E402
IDX, STARTS = A4D.IDX, A4D.STARTS; D0 = pd.Timestamp("1970-01-01"); W75 = VARS["F s0.75"]; FEE = 0.001
CAPM_ = {"base": (0.0, 7, 0)}; ST = {"L": 0.0, "ev": 7, "m": 0, "fee": FEE, "rec": None, "n": None}
OF = json.load(_o(SP + "c25/feat.json")); MK_ = json.load(_o(SP + "c25/mkt.json"))
ser = lambda v, t0: pd.Series(np.array(v, float), index=D0 + pd.to_timedelta(np.arange(len(v)) + t0, unit="D"))
mo = ser(MK_["f"]["p_a_oc7"], MK_["t0"]).reindex(IDX).values
def oiv(sym):
    s = sym.replace("-USD", ""); f = OF["f"]["p_oivol"]; n = s if s in f else s.rstrip("0123456789"); return ser(f[n], OF["t0"]).reindex(IDX).values if n in f else np.full(len(IDX), np.nan)
DIR = json.load(_o(OUT + "dir.json")) if os.path.exists(OUT + "dir.json") else {}
def dirm(sym):
    x = DIR[sym]; return pd.Series(x["v"], index=D0 + pd.to_timedelta(x["t"], unit="D")).reindex(IDX).fillna(1.0).values
hasc = lambda r, i, v: any(q["ind"] == i and q["op"] == "<" and abs(q["v"] - v) < 1e-9 for q in r["conds"])
_orig = PX._orig
def plan(self, S):   # Б и В поверх матрицы действий (до отложенной паники), порядок: доля базы × Б × В1, не больше 100%
    A, G, RI = _orig(self, S); f = PX.POL.get("c34", "")
    if not f: return A, G, RI
    A, G = A.copy(), G.copy(); R = S["rules"]; fr = np.array([r["act"] < 0 and hasc(r, "usdtd", 7.6) and (hasc(r, "fng", 40) or hasc(r, "fng", 52)) for r in R] + [False]); f4 = np.array([r["act"] < 0 and hasc(r, "usdtd", 7.6) and hasc(r, "fng", 40) for r in R] + [False]); o28 = np.array([hasc(r, "oidd30", -28) and r["act"] > 1 for r in R] + [False])
    for k, (sym, _) in enumerate(self.B.coins):
        ri = RI[:, k]; ok = ri >= 0; a = A[:, k]
        if "Б" in f: m = ok & fr[ri]; a[m] = np.maximum(-1.0, np.round(a[m] * dirm(sym)[m], 6))
        if "1" in f: m = ok & f4[ri] & (oiv(sym) < 0.2); a[m] = np.maximum(-1.0, a[m] * 2)
        if "2" in f: m = ok & o28[ri] & (mo < 0.2); a[m] = 1.0; G[m, k] = 0
    return A, G, RI
PX._orig = plan
CNT = []
def sim(P, A, G, W, Lm, s, sv, k, rate, MK, WA, w, sl=slice(None)):
    WPH = w.get("WPH", np.zeros(1, np.int64)); WFM = w.get("WFM", w["WF"].reshape(1, -1) if w["WF"].shape[0] else np.zeros((1, 0)))
    rec = ST["rec"] if ST["rec"] is not None else np.zeros((0, 5))
    q = sim_cap(P.B.C[sl], P.B.LO[sl], P.B.HI[sl], A[sl], G[sl], W[sl], np.ones(P.B.C[sl].shape), int(s), Lm, sv, 0.15 / 365, rate, k["WT"], k["SPL"], k["FEES"] * ST["fee"] / FEE, k["FEEP"] * ST["fee"] / FEE, k["PERP"], k["FUND"], k["MINO"], k["MINB"], k["hl"], k["MM"], k["MMSH"], k["LD"], k["XC"], 0.0, MK,
                w["WK"], w["WF"], w["WEV"], WK.DAYN[sl], WA, WK.WSTM, w["WFEE"], w["WEXIT"], w["WMIN"], w["WGD"], w.get("SK", WK.E0), w.get("SF", WK.E0), WPH, WFM, ST["L"], ST["ev"], ST["m"], ST["fee"], rec)
    if sv == 1.0: CNT.append(q[8:])
    return q
base_sim = WK.sim; SCH, LEV = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
def setv(nm):  # 'А+Б+В1+В2' → состояние; суффиксы: |заём — перенос вместе с займом
    p = nm.split("|")[0].split("+"); PX.POL["c34"] = ("Б" if "Б" in p else "") + ("1" if "В1" in p else "") + ("2" if "В2" in p else ""); ST.update(L=0.2 if "А" in p else 0.0, ev=7, m=1 if "|заём" in nm else 0)
def ports(): return {pn: I6.LP(SETS[pn]) for pn in SETS}
def perp(): P = I6.LP([("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]); WK.fill(P); return P
def allruns(nm, PS, PP):
    setv(nm); row = {}
    for pn, P in PS.items(): CNT.clear(); row[pn] = WK.runs(P, SCH, LEV, W75); row[pn]["cnt"] = np.median(np.array(CNT, float), axis=0).tolist()
    row["перпы"] = WK.runs(PP, SCH, LEV, W75, perps=True); return row
SP5 = list(SETS)
def summ(r, b=None):
    lv = min(r[p][l]["lvl"] for p in SP5 for l in (-1, 0, 1)); l3 = min(r[p][l]["lvl30"] for p in SP5 for l in (-1, 0, 1)); liq = sum(r[p][l][k] for p in SP5 + ["перпы"] for l in (-1, 0, 1) for k in ("liq", "l20", "l30")); o = {"lvl": lv, "lvl30": l3, "liq": liq}
    if b: o["d"] = {p: [float(np.log((1 + r[p][l]["med"] / 100) / (1 + b[p][l]["med"] / 100))) for l in (-1, 0, 1)] for p in SP5 + ["перпы"]}; o["win"] = sum(min(o["d"][p]) >= 0 for p in SP5)
    return o
class Lg:
    def __init__(s, n): s.f = _o(OUT + n + ".txt", "w")
    def __call__(s, *a): t = " ".join(map(str, a)); print(t, flush=True); s.f.write(t + "\n"); s.f.flush()
def line(nm, r, b): o = summ(r, b); return f"{nm:18s} ликв {o['liq']} | запас {o['lvl']:.3f} (−30%: {o['lvl30']:.3f}) | портфелей с Δ ≥ 0 (худший сдвиг) {o.get('win', '-')}/5 | " + " | ".join(f"{p} " + "/".join(f"{x:+.3f}" for x in o["d"][p]) for p in SP5 + ["перпы"])
if MODE == "closes":
    J = {}
    for P in list(ports().values()) + [perp()]:
        for k, (sym, _) in enumerate(P.B.coins): c = P.B.I[k][0].dropna(); J[sym] = {"t": [int((d - D0).days) for d in c.index], "c": [float(x) for x in c.values]}
    json.dump(J, _o(OUT + "closes.json", "w")); print("монет", len(J))
if MODE == "check":
    lg = Lg("m_check"); PS, PP = ports(), perp(); mx = 0.0; WA = {}
    for pn, P in list(PS.items()) + [("перпы", PP)]:   # старт за стартом: c34_msim с выключенным потолком = c11_msim
        setv("база"); A = {}
        for impl in (base_sim, sim): WK.sim = impl; A[impl] = WK.runs(P, SCH, LEV, W75, perps=pn == "перпы")
        for l in (-1, 0, 1): mx = max(mx, max(abs(A[base_sim][l][k] - A[sim][l][k]) for k in A[sim][l]))
    lg("c34_msim без потолка против c11_msim: наибольшее расхождение по всем полям", mx); WK.sim = sim
    for nm, f in (("база", "base"), ("В1+В2", "p14"), ("В1", "fear"), ("В2", "oi")):
        r = allruns(nm, PS, PP); z = json.load(_o(SP + f"c25/m_{f}.json"))["F s0.75"]; lg(f"{nm} против c25/m_{f}.json: наибольшее расхождение", max(abs(r[p][l][k] - z["perps" if p == "перпы" else p][str(l)][k]) for p in r for l in (-1, 0, 1) for k in ("med", "worst", "lvl", "liq", "l20", "l30", "lvl30", "wsp")))
if MODE == "run":
    WK.sim = sim; PS, PP = ports(), perp(); nms = ARG[0].split(";") if ARG else ["А+Б+В1+В2", "А+Б+В1", "А+Б", "А", "Б", "В1", "В2", "Б+В1", "А+Б+В1+В2|заём", "А+Б+В1|заём", "А+Б|заём", "А|заём"]; lg = Lg("m_run" + (ARG[1] if len(ARG) > 1 else "")); ST["fee"] = float(ARG[2]) if len(ARG) > 2 else FEE
    t = time.time(); R = {"база": allruns("база", PS, PP)}; b = R["база"]; o = summ(b); lg(f"база: ликв {o['liq']} | запас {o['lvl']:.3f} (−30%: {o['lvl30']:.3f}) | медианы % (−1/0/+1): " + " | ".join(f"{p} " + "/".join(f"{b[p][l]['med']:.0f}" for l in (-1, 0, 1)) for p in SP5 + ["перпы"]))
    for nm in nms: R[nm] = allruns(nm, PS, PP); lg(line(nm, R[nm], b), f"| худший старт {min(R[nm][p][l]['worst'] for p in SP5 for l in (-1, 0, 1)):+.1f}% (база {min(b[p][l]['worst'] for p in SP5 for l in (-1, 0, 1)):+.1f}%)", "| потолок: заявок продажи/покупки за жизнь (медиана старта) " + " ".join(f"{R[nm][p]['cnt'][0]:.0f}/{R[nm][p]['cnt'][1]:.0f}" for p in SP5), f"[{time.time() - t:.0f} с]")
    json.dump(R, _o(OUT + "m_run" + (ARG[1] if len(ARG) > 1 else "") + ".json", "w"), ensure_ascii=False)
if MODE == "shock":   # одна (главная) монета −90% за день: потеря капитала и ликвидация, по дням с ≥ 5 монетами
    WK.sim = sim; lg = Lg("m_shock")
    for nm in ["база", "А+Б+В1+В2", "А+Б+В1", "А+Б", "А", "А|заём"]:
        for pn, P in ports().items():
            setv(nm); A, G = P.mats(SCH); k = I6.cfg(P, WT=(0.5, 0.5), SPL=C3M.SPLIT); L_ = P.B.levmat(LEV); los, lq, tp = [], [], []
            for s in STARTS[::6]:
                ST["rec"] = np.full((len(IDX), 5), np.nan); sim(P, A, G, P.W * 0.2, L_, s, 1.0, k, 0.11 / 365, np.ones(len(P.B.coins)), WK.wage(P), W75); r = ST["rec"]; ST["rec"] = None
                live = np.isfinite(P.B.C).sum(axis=1); m = (np.arange(len(IDX)) >= s + 180) & (live >= 5) & np.isfinite(r[:, 0]); r = r[m]; hit = 0.9 * r[:, 0] * r[:, 1]; eq = r[:, 1] + r[:, 2] - r[:, 3]; los += list(hit / eq); lq += list((r[:, 3] > 0) & ((r[:, 1] + r[:, 2] - hit) <= 1.1 * r[:, 3])); tp += list(r[:, 0])
            lg(f"{nm:12s} {pn:7s} доля главной монеты в монетах: середина {np.median(tp):.0%}, макс {max(tp):.0%} | потеря капитала при −90%: середина {np.median(los):.0%}, худшие 5% дней {np.quantile(los, .95):.0%}, макс {max(los):.0%} | дней, когда это ликвидация: {np.mean(lq):.1%}")
if MODE == "perp":   # откуда у перпов такая прибавка: плечо 1 и по монетам; без потолка / с потолком
    WK.sim = sim; lg = Lg("m_perp"); PP = perp()
    for nm in ("база", "А", "А+Б+В1"):
        for ln, LV_ in (("×1,45", LEV), ("без плеча", [1.0] * 8)):
            setv(nm); o = WK.runs(PP, SCH, LV_, W75, perps=True); lg(f"{nm} {ln}: медиана " + "/".join(f"{o[l]['med']:.0f}%" for l in (-1, 0, 1)), "худший " + "/".join(f"{o[l]['worst']:.0f}%" for l in (-1, 0, 1)), "запас " + "/".join(f"{o[l]['lvl']:.2f}" for l in (-1, 0, 1)))
