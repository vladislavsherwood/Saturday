"""c34: проверка потолка в c34_msim на искусственных данных: (1) цены постоянны, комиссий и процентов нет → капитал = вложено при любом потолке и займе; (2) без плеча = простой счёт по правилам c28; (3) в день подрезки доля ≤ предела. Запуск (venv c24)."""
import numpy as np
from c34_msim import sim_cap
from agent_margin import UNIT
rg = np.random.default_rng(34); n, K = 900, 9; D = np.arange(17000, 17000 + n)
def go(C, A, G, LEV, cap, m, fee=0.0, capfee=0.0, rec=None, s0=0, rate=0.0, wt=(0.5, 0.5)):
    Z = np.zeros(0); R = np.zeros((0, 5)) if rec is None else rec
    return sim_cap(C, C, C, A, G, np.zeros(C.shape), np.ones(C.shape), s0, LEV, 1.0, 0.0, rate, np.array(wt, float), np.array([1 if g in (1, 2, 5, 7, 4) else 0 for g in range(8)], np.int64), np.full(K, fee), np.full(K, fee), np.zeros(K, bool), 0.0, 0.0, 0.0, 0, np.full(K, .05), .0125, 1.0, 0.0, 0.0, np.ones(K), Z, Z, 1, D, np.full(K, 60), 2, 0.001, 0, 0, 0, Z, Z, np.zeros(1, np.int64), np.zeros((1, 0)), cap, 7, m, capfee, R)
A = np.ones((n, K)); G = np.zeros((n, K), np.int64)
for k in range(K):
    for t in range(0, n, 1):
        x = rg.random()
        if x < .06: A[t, k] = 1 + rg.random(); G[t, k] = rg.choice([1, 2, 3])
        elif x < .10: A[t, k] = -rg.random() * .6; G[t, k] = 4
LEV = np.ones((8, K)); LEV[1] = 2; LEV[2] = LEV[3] = 1.45
for cap in (0.0, .2, .12):
    for m in (0, 1): q = go(np.ones((n, K)), A, G, LEV, cap, m); print(f"(1) потолок {cap} заём {m}: итог − вложено {q[1]:+.2e}, ликв {q[0]}, продаж {q[8]}, заявок покупки {q[9]}")
C = np.exp(np.cumsum(rg.normal(0.001, .05, (n, K)), axis=0)); C[:200, 5:] = np.nan
def ref(cap, fee):
    u = np.zeros(K); r = np.zeros(K); inv = 0
    for t in range(n):
        p = C[t]; ok = np.isfinite(p); b = np.zeros(K)
        for k in np.where(ok)[0]:
            inv += UNIT; bf = r[k]; r[k] += UNIT; a = A[t - 1, k] if t else 1.0
            if a < 0: r[k] += -a * u[k] * p[k] * (1 - fee); u[k] *= 1 + a; dca[k] = dca.get(k, 0) + UNIT * 0 if False else 0
            else: v = min(r[k], UNIT + (a - 1) * bf); r[k] -= v; u[k] += v * (1 - fee) / p[k]; b[k] = v * (1 - fee)
        h = np.where(ok, u * np.nan_to_num(p), 0); V = h.sum() + r.sum(); lim = max(cap, 1 / ok.sum()); E = h - lim * V; ov = ok & (E > 1e-9); un = np.where(ov, np.minimum(E, b), 0); sl = np.where(ov & (D[t] % 7 == 0), E - un, 0)
        u -= np.where(ok, (un + sl) / np.where(ok, p, 1), 0); back = un / (1 - fee) + sl * (1 - fee); pot = back.sum()
        if pot > 0:
            rm = ok & ~ov; a = np.where(rm, np.minimum(-E, pot / max(rm.sum(), 1)), 0); u += np.where(ok, a * (1 - fee) / np.where(ok, p, 1), 0); r += (pot - a.sum()) * back / pot
    return (np.nansum(u * np.nan_to_num(p)) + r.sum()) / inv - 1
dca = {}
for cap in (.2, .12):
    q = go(C, A, G, np.ones((8, K)), cap, 0, .001, .001, wt=(1.0,)); print(f"(2) без плеча, потолок {cap}: c34_msim {q[1]:.10f}, простой счёт {ref(cap, .001):.10f}")
R = np.full((n, 5), np.nan); q = go(C, A, G, LEV, .2, 0, .001, .001, rec=R); tr = (D % 7 == 0) & (np.arange(n) > 210); print(f"(3) доля главной монеты от (монеты + деньги) в дни подрезки, макс: {(R[tr, 0] * R[tr, 1] / (R[tr, 1] + R[tr, 2])).max():.4f}")
