"""c36: какое плечо выдерживает combo8 + F75p без ликвидаций и что оно даёт (research/c36_note.md). Счёт — стенд c34_margin.py / c34_msim.py без изменений.
Плечо стратегии: дно lb, паника lp, разворот lr; остальные покупки ×1; шорт 20% как в принятой схеме. Запуск (venv c24): c36_lev.py <портфели через ;> <наборы через ;> <сетка lb/lp/lr через ;> <имя вывода>"""
import sys, os, json, time
import numpy as np
AV = sys.argv[1:]; H = os.path.dirname(os.path.abspath(__file__)); sys.argv = ["c36", "lib"]
s = open(H + "/c34_margin.py").read(); G = {"__file__": H + "/c34_margin.py", "__name__": "c34m"}; exec(compile(s[:s.index('if MODE == "closes"')], "c34_margin", "exec"), G)
C3M, I6, WK, SETS, RULES, W75, setv = (G[k] for k in ("C3M", "I6", "WK", "SETS", "RULES", "W75", "setv"))
_d = G["dirm"]; MISS = set()
def dirm(sym):  # у монеты без ряда направления паники часть Б молчит (множитель 1)
    if sym in G["DIR"]: return _d(sym)
    MISS.add(sym); return np.ones(len(G["IDX"]))
G["dirm"] = dirm
WK.sim = G["sim"]  # счёт с потолком: без этой строки часть А молча не работает
OUT = G["SP"] + "c36/"; os.makedirs(OUT, exist_ok=True)
U = [("BTC-USD", "btc")] + [(x, "alt") for x in ("ETH-USD", "SOL-USD", "DOGE-USD", "PEPE24478-USD", "ENA-USD", "ZEC-USD", "PENGU34466-USD", "HYPE32196-USD", "PUMP36507-USD", "XMR-USD", "FARTCOIN-USD", "USELESS36828-USD", "LIT39125-USD")]
R = {}; t = time.time()
for pn in AV[0].split(";"):
    P = I6.LP(U if pn == "U" else SETS[pn])
    for nm in AV[1].split(";"):
        for z in AV[2].split(";"):
            lb, lp, lr = map(float, z.split("/")); S, L = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lb=lb, lp=lp, lr=lr); setv(nm)
            o = WK.runs(P, S, L, W75); R[f"{pn}|{nm}|{z}"] = o
            f = lambda k: sum(o[l][k] for l in o)  # noqa: E731
            print(f"{pn:7s} {nm:8s} {z:14s} ликв {f('liq'):3d}/{f('l20'):3d}/{f('l30'):3d} из {3 * len(WK.STARTS)} | запас {min(o[l]['lvl'] for l in o):.3f} (−30%: {min(o[l]['lvl30'] for l in o):.3f}) | медиана {o[-1]['med']:+.0f}/{o[0]['med']:+.0f}/{o[1]['med']:+.0f}% | худший старт {min(o[l]['worst'] for l in o):+.0f}% [{time.time() - t:.0f} с]", flush=True)
print("без ряда направления паники:", sorted(MISS), flush=True)
json.dump(R, open(OUT + AV[3] + ".json", "w"), ensure_ascii=False)
