"""c11: маржа ×1,45 для combo8 с несколькими лесенками ловушки (фазы окна) — копия c10b_margin.py на c11_msim.sim6w (WPH, WFM).
Правила — combo8 (169; файл C10B_RULES как в c10b). Варианты — словарь VARS ниже; первой строкой — проверка «без ловушки» = c7_margin.py.
Запуск: python3 app/c11_margin.py "имя1;имя2" > scratchpad/c11/m_*.txt"""
import os, sys, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'c7_margin.py')).read(); head = src[:src.index('ld = lambda f')]
NS = {'__file__': os.path.join(HERE, 'c7_margin.py'), '__name__': 'c7m'}; exec(compile(head, 'c7_margin_head', 'exec'), NS)
import combo3_margin as C3M, imp6_common as I6  # noqa: E402
import wk_r4 as WK  # noqa: E402
from c11_msim import sim6w as sim6p  # noqa: E402
from combo_margin import SETS  # noqa: E402
SC = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/"
RULES = json.load(open(os.environ.get("C10B_RULES", SC + "margin_rules.json")))["combo8"]


def sim(P, A, G, W, Lm, s, sv, k, rate, MK, WA, w, sl=slice(None)):  # как wk_r4.sim, но c11_msim с фазами
    WPH = w.get("WPH", np.zeros(1, np.int64)); WFM = w.get("WFM", w["WF"].reshape(1, -1) if w["WF"].shape[0] else np.zeros((1, 0)))
    return sim6p(P.B.C[sl], P.B.LO[sl], P.B.HI[sl], A[sl], G[sl], W[sl], np.ones(P.B.C[sl].shape), int(s), Lm, sv, 0.15 / 365, rate,
                 k["WT"], k["SPL"], k["FEES"], k["FEEP"], k["PERP"], k["FUND"], k["MINO"], k["MINB"], k["hl"], k["MM"], k["MMSH"], k["LD"], k["XC"], 0.0, MK,
                 w["WK"], w["WF"], w["WEV"], WK.DAYN[sl], WA, WK.WSTM, w["WFEE"], w["WEXIT"], w["WMIN"], w["WGD"], w.get("SK", WK.E0), w.get("SF", WK.E0), WPH, WFM)


WK.sim = sim  # runs() берёт sim из глобалов модуля
LV = [(0.25, 0.15), (0.40, 0.25), (0.60, 0.35)]
sc = lambda m, lv=LV: [(k, f * m) for k, f in lv]  # noqa: E731


def multi(rows, lv=LV):
    """rows — [(фаза, множитель долей), …]; уровни общие."""
    w = WK.wick(lv=lv); w["WPH"] = np.array([p for p, _ in rows], np.int64); w["WFM"] = np.array([[f * m for _, f in lv] for _, m in rows], float); return w


VARS = {
    "без ловушки": WK.NONE,
    "combo8: ловушка 15/25/35": WK.wick(lv=LV),
    "combo8 через фазы (проверка)": multi([(0, 1.0)]),
    "W15": WK.wick(lv=sc(1.5)),
}
for s in (0.25, 0.5, 0.75, 1.0, 1.5):
    VARS[f"F s{s}"] = multi([(0, 1.0), (1, s), (2, s)])
for m in (1.5, 2.0, 2.5, 3.0):
    VARS[f"D3 x{m}"] = multi([(0, m / 3), (1, m / 3), (2, m / 3)])
_w = multi([(0, 1.0), (1, 0.75), (2, 0.75)]); _w["WFM"][0, 2] *= 1.5
VARS["F s0.75 + основная −60% ×1,5"] = _w
if __name__ == "__main__":
    want = sys.argv[1].split(";") if len(sys.argv) > 1 else list(VARS)
    S, L = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
    PS = {pn: I6.LP(SETS[pn]) for pn in SETS}
    PP = I6.LP([("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]); WK.fill(PP)
    for pn, P in list(PS.items())[:1]:
        o0 = C3M.full6(P, S, L, 0.2, 0.11 / 365, (0.5, 0.5), 0.0); o1 = WK.runs(P, S, L, WK.NONE, lags=(0,))[0]
        print(f"проверка {pn}: c7_margin сдвиг 0 {o0['m0']:+.2f}% | c11 без ловушки {o1['med']:+.2f}% (запас {o1['lvl']:.3f})", flush=True)
    t0 = time.time(); RES = {}
    for nm in want:
        w = VARS[nm]; row = {}; bad, lv, lv30, ms = [], 99.0, 99.0, []
        for pn, P in PS.items():
            o = WK.runs(P, S, L, w); row[pn] = o
            for lag, q in o.items():
                lv = min(lv, q["lvl"]); lv30 = min(lv30, q["lvl30"])
                if q["liq"] or q["l20"] or q["l30"]: bad.append(f"{pn} сдвиг {lag}: {q['liq']}/{q['l20']}/{q['l30']}")
            ms.append(f"{pn} {o[-1]['med']:+.0f}/{o[0]['med']:+.0f}/{o[1]['med']:+.0f} (лов. {o[0]['wsp']:.1f}%)")
        print(f"[{nm}] спот-маржа ×1,45: {'0 ликв.' if not bad else 'ЛИКВ ' + '; '.join(bad)} | запас {lv:.2f} (при −30%: {lv30:.2f}) | " + " | ".join(ms), flush=True)
        o = WK.runs(PP, S, L, w, perps=True); row["perps"] = o
        print(f"[{nm}] перпы 4 монеты ×1,45: " + " | ".join(f"сдвиг {lag:+d}: медиана {q['med']:+.0f}% худший {q['worst']:+.0f}% ликв {q['liq']}/−20% {q['l20']}/−30% {q['l30']} запас {q['lvl']:.2f} (−30%: {q['lvl30']:.2f}) лов. {q['wsp']:.1f}%" for lag, q in o.items()) + f" [{time.time() - t0:.0f} с]", flush=True)
        RES[nm] = row
    json.dump(RES, open(os.environ.get("C11_OUT", "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c11/m.json"), "w"), ensure_ascii=False, default=float)
