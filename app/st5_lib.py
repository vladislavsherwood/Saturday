"""Стенд коротких графиков (5 мин / 15 мин), перпы, лонг и шорт.

Честность (уроки дневной стратегии):
- решение по закрытию свечи i, вход — по открытию i+1 (+ задержка d свечей; итог — худший из d = 0/1);
- комиссии Hyperliquid (уровень 0): тейкер 0,045%, мейкер 0,015%; проскальзывание тейкера SLIP[sym];
- лимитный вход/тейк исполняется, только если цена прошла уровень насквозь (low < L·(1−1 б.п.)), иначе — не исполнено;
- если в одной свече задеты и тейк, и стоп — считаем стоп; гэп за стоп — исполнение по открытию;
- разработка: 2020–2023 на «монетах разработки»; проверка: 2024-01…2026-11 и «новые» монеты — смотреть только финалистов.
"""
import os

import numpy as np
from numba import njit

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, "cache", "st5")
DEV = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "DOGEUSDT", "XRPUSDT", "BNBUSDT", "ADAUSDT", "LINKUSDT", "AVAXUSDT", "LTCUSDT", "DOTUSDT"]
NEW = ["1000PEPEUSDT", "SUIUSDT", "WIFUSDT", "NEARUSDT", "ENAUSDT", "ZECUSDT", "HYPEUSDT", "PENGUUSDT", "FARTCOINUSDT", "TRXUSDT", "BCHUSDT"]
TAKER, MAKER = 0.00045, 0.00015
SPLIT = 1704067200000  # 2024-01-01 UTC, мс
_C = {}


def slip(s):
    return 0.0001 if s in ("BTCUSDT", "ETHUSDT") else 0.0003


def load(s, tf=5):
    k = (s, tf)
    if k in _C: return _C[k]
    z = np.load(os.path.join(DIR, f"{s}.npz")); d = {x: z[x] for x in z.files}
    if tf != 5:
        m = tf // 5; g = (d["t"] // (tf * 60000))
        idx = np.r_[0, np.nonzero(np.diff(g))[0] + 1]
        d = {"t": d["t"][idx], "o": d["o"][idx], "h": np.maximum.reduceat(d["h"], idx), "l": np.minimum.reduceat(d["l"], idx),
             "c": d["c"][np.r_[idx[1:] - 1, len(d["c"]) - 1]], "v": np.add.reduceat(d["v"], idx), "qv": np.add.reduceat(d["qv"], idx),
             "tb": np.add.reduceat(d["tb"], idx), "n": np.add.reduceat(d["n"], idx)}
    d["sym"] = s; d["tf"] = tf
    fp = os.path.join(DIR, f"{s}_fund.npz")
    if os.path.exists(fp):
        f = np.load(fp); j = np.searchsorted(f["t"], d["t"], side="right") - 1
        d["fund"] = np.where(j >= 0, f["r"][np.maximum(j, 0)], 0.0)
    else:
        d["fund"] = np.zeros(len(d["t"]))
    _C[k] = d
    return d


# ---------- признаки (только прошлое, по закрытию свечи i) ----------
def lr(d):
    c = d["c"]; r = np.zeros(len(c)); r[1:] = np.log(c[1:] / c[:-1]); return r


def roll_mean(x, w):
    cs = np.cumsum(np.r_[0.0, x]); o = np.full(len(x), np.nan); o[w - 1:] = (cs[w:] - cs[:-w]) / w; return o


def roll_std(x, w):
    m = roll_mean(x, w); m2 = roll_mean(x * x, w); return np.sqrt(np.maximum(m2 - m * m, 0))


def ret_k(d, k):
    c = d["c"]; o = np.full(len(c), np.nan); o[k:] = np.log(c[k:] / c[:-k]); return o


def vol_ratio(d, k, w):
    """объём за k свечей к среднему объёму k свечей за прошлые w свечей"""
    v = d["qv"]; a = roll_mean(v, k) ; b = roll_mean(v, w); o = a / b; o[:w] = np.nan; return o


def sell_share(d, k):
    v = roll_mean(d["v"], k); tb = roll_mean(d["tb"], k); return 1 - tb / np.where(v > 0, v, np.nan)


def daily_regime(d):
    """дневной режим монеты (по закрытиям 00:00 UTC, только прошлые сутки): цена к SMA200 дней и просадка от максимума"""
    bars = 288 * 5 // d["tf"]; t = d["t"]; day = t // 86400000
    idx = np.r_[np.nonzero(np.diff(day))[0], len(t) - 1]   # последняя свеча каждого дня
    dc = d["c"][idx]; sma = roll_mean(dc, 200); ath = np.maximum.accumulate(dc)
    # значение дня D действует с первой свечи дня D+1
    j = np.searchsorted(day[idx], day, side="left") - 1
    ok = j >= 0; jj = np.maximum(j, 0)
    s200 = np.where(ok, dc[jj] / sma[jj], np.nan); dd = np.where(ok, dc[jj] / ath[jj] - 1, np.nan)
    return s200, dd


# ---------- движок ----------
@njit(cache=True)
def _bt(o, h, l, c, sig, mode, tp, sl, hold, delay, fee_in, fee_tp, fee_out, slp, cool, lim):
    """sig[i] = +1 лонг / −1 шорт по закрытию i. mode 0 — вход по рынку на открытии i+1+delay; mode 1 — лимит lim[i] (цена) в свече i+1+delay.
    tp, sl — доли (массивы по свече сигнала; ≤0 — нет); hold — максимум свечей. Возвращает сделки: [i_sig, i_in, i_out, side, ret_net]."""
    n = len(c); out = np.zeros((n // 2 + 1, 5)); m = 0; i = 0; nxt = 0
    while i < n - 2 - delay:
        s = sig[i]
        if s == 0 or i < nxt:
            i += 1; continue
        j = i + 1 + delay
        if mode == 0:
            px = o[j] * (1 + s * slp); fi = fee_in
        else:
            L = lim[i]
            if s > 0 and l[j] < L * (1 - 1e-4): px = min(L, o[j]) if o[j] < L else L
            elif s < 0 and h[j] > L * (1 + 1e-4): px = max(L, o[j]) if o[j] > L else L
            else:
                i += 1; continue
            fi = fee_in
        T = px * (1 + s * tp[i]) if tp[i] > 0 else -1.0
        S = px * (1 - s * sl[i]) if sl[i] > 0 else -1.0
        ex = -1.0; k = j; fe = fee_out
        while k < n:
            first = (k == j)
            if S > 0:
                if s > 0 and l[k] <= S:
                    ex = min(S, o[k]) if not first else S; ex *= (1 - slp); fe = fee_out; break
                if s < 0 and h[k] >= S:
                    ex = max(S, o[k]) if not first else S; ex *= (1 + slp); fe = fee_out; break
            if T > 0 and not (first and mode == 1):   # лимитный вход: максимум свечи входа мог быть ДО провала — тейк в ней не засчитываем
                if s > 0 and h[k] > T * (1 + 1e-4):
                    ex = T; fe = fee_tp; break
                if s < 0 and l[k] < T * (1 - 1e-4):
                    ex = T; fe = fee_tp; break
            if k - j + 1 >= hold:
                ex = c[k] * (1 - s * slp); fe = fee_out; break
            k += 1
        if ex < 0:
            break
        r = s * (ex / px - 1) - fi - fe
        out[m, 0] = i; out[m, 1] = j; out[m, 2] = k; out[m, 3] = s; out[m, 4] = r; m += 1
        nxt = k + cool; i = k + 1 if k + 1 > i + 1 else i + 1
    return out[:m]


def bt(d, sig, tp=0.0, sl=0.0, hold=48, delay=0, limit=None, cool=0, tp_maker=True, xslip=0.0):
    n = len(d["c"]); a = lambda x: np.broadcast_to(np.asarray(x, float), (n,)).copy()  # noqa: E731
    s = slip(d["sym"]) + xslip; mode = 0 if limit is None else 1
    fee_in = TAKER if mode == 0 else MAKER; fee_tp = MAKER if tp_maker else TAKER + s
    lim = a(0.0) if limit is None else np.nan_to_num(np.asarray(limit, float))
    return _bt(d["o"], d["h"], d["l"], d["c"], np.nan_to_num(np.asarray(sig, float)).astype(np.float64), mode, a(tp), a(sl), int(hold), int(delay),
               fee_in, fee_tp, TAKER, s if mode == 0 else s, int(cool), lim)


def stats(tr, d, part=None):
    """сводка сделок: part None — всё, 'dev' — до 2024, 'test' — с 2024"""
    if len(tr) and part:
        t = d["t"][tr[:, 1].astype(int)]; tr = tr[(t < SPLIT) if part == "dev" else (t >= SPLIT)]
    if not len(tr): return {"n": 0, "sum": 0.0, "avg": 0.0, "win": 0.0, "pf": 0.0}
    r = tr[:, 4]; g = r[r > 0].sum(); b = -r[r < 0].sum()
    return {"n": len(r), "sum": float(np.log1p(r).sum()), "avg": float(r.mean() * 1e4), "win": float((r > 0).mean()), "pf": float(g / b) if b > 0 else 99.0}


def worst(d, sig, **kw):
    """худший из задержек 0/1 по сумме лог-доходов"""
    a = bt(d, sig, delay=0, **kw); b = bt(d, sig, delay=1, **kw)
    return a if np.log1p(a[:, 4]).sum() <= np.log1p(b[:, 4]).sum() else b


def first(cond):
    cond = np.nan_to_num(cond, nan=0).astype(bool); return cond & ~np.r_[False, cond[:-1]]


def zret(d, k, w=3 * 288):
    """z-доходность за k свечей: лог-доходность / (σ свечи за w свечей × √k)"""
    return ret_k(d, k) / (roll_std(lr(d), w) * np.sqrt(k))


def collect(mk, coins, part=None, tf=5, **kw):
    """сделки по монетам: худший из задержек 0/1 внутри части part ('dev' / 'test' / None). Возвращает список (монета, день, доход)"""
    T = []
    for s in coins:
        if not os.path.exists(os.path.join(DIR, f"{s}.npz")): continue
        d = load(s, tf); sig = mk(d); best = None
        for dl in (0, 1):
            tr = bt(d, sig, delay=dl, **kw)
            if len(tr) and part:
                t = d["t"][tr[:, 1].astype(int)]
                if isinstance(part, tuple): tr = tr[(t >= part[0]) & (t < part[1])]
                else: tr = tr[(t < SPLIT) if part == "dev" else (t >= SPLIT)]
            v = np.log1p(tr[:, 4]).sum() if len(tr) else 0.0
            if best is None or v < best[0]: best = (v, tr)
        tr = best[1]
        T += [(s, int(d["t"][int(a[1])] // 86400000), a[4]) for a in tr]
    return T


def report(name, T, years=(2020, 2021, 2022, 2023, 2024, 2025, 2026)):
    if not T: print(f"{name:58s} нет сделок"); return None
    r = np.array([x[2] for x in T]); day = np.array([x[1] for x in T]); sy = [x[0] for x in T]
    yr = (day * 86400 // 31557600 + 1970).astype(int)
    dsum = {}
    for dd, x in zip(day, r): dsum[dd] = dsum.get(dd, 0) + np.log1p(x)
    tot = float(np.log1p(r).sum()); ex = tot - sum(sorted(dsum.values(), reverse=True)[:10])
    by_y = " ".join(f"{y}:{np.log1p(r[yr == y]).sum():+.2f}" for y in years if (yr == y).any())
    cs = {}
    for c, x in zip(sy, r): cs[c] = cs.get(c, 0) + np.log1p(x)
    pos = sum(v > 0 for v in cs.values()); g = r[r > 0].sum(); b = -r[r < 0].sum()
    print(f"{name:58s} n {len(r):5d} Σ {tot:+6.2f} ср {r.mean() * 1e4:+6.1f} б.п. + {np.mean(r > 0):.0%} PF {g / max(b, 1e-9):5.2f} | без 10 дн {ex:+6.2f} | {by_y} | монет + {pos}/{len(cs)}")
    return {"n": len(r), "sum": tot, "avg": float(r.mean()), "ex10": ex, "pos": pos, "coins": len(cs), "years": {int(y): float(np.log1p(r[yr == y]).sum()) for y in set(yr)}, "bycoin": cs}


# новый раздел периодов (после круга 3): старый 2020–2023, подбор 2024-01 … 2026-05, отложенная проверка 2026-06 … 2026-11
OLD = (1577836800000, 1704067200000)
DEV2 = (1704067200000, 1780272000000)
HOLD = (1780272000000, 1798761600000)
_PLAN = None


def plan_day(d):
    """act дневного плана combo7 за ВЧЕРА для каждой свечи (сегодняшнее решение известно только после закрытия дня)"""
    global _PLAN
    if _PLAN is None:
        import json
        _PLAN = json.load(open(os.path.join(DIR, "plan7.json")))
    P = _PLAN.get(d["sym"])
    if P is None: return np.ones(len(d["t"]))
    import datetime as _dt
    dd = np.array([(_dt.date.fromisoformat(x) - _dt.date(1970, 1, 1)).days for x in P["d"]]); a = np.array([1.0 if x is None else x for x in P["a"]])
    day = d["t"] // 86400000; j = np.searchsorted(dd, day - 1)
    ok = (j < len(dd)) & (dd[np.minimum(j, len(dd) - 1)] == day - 1)
    return np.where(ok, a[np.minimum(j, len(dd) - 1)], 1.0)
