"""c35: движок «сильные против слабых» — ОДИН счёт, H частей (по умолчанию 7: каждый день перебирается одна), часовые максимумы/минимумы, фандинг по часам начисления и цене в этот час,
ликвидации (общая маржа / изолированная), стоп на шорт, снятие с торгов, издержки по обороту. Данные — c35_data.py. Метод — research/c35_journal.md.
targets(**k) → TG[день решения, монета] (сумма модулей = 1); sim(TG, ...) → dict: r (дневной доход), разложение, вклад по монетам."""
import datetime as dt
import functools
import os

import numpy as np
from numba import njit

import c29_lib as L

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c35/"
Z = np.load(SP + "day.npz"); SY0 = [str(s) for s in Z["syms"]]; A0 = Z["a"]; D0 = dt.date(2019, 9, 1); ND = len(A0); E0 = (D0 - dt.date(1970, 1, 1)).days
DAY = [D0 + dt.timedelta(days=i) for i in range(ND)]; DS = np.array([d.isoformat() for d in DAY]); YEAR = np.array([d.year for d in DAY])
TB = L.TB[(D0 - L.DATES[0]).days:][:ND]
NOT_COIN = {s + "USDT" for s in """USDC BUSD TUSD FDUSD USDP USDE USD1 BTCDOM DEFI FOOTBALL BLUEBIRD ALL XAU XAG XPT XPD PAXG XAUT TSLA EUR AMD BZ CL CRCL DRAM EWY GOOGL INTC KORU MRVL MSTR MU MUU NBIS NVDA QQQ SAMSUNG SKHYNIX SKHY SNDK SNXX SOXL SOXS SPCX SPY TQQQ COIN HOOD AMZN AAPL META MSFT PLTR AVGO NATGAS COPPER ANTHROPIC OPENAI ZHONGJI""".split()}


def _load():
    live = np.isfinite(A0[:, :, 3]) & (np.nan_to_num(A0[:, :, 4]) > 0); q = np.nan_to_num(A0[:, :, 4]); c = A0[:, :, 3].copy(); c[~live] = np.nan
    # токены акций/фондов/металлов: в выходные почти не двигаются (классификация актива, не доходности)
    r = np.abs(np.diff(np.log(c), axis=0)); wd = np.array([d.weekday() for d in DAY[1:]]); bad = []
    for j, s in enumerate(SY0):
        a, b = r[np.isin(wd, (5, 6)), j], r[np.isin(wd, (1, 2, 3)), j]; a, b = a[np.isfinite(a)], b[np.isfinite(b)]
        if len(a) >= 6 and len(b) >= 9 and np.median(a) < .35 * np.median(b): bad.append(s)
    return live, q, c, bad


LIVE0, Q0, C0, WEEKEND = _load(); q30 = np.vstack([Q0[max(0, i - 29):i + 1].mean(0) for i in range(ND)]); AGE0 = np.cumsum(LIVE0, 0)
OK0 = np.array([s not in NOT_COIN and s not in WEEKEND for s in SY0])


def rank_uni(i, n, live=LIVE0, age=AGE0, q=q30, ok=OK0, amin=90):
    j = np.where(ok & live[i] & (age[i] >= amin) & (q[i] > 0))[0]; return j[np.argsort(-q[i, j], kind="stable")[:n]]


@functools.lru_cache(1)
def _sub():
    s = set()
    for i in range(80, ND): s.update(rank_uni(i, 100).tolist())
    s.add(SY0.index("BTCUSDT")); return np.array(sorted(s))


J = _sub(); SY = [SY0[j] for j in J]; K = len(J); IX = {s: k for k, s in enumerate(SY)}; BT = IX["BTCUSDT"]
LIVE = LIVE0[:, J]; Q30 = q30[:, J]; AGE = AGE0[:, J]; OK = OK0[J]; C = C0[:, J]; OHL = A0[:, J, :3]


def _ff(c):
    c = c.copy()
    for i in range(1, len(c)): m = ~np.isfinite(c[i]); c[i, m] = c[i - 1, m]
    return c


CF = _ff(C); R = np.vstack([np.zeros(K), np.nan_to_num(CF[1:] / CF[:-1] - 1)]); LR = np.where(np.vstack([np.zeros((1, K), bool), LIVE[1:] & LIVE[:-1]]), np.log1p(R), np.nan)


def _hours():
    """Hh/Hl[день, час, монета] — максимум/минимум часа к закрытию прошлых суток; FE[день, монета] — сумма ставка × (цена в час выплаты / закрытие прошлых суток)"""
    p = SP + "hourly.npz"
    if os.path.exists(p): z = np.load(p); return z["h"], z["l"], z["fe"], z["f"]
    H = np.ones((ND, 24, K), np.float32); Lo = np.ones((ND, 24, K), np.float32); PC = np.ones((ND, 24, K), np.float32); miss = []
    for k, s in enumerate(SY):
        base = np.r_[np.nan, CF[:-1, k]]; rh = np.nan_to_num(np.where(LIVE[:, k], OHL[:, k, 1] / base, 1), nan=1); rl = np.nan_to_num(np.where(LIVE[:, k], OHL[:, k, 2] / base, 1), nan=1)
        H[:, :, k] = rh[:, None]; Lo[:, :, k] = rl[:, None]; PC[:, :, k] = np.nan_to_num(1 + R[:, k], nan=1)[:, None]          # нет часов — дневные крайности весь день (хуже правды)
        q = SP + f"hour/{s}.npz"
        if not os.path.exists(q): miss.append(s); continue
        z = np.load(q); t = z["t"] - E0 * 24; a = z["a"]; m = (t >= 24) & (t < ND * 24); t, a = t[m], a[m]; i, h = t // 24, t % 24; b = base[i]; g = np.isfinite(b) & (b > 0) & LIVE[i, k]; i, h, a, b = i[g], h[g], a[g], b[g]
        H[i, h, k] = a[:, 0] / b; Lo[i, h, k] = a[:, 1] / b; PC[i, h, k] = a[:, 2] / b
    z = np.load(SP + "fund.npz"); inv = {int(j): k for k, j in enumerate(J)}; FE = np.zeros((ND, K)); F = np.zeros((ND, K))
    for j, t, r in zip(z["ej"], z["et"], z["er"]):
        k = inv.get(int(j))
        if k is None: continue
        u = int(t) - 1 - E0 * 24; i, h = u // 24, u % 24                                       # начислено в конце часа u
        if 0 < i < ND: FE[i, k] += r * PC[i, h, k]; F[i, k] += r
    d = np.load(SP + "prem.npz")["p"][:, J]; i0 = ND - 21; FE[i0:] = F[i0:] = np.nan_to_num(d[i0:])
    np.savez(p, h=H, l=Lo, fe=FE, f=F); print("нет часов:", miss); return H, Lo, FE, F


HH, HL, FE, FR = _hours()
TIER = np.select([Q30 > 1e9, Q30 > 2e8, Q30 > 5e7], [5e-4, 7e-4, 12e-4], 25e-4); COST = 0.00045 + TIER


# ---------- сигналы ----------
def score(kind="ret", look=28, skip=0):
    """сила монеты на закрытие дня i, матрица [ND, K]; больше = сильнее"""
    S = np.full((ND, K), np.nan); lp = np.log(CF); b = LR[:, BT]
    if kind == "ret": S[look:] = lp[look:] - lp[:-look]
    elif kind == "skip": S[look:] = lp[look - skip:ND - skip] - lp[:-look]
    elif kind == "fund": c = np.cumsum(FR, 0); S[7:] = -(c[7:] - c[:-7])
    else:
        for i in range(look, ND):
            X = LR[i - look + 1:i + 1]; bb = b[i - look + 1:i + 1]; n = np.isfinite(X).sum(0); n = np.where(n >= .7 * look, n, np.nan); sd = np.nanstd(X, 0) + 1e-9
            if kind == "sig": S[i] = np.nansum(X, 0) / (sd * n ** .5); continue
            if kind == "lowvol": S[i] = -sd; continue
            bc = bb - np.nanmean(bb); be = np.nansum((X - np.nanmean(X, 0)) * bc[:, None], 0) / np.nansum(bc ** 2); E = X - be * bb[:, None]
            if kind == "resid": S[i] = np.nansum(E, 0)
            elif kind == "residsig": S[i] = np.nansum(E, 0) / ((np.nanstd(E, 0) + 1e-9) * n ** .5)
            elif kind in ("red", "green"): t = np.nanquantile(bb, 1 / 3 if kind == "red" else 2 / 3); m = bb <= t if kind == "red" else bb >= t; S[i] = np.nanmean(E[m], 0) if m.any() else np.nan
        S[:, BT] = np.where(kind in ("resid", "residsig", "red", "green"), 0.0, S[:, BT])
    return S


@functools.lru_cache(4)
def beta(look=60):
    B = np.full((ND, K), 1.0); b = LR[:, BT]
    for i in range(look, ND):
        X = LR[i - look + 1:i + 1]; bb = b[i - look + 1:i + 1]; bc = bb - np.nanmean(bb); v = np.nansum((X - np.nanmean(X, 0)) * bc[:, None], 0) / np.nansum(bc ** 2); B[i] = np.clip(np.where(np.isfinite(v), .5 * v + .5, 1), .2, 3)
    return B


@functools.lru_cache(4)
def vol(look=30): return np.vstack([np.full((6, K), np.nan)] + [np.nanstd(LR[max(1, i - look + 1):i + 1], 0)[None] for i in range(6, ND)])


def uni(i, n=30, amin=90, ok=None, listed=None):
    m = (OK if ok is None else ok) & LIVE[i] & (AGE[i] >= amin) & (Q30[i] > 0)
    if listed is not None: m = m & listed[i]
    j = np.where(m)[0]; return j[np.argsort(-Q30[i, j], kind="stable")[:n]]


def targets(S=None, n=30, m=6, ms=None, H=7, weight="eq", neutral="usd", buf=0, fs=None, fl=None, amin=90, ok=None, listed=None, side=0, hedge=None, rng=None, volgrp=0, drops=()):
    """решение на закрытие дня i. fs/fl — не открывать шорт/лонг, если платишь больше x в сутки (среднее 7 дн); side ±1 — одна сторона, hedge 'btc'/'basket';
    rng — плацебо: ранги переставлены между монетами (volgrp групп похожей волатильности)"""
    S = score() if S is None else S; ms = m if ms is None else ms; TG = np.zeros((ND, K)); has = np.zeros(ND, bool); prev = [None] * H
    ok = OK if ok is None else ok
    if drops: ok = ok.copy(); ok[[IX[d] if isinstance(d, str) else d for d in drops]] = False
    f7 = np.zeros((ND, K)); c = np.cumsum(FR, 0); f7[7:] = (c[7:] - c[:-7]) / 7; B = beta() if neutral == "beta" else None; V = vol() if weight == "iv" or volgrp else None
    for i in range(90, ND):
        j = uni(i, n, amin, ok, listed); s = S[i, j]; g = np.isfinite(s); j, s = j[g], s[g]
        if len(j) < m + ms: continue
        if rng is not None:
            if volgrp:
                o = np.argsort(np.nan_to_num(V[i, j], nan=9)); s2 = s.copy()
                for part in np.array_split(o, volgrp): s2[part] = s[rng.permutation(part)]
                s = s2
            else: s = s[rng.permutation(len(s))]
        o = j[np.argsort(s, kind="stable")]; lo, sh = list(o[::-1]), list(o)
        if fl is not None: lo = [a for a in lo if f7[i, a] <= fl]
        if fs is not None: sh = [a for a in sh if -f7[i, a] <= fs]
        if buf and prev[i % H] is not None:
            pl, ps = prev[i % H]; kl = [a for a in lo[:m + buf] if a in pl][:m]; ks = [a for a in sh[:ms + buf] if a in ps][:ms]; lo = kl + [a for a in lo if a not in kl]; sh = ks + [a for a in sh if a not in ks]
        lo, sh = lo[:m], [a for a in sh[:ms] if a not in lo[:m]]
        if not lo or not sh: continue
        prev[i % H] = (set(lo), set(sh)); has[i] = True
        wl, ws = np.ones(len(lo)), np.ones(len(sh))
        if weight == "iv": wl, ws = 1 / np.maximum(V[i, lo], .01), 1 / np.maximum(V[i, sh], .01)
        wl, ws = wl / wl.sum(), ws / ws.sum(); a = b = .5
        if neutral == "beta": bl, bs = wl @ B[i, lo], ws @ B[i, sh]; a, b = bs / (bl + bs), bl / (bl + bs)
        if side >= 0: TG[i, lo] += a * wl
        if side <= 0: TG[i, sh] -= b * ws
        if side: x = np.zeros(K); x[BT if hedge == "btc" else j] = 1 / (1 if hedge == "btc" else len(j)); TG[i] += -side * .5 * x if hedge else 0
    return TG, has


# ---------- счёт ----------
@njit(cache=True)
def _sim(TG, has, H, lag, lev, R, live, FE, HH, HL, COST, mode, mmr, stop, adl, delist, start):
    """mode 0 — только закрытия дня; 1 — общая маржа; 2 — изолированная (залог = номинал/lev). Возвращает доход дня, разложение [лонг цена, шорт цена, фандинг лонг, фандинг шорт, издержки, ликв./стоп], вклад монет, счётчики"""
    T, K = R.shape; pos = np.zeros((H, K)); ep = np.zeros(K); mg = np.zeros(K); nav = 1.0; out = np.full(T, np.nan); dec = np.zeros((T, 6)); con = np.zeros((T, K), np.float32); on = False
    nl = 0; ns = 0; to = np.zeros(T); low = np.full(T, np.nan); gross = np.zeros(T); xs = np.zeros(K); ruin = -1
    for i in range(start, T):
        v0 = nav; fee = 0.0
        if on:
            net = np.zeros(K)
            for h in range(H):
                for j in range(K): net[j] += pos[h, j]
            act = np.where(net != 0)[0]; worst = nav; gone = np.zeros(K, np.bool_)
            if mode > 0 or stop > 0:
                for h in range(24):
                    e = nav; mm = 0.0
                    for j in act:
                        if gone[j]: e += con[i, j] * v0; continue
                        x = HL[i, h, j] if net[j] > 0 else HH[i, h, j]; pnl = net[j] * (x - 1); e += pnl; mm += abs(net[j]) * x * mmr
                        if mode == 2:                                                      # изолированный залог: цена входа ep в долях вчерашнего закрытия
                            if mg[j] + pnl <= abs(net[j]) * x * mmr:
                                loss = -mg[j]; con[i, j] = loss / v0; dec[i, 5] += loss / v0; gone[j] = True; nl += 1; e += loss - pnl; continue
                        if stop > 0 and net[j] < 0 and x >= ep[j] * (1 + stop):
                            px = max(ep[j] * (1 + stop), HL[i, h, j]) * 1.01; loss = net[j] * (px - 1); con[i, j] = loss / v0; dec[i, 5] += loss / v0; fee += abs(net[j]) * px * COST[i, j]; gone[j] = True; ns += 1
                    if e < worst: worst = e
                    if mode == 1 and e <= mm:
                        ruin = i; out[i] = -1.0; dec[i, 5] = -1.0; low[i] = 0.0; return out, dec, con, to, low, gross, nl, ns, ruin
            low[i] = worst / v0
            for j in act:
                n0 = net[j]
                if gone[j]:
                    nav += con[i, j] * v0
                    for h in range(H): pos[h, j] = 0
                    ep[j] = 0; mg[j] = 0; continue
                r = R[i, j]
                if adl > 0 and n0 < 0 and r < -adl: r = -adl                              # принудительное закрытие прибыльного шорта: прибыль сверх adl не получена
                p = n0 * r; f = -n0 * FE[i, j]; nav += p + f; con[i, j] = (p + f) / v0; mg[j] += p + f; ep[j] = ep[j] / (1 + r) if r > -1 else 0
                if n0 > 0: dec[i, 0] += p / v0; dec[i, 2] += f / v0
                else: dec[i, 1] += p / v0; dec[i, 3] += f / v0
                for h in range(H): pos[h, j] *= 1 + r
                if not live[i, j] or (i + 1 < T and not live[i + 1, j]):
                    fee += abs(n0) * (1 + r) * delist
                    for h in range(H): pos[h, j] = 0
                    ep[j] = 0; mg[j] = 0
        d = i - 1 - lag
        if d >= 0 and has[d] and nav > 0:
            on = True; h = d % H
            for j in range(K):
                t = TG[d, j] * nav * lev / H if live[i, j] and (i + 1 >= T or live[i + 1, j]) else 0.0; x = t - pos[h, j]
                if x == 0: continue
                n0 = 0.0
                for q in range(H): n0 += pos[q, j]
                n1 = n0 + x; fee += abs(x) * COST[i, j]; to[i] += abs(x) / nav; con[i, j] -= abs(x) * COST[i, j] / v0
                if n0 == 0 or n0 * n1 <= 0: ep[j] = 1.0; mg[j] = abs(n1) / lev
                elif abs(n1) > abs(n0): ep[j] = (abs(n0) * ep[j] + abs(x)) / abs(n1); mg[j] += abs(x) / lev
                else: mg[j] *= abs(n1) / abs(n0)
                if n1 == 0: ep[j] = 0; mg[j] = 0
                pos[h, j] = t
        nav -= fee; dec[i, 4] = -fee / v0
        if nav <= 0: ruin = i; out[i] = -1.0; return out, dec, con, to, low, gross, nl, ns, ruin
        if on:
            if v0 > 0 and i > 0: out[i] = nav / v0 - 1
            g = 0.0
            for j in range(K):
                s = 0.0
                for h in range(H): s += pos[h, j]
                g += abs(s)
            gross[i] = g / nav
    return out, dec, con, to, low, gross, nl, ns, ruin


START = int(np.where(DS == "2020-06-20")[0][0])                                              # 10 дней разгона, счёт меряется с 2020-07-01


def sim(TG, has, H=7, lag=0, lev=1.0, mode=1, mmr=.05, stop=0.0, adl=0.0, delist=.01, cost=None, fe=None, start=START, r=None):
    o = _sim(TG, has, H, lag, float(lev), R if r is None else r, LIVE, FE if fe is None else fe, HH, HL, COST if cost is None else cost, mode, mmr, stop, adl, delist, start)
    return dict(zip(("r", "dec", "con", "to", "low", "gross", "nl", "ns", "ruin"), o))


def di(s): return int(np.where(DS == s)[0][0])


A_, T_, B_ = di("2020-07-01"), di("2024-01-01"), ND; YRS = range(2020, 2027)


def st(r, a=A_, b=B_, low=None):
    x = np.nan_to_num(r[a:b]); u = np.cumprod(1 + x); n = len(x); pk = np.maximum.accumulate(np.r_[1., u])
    dd = (np.r_[1., u] / pk).min() if low is None else min((np.r_[1., u] / pk).min(), (np.r_[1., u][:-1] * np.nan_to_num(low[a:b], nan=1) / pk[:-1]).min())
    ex = x - TB[a:b]; w = np.array([np.prod(1 + x[k:k + 7]) - 1 for k in range(0, n - 6)]); return dict(g=(max(u[-1], 1e-12)) ** (365.25 / n) - 1, dd=1 - dd, sh=ex.mean() / max(ex.std(), 1e-12) * 365 ** .5, wd=x.min(), ww=w.min(), tb=np.prod(1 + TB[a:b]) ** (365.25 / n) - 1)


def yrs(r): lx = np.log1p(np.maximum(np.nan_to_num(r), -.999999)); return np.array([lx[(YEAR == y) & (np.arange(ND) >= A_)].sum() for y in YRS])


class Log:
    def __init__(s, nm): s.f = open(SP + nm + ".txt", "w")
    def __call__(s, *a): t = " ".join(map(str, a)); print(t, flush=True); s.f.write(t + "\n"); s.f.flush()


def line(o, tune_only=False):
    t = st(o["r"], A_, T_, o["low"]); y = yrs(o["r"]); s = f"подбор {t['g']:+7.1%} −{t['dd']:.0%} Ш {t['sh']:+.2f}"
    if tune_only: return s + " | " + " ".join(f"{x:+.2f}" for x in y[:4])
    v = st(o["r"], T_, B_, o["low"]); a = st(o["r"], low=o["low"]); return f"всё {a['g']:+7.1%} −{a['dd']:.0%} Ш {a['sh']:+.2f} | {s} | проверка {v['g']:+7.1%} −{v['dd']:.0%} Ш {v['sh']:+.2f} | " + " ".join(f"{x:+.2f}" for x in y)
