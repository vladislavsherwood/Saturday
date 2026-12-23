"""c29: идеи Т (тренд BTC, держать / векселя) и М (тренды вне крипты) — дневные ряды дохода на сетке c29_lib (NaN до начала). Настройки по умолчанию — главные точки журнала, без подбора."""
import datetime as dt
import json
import os
import time
import urllib.request

import numpy as np

import c29_lib as L

D0 = dt.date(1970, 1, 1)


# ---------- Т ----------
def btc_full():
    t = np.array(L.M["btc"]["t"]); c = np.array(L.M["btc"]["c"], float); return t, c


def sma(x, n):
    cs = np.cumsum(np.r_[0.0, x]); o = np.full(len(x), np.nan); o[n - 1:] = (cs[n:] - cs[:-n]) / n; return o


def T_w(c, mode="sma", ns=(50, 100, 200), tv=0.40, short=False):
    n = len(c); lr = np.r_[0.0, np.diff(np.log(c))]
    if mode == "sma": S = [np.where(np.isfinite(m := sma(c, k)), (c > m) * 1.0, np.nan) for k in ns]
    else: S = [np.r_[np.full(k, np.nan), (c[k:] > c[:-k]) * 1.0] for k in ns]
    p = np.mean(S, axis=0)
    if short: p = 2 * p - 1
    if tv:
        v = np.array([lr[max(0, i - 59):i + 1].std() * 365 ** .5 if i >= 60 else np.nan for i in range(n)]); p = p * np.minimum(1, tv / v)
    return p


def T(lag=0, cost=0.001, w=None, fund=None, **kw):
    """доля p[t] решена по закрытию t, сделка — закрытие t+1+lag, доход со следующего дня"""
    t, c = btc_full(); p = T_w(c, **kw) if w is None else w; n = len(c); r = np.r_[0.0, c[1:] / c[:-1] - 1]
    pos = np.full(n, np.nan); k = 2 + lag; pos[k:] = p[:-k]                       # доля, работающая в день t (от закрытия t−1 до закрытия t)
    dw = np.abs(np.diff(np.r_[0.0, np.nan_to_num(pos), 0.0]))[1:]                 # сделка на закрытии t: переход к доле дня t+1
    dw[-1] = 0; o = np.full(L.N, np.nan)
    for i in range(n):
        j = t[i] - L.T0
        if 0 <= j < L.N and np.isfinite(pos[i]):
            q = pos[i]; f = fund[j] if (fund is not None) else 0.0
            o[j] = q * r[i] + (1 - max(q, 0)) * L.TB[j] - dw[i] * cost - q * f * (q < 0)
    return o, pos


# ---------- М ----------
ETF = ["SPY", "EFA", "EEM", "TLT", "IEF", "GLD", "DBC", "UUP"]


def yh(sym):
    p = L.SP + f"yh_{sym}.json"
    if not os.path.exists(p):
        for k in range(5):
            try:
                rq = urllib.request.Request(f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?period1=1104537600&period2=1798000000&interval=1d&events=div%2Csplit", headers={"User-Agent": "Mozilla/5.0"})
                open(p, "wb").write(urllib.request.urlopen(rq, timeout=60).read()); break
            except Exception as e:  # noqa: BLE001
                print(sym, e); time.sleep(3 + 5 * k)
    x = json.load(open(p))["chart"]["result"][0]; a = x["indicators"]["adjclose"][0]["adjclose"]
    return {(D0 + dt.timedelta(days=int(t // 86400))): float(v) for t, v in zip(x["timestamp"], a) if v}


_P = None


def panel():
    global _P
    if _P is None:
        S = {s: yh(s) for s in ETF}; days = sorted(set.intersection(*[set(v) for v in S.values()])); days = [d for d in days if d <= L.DATES[-1]]
        _P = (days, np.array([[S[s][d] for s in ETF] for d in days]))
    return _P


def M(lag=0, cost=0.0005, looks=(21, 63, 252), tv=0.12, longonly=False, weekly=False, drop=None, cap=2.0, full=False, sigf=None, borrow=0.005):
    days, P = panel(); n, m = P.shape; R = np.r_[np.zeros((1, m)), P[1:] / P[:-1] - 1]; lr = np.log1p(R); use = np.array([s != drop for s in ETF])
    tgt = np.zeros((n, m)); cur = np.zeros(m); st = None
    for i in range(n):
        last = i + 1 < n and ((days[i + 1].isocalendar()[1] != days[i].isocalendar()[1]) if weekly else (days[i + 1].month != days[i].month))
        if last and i >= max(looks) + 1 and i >= 61:
            sg = np.mean([np.sign(P[i] / P[i - k] - 1) for k in looks], axis=0) if sigf is None else sigf(i, P)
            if longonly: sg = np.maximum(sg, 0)
            sg = sg * use; C = np.cov(lr[i - 59:i + 1].T) * 252; raw = sg / np.sqrt(np.diag(C)); v = float(raw @ C @ raw) ** .5
            cur = raw * tv / v if v > 1e-9 else raw * 0; g = np.abs(cur).sum(); cur = cur * min(1, cap / g) if g > 0 else cur
            if st is None: st = i
        tgt[i] = cur
    out = {}; w = np.zeros(m); k = 1 + lag; tb = {d: x for d, x in zip(L.DATES, L.TB)}; dts = L.fred(); lastr = 0.0; ys = []
    for i in range(n):
        d = days[i]; gap = (d - days[i - 1]).days if i else 1; lastr = dts.get(d, lastr); c = tb.get(d, (1 + lastr / 100) ** (1 / 365) - 1) * gap
        g = float(w @ R[i]) + (1 - w.sum()) * c - (np.maximum(-w, 0).sum() + max(0.0, np.maximum(w, 0).sum() - 1)) * borrow / 365 * gap
        w = w * (1 + R[i]) / (1 + g)                                       # доли плывут до следующей сделки
        if i >= k and (tgt[i - k] != tgt[i - k - 1]).any() if i > k else False: g -= np.abs(tgt[i - k] - w).sum() * cost; w = tgt[i - k].copy()
        if st is not None and i > st + k: out[d] = g
    if full: return out
    o = np.full(L.N, np.nan); f0 = min(out)
    for j, d in enumerate(L.DATES):
        if d >= f0: o[j] = out.get(d, 0.0)                                  # в выходные доход 0: векселя за них начислены в ближайший торговый день
    return o


def worst(f, **kw):
    a, b = f(lag=0, **kw), f(lag=1, **kw); a = a[0] if isinstance(a, tuple) else a; b = b[0] if isinstance(b, tuple) else b
    return a if np.nansum(np.log1p(a)) <= np.nansum(np.log1p(b)) else b
