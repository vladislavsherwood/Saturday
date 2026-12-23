"""c35 круг 8: чужое время и спор с c32. Та же схема (28 дн, 30 монет, 6+6, 7 дней поровну) на СПОТОВЫХ ценах CMC с умершими монетами (данные c28): 2018 – 06.2020 (до перпов) и рядом 2020–26; шорт условный, фандинга нет.
Затем связь «рост за окно → дальше» на перпах и на споте при разных сроках: чем С отличается от c32. Запуск: python3 c35_r8.py"""
import datetime as dt
import glob
import json
import warnings

import numpy as np

import c35_lib as E

warnings.filterwarnings("ignore"); CM = E.SP.replace("c35", "c28") + "cmc/"; D0 = dt.date(2017, 9, 1); ND = (dt.date(2026, 12, 21) - D0).days + 1


def load():
    sn = json.load(open(CM + "c10d_snap.json")); P, V, N = [], [], []
    for f in sorted(glob.glob(CM + "c10d_d/*.json")):
        d = json.load(open(f)); p = np.full(ND, np.nan); v = np.zeros(ND)
        for t, x in zip(d["t"], d["v"]):                                                       # строка: o h l c объём капитализация
            c, q = x[3], x[4]; i = (dt.date.fromisoformat(t[:10]) - D0).days
            if 0 <= i < ND and c and c > 0: p[i] = c; v[i] = q or 0
        P.append(p); V.append(v); N.append(d["cid"])
    P, V = np.array(P).T, np.array(V).T; ix = {c: k for k, c in enumerate(N)}; TOP = np.zeros((ND, len(N)), bool); ds = sorted(sn["d"]); cur = None; k = 0
    for i in range(ND):
        s = (D0 + dt.timedelta(days=i)).isoformat()
        while k < len(ds) and ds[k] <= s: cur = [ix[r[0]] for r in sn["d"][ds[k]] if r[0] in ix][:100]; k += 1
        if cur: TOP[i, cur] = True
    return P, V, TOP, [sn["meta"][str(c)][0] for c in N]


def port(P, Q, OK, look=28, n=30, m=6, H=7, cost=.00095, side=0, cap=None, rng=None):
    """доход дня без фандинга; решение на закрытие i, сделка на закрытие i+1; обрыв ряда — закрытие по последней цене"""
    c = P.copy()
    for i in range(1, len(c)): z = ~np.isfinite(c[i]); c[i, z] = c[i - 1, z]
    R = np.vstack([np.zeros(P.shape[1]), np.nan_to_num(c[1:] / c[:-1] - 1)]); R = np.clip(R, -1, 9); w = np.zeros((H, P.shape[1])); o = np.zeros(len(P)); dl = np.zeros((len(P), 2)); age = np.isfinite(P).cumsum(0); pend = None
    for i in range(1, len(P)):
        W = w.sum(0); g = W @ R[i]; dl[i] = np.maximum(W, 0) @ R[i], np.minimum(W, 0) @ R[i]; w = w * (1 + R[i]) / (1 + g); w[:, ~np.isfinite(P[i])] = 0; f = 0.0
        if pend is not None: h, t = pend; f = np.abs(t - w[h]).sum() * cost; w[h] = t; pend = None
        o[i] = (1 + g) * (1 - f) - 1
        if i >= look:
            j = np.where(OK[i] & np.isfinite(P[i]) & np.isfinite(P[i - look]) & (age[i] >= 90) & (Q[i] > 0))[0]; j = j[np.argsort(-Q[i, j])[:n]]; t = np.zeros(P.shape[1])
            if len(j) >= 2 * m:
                s = np.log(P[i, j] / P[i - look, j]); s = s if rng is None else rng.permutation(s); q = j[np.argsort(s)]; t[q[-m:]] = .5 / m * (side >= 0); t[q[:m]] -= .5 / m * (side <= 0)
            pend = i % H, t / H
    return o, dl


def rk(x): return np.argsort(np.argsort(x)).astype(float)


def ic(P, Q, OK, look, hz, n, a, b, F=None, dn=1, skip=1):
    """средняя за даты ранговая связь: рост за look → лог-доход за hz дней со следующего закрытия (+ фандинг лонга); t — Ньюи–Уэст"""
    X = []
    for i in range(a, min(b, len(P) - hz - skip), 7):
        j = np.where(OK[i] & np.isfinite(P[i]) & np.isfinite(P[i - look]) & np.isfinite(P[i + skip]) & (Q[i] > 0))[0]; j = j[np.argsort(-Q[i, j])[:n]]
        if len(j) < 12: continue
        e = P[i + skip:i + skip + hz + 1, j]; y = np.array([np.log(x[np.isfinite(x)][-1] / x[0]) for x in e.T]); y = y - (F[i + skip + 1:i + skip + hz + 1, j].sum(0) if F is not None else 0); X.append(np.corrcoef(rk(np.log(P[i, j] / P[i - look, j])), rk(y))[0, 1])
    X = np.array(X); L = max(1, hz // 7); z = X - X.mean(); v = (z @ z + 2 * sum((1 - k / (L + 1)) * (z[k:] @ z[:-k]) for k in range(1, L + 1))) / len(z); return X.mean(), X.mean() / (v / len(z)) ** .5


if __name__ == "__main__":
    lg = E.Log("r8"); P, V, TOP, NM = load(); Q30 = np.vstack([V[max(0, i - 29):i + 1].mean(0) for i in range(ND)]); d = lambda s: (dt.date.fromisoformat(s) - D0).days
    def g(o, a, b): x = o[d(a):d(b)]; u = np.cumprod(1 + x); return f"{u[-1] ** (365.25 / len(x)) - 1:+.1%} −{1 - (u / np.maximum.accumulate(np.r_[1, u])[1:]).min():.0%}"
    PER = (("2018-01-01", "2020-07-01"), ("2020-07-01", "2024-01-01"), ("2024-01-01", "2026-12-21")); lg("СПОТ CMC с умершими, без фандинга: 2018 – 06.2020 | 07.2020 – 2023 | 2024 – 2026")
    for nm, k in {"М: 30 по обороту, 6+6": {}, "100 по капитализации, 20+20": dict(n=100, m=20), "50, 10+10": dict(n=50, m=10), "20, 4+4": dict(n=20, m=4), "окно 14": dict(look=14), "окно 56": dict(look=56), "держать 28": dict(H=28), "только лонг": dict(side=1), "только шорт": dict(side=-1)}.items():
        o, dl = port(P, Q30, TOP, **k); lg(f"{nm:30s}", " | ".join(g(o, a, b) for a, b in PER), " годы " + " ".join(f"{np.log1p(o[d(f'{y}-01-01'):min(ND, d(f'{y}-12-31') + 1)]).sum():+.2f}" for y in range(2018, 2027)))
        if nm[0] == "М": lg("     лонг / шорт в год: " + " | ".join(" / ".join(f"{x:+.2f}" for x in dl[d(a):d(b)].mean(0) * 365) for a, b in PER))
    z = np.array([[np.log1p(port(P, Q30, TOP, rng=np.random.default_rng(k))[0][d(a):d(b)]).mean() * 365 for a, b in PER] for k in range(60)]); r = port(P, Q30, TOP)[0]; lg("плацебо (60 случайных рангов): настоящее лучше в " + " | ".join(f"{np.mean(z[:, q] < np.log1p(r[d(a):d(b)]).mean() * 365):.0%}" for q, (a, b) in enumerate(PER)))
    lg("\nсвязь «рост за окно → дальше», IC (t): строки — вселенная и период, столбцы — окно/срок")
    C1 = ((28, 7), (28, 30), (28, 90), (90, 30), (90, 90)); lg(" " * 44 + "  ".join(f"{a}→{b}".rjust(13) for a, b in C1)); f = lambda x: f"{x[0]:+.3f} ({x[1]:+.1f})".rjust(13); O_ = np.broadcast_to(E.OK, E.LIVE.shape)
    for a, b in PER: lg(f"спот 100 (как c32) {a[:7]}…{b[:7]}".ljust(44), "  ".join(f(ic(P, Q30, TOP, l, h, 100, d(a), d(b))) for l, h in C1)); lg(f"спот 30 по обороту {a[:7]}…{b[:7]}".ljust(44), "  ".join(f(ic(P, Q30, TOP, l, h, 30, d(a), d(b))) for l, h in C1))
    for a, b in (("2020-07-01", E.T_), ("2024-01-01", E.ND)):
        for n in (30, 100):
            for lab, F in (("цена", None), ("цена+фандинг", E.FR)): lg(f"перпы {n}, {lab}, с {a[:7]}".ljust(44), "  ".join(f(ic(E.C, E.Q30, O_ & (E.AGE >= 90), l, h, n, E.di(a), b, F)) for l, h in C1))
    # какие монеты есть в перпах, но не на споте-100
    TG, _ = E.targets(); M = np.load(E.SP + "m.npz"); con = M["con"]; S100 = {}
    for a, b in ((E.A_, E.T_), (E.T_, E.ND)):
        inn = np.zeros((E.ND, E.K), bool); al = {n: k for k, n in enumerate(NM)}
        for k, s in enumerate(E.SY):
            q = al.get(s[:-4].replace("1000", ""))
            if q is not None: inn[:, k] = TOP[[(E.DAY[i] - D0).days for i in range(E.ND)], q]
        w = np.abs(TG[a:b]); lg(f"доля веса С в монетах первой сотни капитализации, {E.DS[a][:7]}…: {(w * inn[a:b]).sum() / w.sum():.0%}; вклад их {(con[a:b] * inn[a:b]).sum():+.2f}, остальных {(con[a:b] * ~inn[a:b]).sum():+.2f}")
