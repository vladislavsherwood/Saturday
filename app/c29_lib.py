"""c29: смесь «combo8 + вторая стратегия» (research/c29_journal.md). База — scratchpad/c29/base.bin (c29_base.js): для 102 стартов × 2 сдвигов дневной доход пая r[t], взнос D[t], доля резерва.
Вторая стратегия — ряд дневных доходов s[t] на той же сетке дней (T0 = 2018-01-01), NaN до её начала: до начала деньги целиком в базе, смесь включается с первого дня стратегии.
mix(): mode 'hold' — доля f взносов, 1-го числа месяца возврат к f, 0,1% с переведённой суммы; 'split' — доля f взносов без переводов.
evalmix() → медиана / p10 лога (стоимость / вложено), просадка пая, худшие 5% недель; years() — один счёт с 2018 г. по годам (лог, без влияния взносов)."""
import datetime as dt
import json
import os
import urllib.request

import numpy as np
from numba import njit

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c29/"
M = json.load(open(SP + "base.json")); T0, N = M["T0"], M["N"]; NS = len(M["starts"])
_A = np.fromfile(SP + "base.bin").reshape(len(M["bases"]), NS, 2, 3, N)
BASE = {b: _A[i] for i, b in enumerate(M["bases"])}
DATES = np.array([dt.date(1970, 1, 1) + dt.timedelta(days=int(T0 + k)) for k in range(N)])
YEAR = np.array([d.year for d in DATES]); MON1 = np.array([d.day == 1 for d in DATES]); WD = np.array([d.weekday() for d in DATES])
BTC = np.full(N, np.nan)
for t, c in zip(M["btc"]["t"], M["btc"]["c"]):
    if T0 <= t < T0 + N: BTC[t - T0] = c
YRS = list(range(2020, 2027))


def didx(s): return (dt.date.fromisoformat(s) - dt.date(1970, 1, 1)).days - T0


def fred(sid="DTB3"):
    p = SP + sid + ".csv"
    if not os.path.exists(p): open(p, "wb").write(urllib.request.urlopen(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd=2000-01-01", timeout=60).read())
    d = {}
    for ln in open(p).read().splitlines()[1:]:
        a, b = ln.split(",")
        if b not in ("", "."): d[dt.date.fromisoformat(a)] = float(b)
    return d


def tbill():
    """дневной доход векселей (DTB3, дисконт → простой дневной; ставка вчерашнего дня)"""
    d = fred(); r = np.zeros(N); last = 0.0; k = DATES[0] - dt.timedelta(days=10)
    while k < DATES[0]: last = d.get(k, last); k += dt.timedelta(days=1)
    for i, x in enumerate(DATES): r[i] = (1 + last / 100) ** (1 / 365) - 1; last = d.get(x, last)
    return r


TB = tbill()


@njit(cache=True)
def _mix(r, D, s, on, m1, f, hold, fee):
    n = len(r); a = 0.0; b = 0.0; inv = 0.0; u = np.ones(n); uv = 1.0; prev = 0.0; started = False
    for t in range(n):
        a *= 1 + r[t]
        if on[t]: b *= 1 + s[t]
        tot = a + b
        # до взноса дня: доход пая
        cost = 0.0
        if hold and on[t] and m1[t] and started and tot > 0:
            x = f * tot - b; cost = fee * abs(x); a = (1 - f) * (tot - cost); b = f * (tot - cost); tot = a + b
        if started and prev > 0: uv *= tot / prev
        d = D[t]
        if d > 0:
            inv += d; started = True
            if on[t]: a += (1 - f) * d; b += f * d
            else: a += d
        prev = a + b; u[t] = uv
    return prev, inv, u


def mix(base, s, f, lag, k, mode="hold", fee=0.001, r=None):
    B = BASE[base][k, lag]; on = np.isfinite(s); ss = np.where(on, s, 0.0)
    return _mix(B[0] if r is None else r, B[1], ss, on, MON1, float(f), 1 if mode == "hold" else 0, fee)


@njit(cache=True)
def _mdd(u):
    p = u[0]; m = 0.0
    for x in u:
        if x > p: p = x
        if 1 - x / p > m: m = 1 - x / p
    return m


def weeks(u):
    w = u[::7]; return w[1:] / w[:-1] - 1


def es5(x):
    x = np.sort(x[np.isfinite(x)]); return float(x[:max(1, int(len(x) * .05))].mean())


def evalmix(base, s, f, mode="hold", starts=None, fee=0.001):
    """starts — номера стартов; по умолчанию — все старты не раньше начала ряда s. Возвращает dict: x (лог, худший сдвиг), dd, wk (худший сдвиг, старты ≥ 365 дн)"""
    k0 = int(np.argmax(np.isfinite(s)))
    if starts is None: starts = [i for i, t in enumerate(M["starts"]) if t - T0 >= k0]
    X, DD, WK = [], [], []
    for k in starts:
        L = []; dds = []; wks = []; a0 = M["starts"][k] - T0
        for lag in (0, 1):
            v, inv, u = mix(base, s, f, lag, k, mode, fee); L.append(np.log(v / inv)); uu = u[a0:]; dds.append(_mdd(uu)); wks.append(es5(weeks(uu)))
        X.append(min(L)); long = N - a0 >= 365; DD.append(max(dds) if long else np.nan); WK.append(min(wks) if long else np.nan)
    X = np.array(X); return {"x": X, "med": float(np.median(X)), "p10": q(X, .1), "dd": float(np.nanmedian(DD)), "wk": float(np.nanmedian(WK)), "starts": starts}


def q(x, p):
    """квантиль как в стенде (c22 PF.q): сортировка и линейная интерполяция"""
    return float(np.quantile(np.asarray(x), p))


def unit(base, s, f, lag=0, mode="hold", k=0): return mix(base, s, f, lag, k, mode)[2]


def years(u, yrs=YRS):
    lg = np.r_[0.0, np.diff(np.log(u))]; return np.array([lg[YEAR == y].sum() for y in yrs])


def syears(s, yrs=YRS):
    lg = np.log1p(np.where(np.isfinite(s), s, 0.0)); return np.array([lg[YEAR == y].sum() for y in yrs])


def own(s, a=None, b=None):
    """сама стратегия: доход в год, просадка (по закрытиям дня), Шарп сверх векселей"""
    a = int(np.argmax(np.isfinite(s))) if a is None else didx(a); b = N if b is None else didx(b)
    x = s[a:b]; u = np.cumprod(1 + x); n = len(x); ex = x - TB[a:b]
    return {"cagr": u[-1] ** (365.25 / n) - 1, "tot": u[-1] - 1, "mdd": _mdd(np.r_[1.0, u]), "vol": x.std() * 365 ** .5, "sh": ex.mean() / max(ex.std(), 1e-12) * 365 ** .5, "n": n,
            "tb": np.prod(1 + TB[a:b]) ** (365.25 / n) - 1}


def pr(o): return f"{o['cagr']:+7.1%} в год, просадка −{o['mdd']:.0%}, вол {o['vol']:.0%}, Шарп {o['sh']:+.2f} (векселя {o['tb']:+.1%})"


class Log:
    def __init__(s, name): s.f = open(SP + name + ".txt", "w")
    def __call__(s, *a):
        t = " ".join(str(x) for x in a); print(t, flush=True); s.f.write(t + "\n"); s.f.flush()
