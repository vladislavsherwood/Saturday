"""c29: суд над второй стратегией — смеси 5/10/20% против combo8 и против той же доли в векселях, один счёт по годам, нужный доход, связь в обвалах, плацебо сдвигом по времени."""
import numpy as np

import c29_lib as L

FS = (0.05, 0.10, 0.20); sh = lambda y, k=2: " ".join(f"{x:+.{k}f}" for x in y)


def tb_like(s): return np.where(np.isfinite(s), L.TB, np.nan)


def cmp_(a, b):
    d = a["x"] - b["x"]; return dict(dm=a["med"] - b["med"], dp=a["p10"] - b["p10"], up=int((d > 1e-9).sum()), n=len(d), dd=a["dd"] / b["dd"] - 1, wk=a["wk"] / b["wk"] - 1)


def f_(c): return f"Δмед {c['dm']:+.3f} Δp10 {c['dp']:+.3f} лучше {c['up']}/{c['n']} просадка {c['dd']:+.1%} недели {c['wk']:+.1%}"


def yr_delta(base, s, f, ref, mode="hold"):
    """один счёт с 2018 г.: разность лога по годам 2020…2026, худший по сумме сдвиг; ref: None — чистая база, иначе ряд"""
    best = None
    for lag in (0, 1):
        a = L.years(L.unit(base, s, f, lag, mode)); b = L.years(L.unit(base, ref if ref is not None else s, f if ref is not None else 0.0, lag, mode)); d = a - b
        if best is None or d.sum() < best.sum(): best = d
    return best


def judge(lg, nm, s, base="combo8", fs=FS, modes=("hold", "split")):
    b0 = L.evalmix(base, s, 0.0); out = {}
    lg(f"\n## {nm} | база {base}: старты {len(b0['x'])}, медиана {b0['med']:.3f} p10 {b0['p10']:.3f} просадка −{b0['dd']:.1%} недели {b0['wk']:.1%}")
    for mode in modes:
        for f in fs:
            m = L.evalmix(base, s, f, mode); t = L.evalmix(base, tb_like(s), f, mode); c, v, tv = cmp_(m, b0), cmp_(m, t), cmp_(t, b0)
            yc, yv = yr_delta(base, s, f, None, mode), yr_delta(base, s, f, tb_like(s), mode)
            lg(f"{'держать' if mode == 'hold' else 'взнос  '} {f:4.0%} к базе:     {f_(c)} | годы {sh(yc, 3)} Σ {yc.sum():+.3f} без лучшего {yc.sum() - yc.max():+.3f}")
            lg(f"             к векселям: {f_(v)} | годы {sh(yv, 3)} Σ {yv.sum():+.3f} без лучшего {yv.sum() - yv.max():+.3f}   (сами векселя к базе: {f_(tv)})")
            out[mode, f] = dict(base=c, tb=v, tbase=tv, yb=yc, yt=yv, med=m["med"], p10=m["p10"], dd=m["dd"], wk=m["wk"])
    return out


def need(base, s, f, mode="hold", target="med"):
    """какой постоянный доход в год нужен второй части (без колебаний), чтобы медиана смеси = медиане базы на тех же стартах"""
    b = L.evalmix(base, s, 0.0)["med"]; lo, hi = 0.0, 8.0
    for _ in range(24):
        g = (lo + hi) / 2; z = np.where(np.isfinite(s), np.exp(g / 365.25) - 1, np.nan)
        if L.evalmix(base, z, f, mode)["med"] < b: lo = g
        else: hi = g
    return float(np.exp(hi) - 1)


def link(lg, nm, s, base="combo8"):
    """связь с базой (счёт с 2018 г., сдвиг 0): недели и обвалы"""
    u = L.unit(base, s, 0.0, 0); ok = np.isfinite(s); a = int(np.argmax(ok)); us = np.cumprod(1 + np.where(ok, s, 0.0)); i = np.arange(a, L.N - 7, 7); wb = u[i + 7] / u[i] - 1; ws = us[i + 7] / us[i] - 1
    bad = wb <= np.quantile(wb, .05); pk = np.maximum.accumulate(u); dd = 1 - u / pk
    lg(f"{nm}: корреляция недель {np.corrcoef(wb, ws)[0, 1]:+.2f}; худшие 5% недель combo8 (n {bad.sum()}, combo8 {wb[bad].mean():+.1%}): вторая {ws[bad].mean():+.2%}, в плюсе {np.mean(ws[bad] > 0):.0%}, корреляция внутри {np.corrcoef(wb[bad], ws[bad])[0, 1]:+.2f}, остальные недели {ws[~bad].mean():+.2%}")
    r = np.r_[np.nan, L.BTC[1:] / L.BTC[:-1] - 1]; k = np.where((r <= -.10) & ok)[0]
    ub = np.r_[0.0, u[1:] / u[:-1] - 1]
    if len(k): lg(f"   дни BTC ≤ −10% (n {len(k)}): combo8 {ub[k].mean():+.1%}, вторая {s[k].mean():+.2%}, в плюсе {np.mean(s[k] > 0):.0%}, худший {s[k].min():+.1%}; следующий день вторая {np.mean([s[j + 1] for j in k if j + 1 < L.N]):+.2%}")
    j = a; ep = []
    while j < L.N:
        if dd[j] > .25:
            p = int(np.argmax(u[:j + 1] == pk[j])); e = j
            while e + 1 < L.N and dd[e + 1] > 0: e += 1
            q = p + int(np.argmin(u[p:e + 1])); j = e + 1
            if q > a: ep.append((max(p, a), q))
        else: j += 1
    for p, q in ep: lg(f"   просадка combo8 {L.DATES[p]} → {L.DATES[q]}: combo8 {u[q] / u[p] - 1:+.0%}, вторая {us[q] / us[p] - 1:+.1%}, векселя {np.prod(1 + L.TB[p + 1:q + 1]) - 1:+.1%}")


def shift_placebo(s, f, n=200, base="combo8", seed=1):
    """(б) ряд второй стратегии сдвинут по кругу: Δ медианы к базе и Σ одного счёта. Отвечает: важен ли момент, когда вторая стратегия зарабатывает"""
    a = int(np.argmax(np.isfinite(s))); x = s[a:].copy(); rng = np.random.default_rng(seed); b0 = L.evalmix(base, s, 0.0)
    def ev(z):
        m = L.evalmix(base, z, f); return m["med"] - b0["med"], yr_delta(base, z, f, None).sum(), m["dd"] / b0["dd"] - 1
    real = ev(s); P = []
    for _ in range(n):
        z = s.copy(); z[a:] = np.roll(x, int(rng.integers(60, len(x) - 60))); P.append(ev(z))
    P = np.array(P); return real, P
