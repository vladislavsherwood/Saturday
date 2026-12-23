"""c35 круг 4: настоящее ли это — плацебо (ранги внутри групп волатильности), бутстрэп по месяцам, без 5 монет / 10 дней / любого года, соседи, половины монет. Запуск: python3 c35_r4.py [n плацебо]"""
import hashlib
import sys

import numpy as np

import c35_lib as E

HALF = np.array([int(hashlib.md5(s.encode()).hexdigest(), 16) % 2 for s in E.SY])


def run(**k):
    s = {q: k.pop(q) for q in ("H", "lag", "lev", "mode", "stop", "fe", "cost", "adl") if q in k}; TG, has = E.targets(H=s.get("H", 7), **k); return E.sim(TG, has, **s)


def boot(r, a, b, n=10000, seed=1, years=None, blk=30):
    """блоки по 30 дней; (доходы в год, матрица путей не хранится)"""
    x = np.log1p(np.maximum(np.nan_to_num(r[a:b]), -.9999)); rng = np.random.default_rng(seed); m = (b - a) // blk; c = np.r_[0, np.cumsum(np.r_[x, x[:blk]])]; s = rng.integers(0, len(x), (n, m)); return np.exp((c[s + blk] - c[s]).sum(1) * 365.25 / (m * blk)) - 1


if __name__ == "__main__":
    lg = E.Log("r4"); S = E.score(); M = run(S=S); g = lambda o, a=E.A_, b=E.ND: E.st(o["r"], a, b)["g"]; lg("М", E.line(M))
    for nm, a in (("весь срок", E.A_), ("проверка", E.T_)):
        c = M["con"][a:].sum(0); d = [E.SY[j] for j in np.argsort(-c)[:5]]; o = run(S=S, drops=tuple(d)); lg(f"без 5 лучших монет ({nm}: {' '.join(x[:-4] for x in d)})", E.line(o))
        d = [E.SY[j] for j in np.argsort(-c)[:10]]; lg("   без 10 лучших:", E.line(run(S=S, drops=tuple(d))))
        x = np.nan_to_num(M["r"]).copy(); k = a + np.argsort(-x[a:])[:10]; x[k] = 0; lg(f"   без 10 лучших дней ({nm}): {E.st(x, a)['g']:+.1%}; без 10 худших: {E.st(np.where(np.isin(np.arange(E.ND), a + np.argsort(np.nan_to_num(M['r'])[a:])[:10]), 0, np.nan_to_num(M['r'])), a)['g']:+.1%}")
    y = E.yrs(M["r"]); lg("без любого года, лог в год в остальные: " + " ".join(f"{q}: {(y.sum() - y[k]) / 5.5:+.2f}" for k, q in enumerate(E.YRS)))
    for nm, a, b in (("подбор", E.A_, E.T_), ("проверка", E.T_, E.ND), ("всё", E.A_, E.ND)): z = boot(M["r"], a, b); tb = E.st(M["r"], a, b)["tb"]; lg(f"бутстрэп {nm}: 5/50/95% {np.quantile(z, .05):+.1%} {np.median(z):+.1%} {np.quantile(z, .95):+.1%}; P(≤ векселей {tb:+.1%}) {np.mean(z <= tb):.1%}, P(≤ 0) {np.mean(z <= 0):.1%}")
    lg("\nсоседи (критерий 6)")
    NB = {"окно 14": dict(S=E.score(look=14)), "окно 56": dict(S=E.score(look=56)), "20 монет 4+4": dict(S=S, n=20, m=4), "50 монет 10+10": dict(S=S, n=50, m=10), "по 4": dict(S=S, m=4), "по 10": dict(S=S, m=10), "держать 3": dict(S=S, H=3), "держать 14": dict(S=S, H=14)}
    for nm, k in NB.items(): lg(f"{nm:16s}", E.line(run(**k)))
    for h in (0, 1): lg(f"половина монет {h} (15 монет, 3+3)", E.line(run(S=S, n=15, m=3, ok=E.OK & (HALF == h))))
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 300; P = []
    for k in range(N): o = run(S=S, rng=np.random.default_rng(k), volgrp=5); P.append([g(o), g(o, E.T_), g(o, E.A_, E.T_)] + [E.st(o["r"], a, b)["sh"] for a, b in ((E.A_, E.ND), (E.T_, E.ND))])
    P = np.array(P); R = [g(M), g(M, E.T_), g(M, E.A_, E.T_), E.st(M["r"])["sh"], E.st(M["r"], E.T_)["sh"]]; np.save(E.SP + "plc.npy", P)
    for k, nm in enumerate(("рост, всё", "рост, проверка", "рост, подбор", "Шарп, всё", "Шарп, проверка")): lg(f"плацебо {N} — {nm}: середина {np.median(P[:, k]):+.3f}, 95% {np.quantile(P[:, k], .95):+.3f}, настоящее {R[k]:+.3f}, хуже настоящего {np.mean(P[:, k] < R[k]):.1%}")
