"""c35 круг 6: сетки улучшений — ТОЛЬКО подбор (2020-07…2023). Каждая ось отдельно от М; годные (Шарп ≥ М + 0,10) — ещё на двух половинах монет. Запуск: python3 c35_r6.py"""
import json

import numpy as np

import c35_lib as E
from c35_r4 import HALF

SC = {}


def sc(kind="ret", look=28, skip=0):
    k = (kind, look, skip)
    if k not in SC: SC[k] = E.score(kind, look, skip)
    return SC[k]


SIM = ("H", "lag", "lev", "mode", "stop", "fe", "cost", "adl")
def run(sig=("ret", 28, 0), ok=None, **k): s = {q: k.pop(q) for q in SIM if q in k}; s.setdefault("mode", 2); TG, has = E.targets(S=sc(*sig), H=s.get("H", 7), ok=ok, **k); return E.sim(TG, has, **s)


AX = {"мера": {"без беты": dict(sig=("resid", 28, 0)), "в своих σ": dict(sig=("sig", 28, 0)), "без беты в σ": dict(sig=("residsig", 28, 0)), "без 3 дней": dict(sig=("skip", 28, 3)), "без 7 дней": dict(sig=("skip", 28, 7)), "красные дни": dict(sig=("red", 28, 0)),
               "зелёные дни": dict(sig=("green", 28, 0)), "фандинг (контроль)": dict(sig=("fund", 28, 0)), "низкая волатильность (контроль)": dict(sig=("lowvol", 28, 0))},
      "окно": {f"{w}": dict(sig=("ret", w, 0)) for w in (7, 14, 21, 42, 56, 90, 120, 180)}, "держать": {f"{h}": dict(H=h) for h in (1, 3, 14, 28)}, "на сторону": {f"{m}": dict(m=m) for m in (2, 3, 4, 8, 10, 15)},
      "вселенная": {f"{n}": dict(n=n, m=n // 5) for n in (20, 50, 75, 100)}, "веса": {"1/вол": dict(weight="iv")}, "нейтральность": {"бета": dict(neutral="beta")}, "буфер": {f"{b}": dict(buf=b) for b in (2, 4, 6)},
      "фильтр фандинга": {**{f"шорт ≤ {x:.2%}": dict(fs=x) for x in (.0003, .001, .003)}, **{f"лонг ≤ {x:.2%}": dict(fl=x) for x in (.0003, .001, .003)}, **{f"оба ≤ {x:.2%}": dict(fs=x, fl=x) for x in (.0003, .001, .003)}},
      "стоп шорта": {f"+{x:.0%}": dict(stop=x) for x in (.3, .5, 1.)}, "возраст": {f"{a}": dict(amin=a) for a in (180, 365)}, "сторона": {"лонг против BTC": dict(side=1, hedge="btc"), "шорт против BTC": dict(side=-1, hedge="btc"), "шорт против корзины": dict(side=-1, hedge="basket")}}

if __name__ == "__main__":
    import warnings; warnings.filterwarnings("ignore")
    lg = E.Log("r6"); M = run(); m = E.st(M["r"], E.A_, E.T_); lg(f"{'М (изолированная)':44s}", E.line(M, True)); hm = [E.st(run(n=15, m=3, ok=E.OK & (HALF == h))["r"], E.A_, E.T_)["sh"] for h in (0, 1)]; lg(f"М на половинах: Шарп {hm[0]:+.2f} / {hm[1]:+.2f}"); out = {}; nv = 0
    for ax, V in AX.items():
        for nm, k in V.items():
            o = run(**k); s = E.st(o["r"], E.A_, E.T_); nv += 1; t = f"{ax + ': ' + nm:44s} {E.line(o, True)}"; out[f"{ax}: {nm}"] = s["sh"]
            if s["sh"] >= m["sh"] + .1:
                k2 = dict(k); n = k2.get("n", 30); mm = k2.get("m", 6); k2["n"], k2["m"] = n // 2, max(1, mm // 2); h = [E.st(run(ok=E.OK & (HALF == q), **k2)["r"], E.A_, E.T_)["sh"] for q in (0, 1)]; t += f"   ★ половины {h[0]:+.2f} / {h[1]:+.2f}"
            lg(t)
    lg("вариантов", nv); json.dump(out, open(E.SP + "r6.json", "w"))
