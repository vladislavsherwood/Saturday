"""SX — отдельная спекулятивная стратегия на коротких графиках (5/15 мин), лонг и шорт, со стопом и без. От combo не зависит.
Данные — те же 5-мин свечи Binance, что у st5 (`st5_lib.load`). Движок `bt2`:
- вход по рынку на открытии i+1+delay или лимитом lim[i] в свече i+1+delay (исполнение только «насквозь»);
- выходы: стоп sl (доля от входа), трейлинг-стоп trail (доля от лучшей цены с момента входа; уровень на свече k считается по лучшей цене до k−1),
  тейк tp (мейкер; в свече лимитного входа не засчитывается), по времени hold, разворот (rev=1: противоположный сигнал закрывает позицию);
- в одной свече стоп раньше тейка; гэп за стоп — по открытию; тейкер 0,045% + проскальзывание, мейкер 0,015%;
- одна позиция на монету.
Периоды как у st5: OLD 2020–2023, DEV2 2024-01…2026-05 (подбор), HOLD 2026-06…11 (только финалисты)."""
import os

import numpy as np
from numba import njit

import st5_lib as S

ALL = S.DEV + S.NEW


@njit(cache=True)
def _bt2(o, h, l, c, sig, mode, lim, tp, sl, trail, hold, delay, fee_in, fee_tp, fee_out, slp, cool, rev):
    n = len(c); out = np.zeros((n // 2 + 1, 6)); m = 0; i = 0; nxt = 0
    while i < n - 2 - delay:
        s = sig[i]
        if s == 0 or i < nxt:
            i += 1; continue
        j = i + 1 + delay
        if mode == 0:
            px = o[j] * (1 + s * slp)
        else:
            L = lim[i]
            if s > 0 and l[j] < L * (1 - 1e-4): px = o[j] if o[j] < L else L
            elif s < 0 and h[j] > L * (1 + 1e-4): px = o[j] if o[j] > L else L
            else:
                i += 1; continue
        T = px * (1 + s * tp[i]) if tp[i] > 0 else -1.0
        St = px * (1 - s * sl[i]) if sl[i] > 0 else -1.0
        tr = trail[i]; best = px
        ex = -1.0; k = j; fe = fee_out; why = 0
        while k < n:
            first = (k == j)
            stop = St
            if tr > 0:
                ts = best * (1 - s * tr)
                if stop < 0 or (s > 0 and ts > stop) or (s < 0 and ts < stop): stop = ts
            if stop > 0:
                if s > 0 and l[k] <= stop:
                    ex = stop if (first or o[k] > stop) else o[k]; ex *= (1 - slp); why = 1; break
                if s < 0 and h[k] >= stop:
                    ex = stop if (first or o[k] < stop) else o[k]; ex *= (1 + slp); why = 1; break
            if T > 0 and not (first and mode == 1):
                if s > 0 and h[k] > T * (1 + 1e-4):
                    ex = T; fe = fee_tp; why = 2; break
                if s < 0 and l[k] < T * (1 - 1e-4):
                    ex = T; fe = fee_tp; why = 2; break
            if k - j + 1 >= hold:
                ex = c[k] * (1 - s * slp); why = 3; break
            if rev == 1 and k > j and sig[k] == -s:
                ex = c[k] * (1 - s * slp); why = 4; break
            if s > 0: best = max(best, h[k])
            else: best = min(best, l[k])
            k += 1
        if ex < 0:   # данные кончились — закрываем по последнему закрытию
            k = n - 1; ex = c[k] * (1 - s * slp); why = 5
        r = s * (ex / px - 1) - fee_in - fe
        out[m, 0] = i; out[m, 1] = j; out[m, 2] = k; out[m, 3] = s; out[m, 4] = r; out[m, 5] = why; m += 1
        nxt = k + cool; i = k if rev == 1 and why == 4 else k + 1
    return out[:m]


def bt2(d, sig, tp=0.0, sl=0.0, trail=0.0, hold=288, delay=0, limit=None, cool=0, rev=0, xslip=0.0):
    n = len(d["c"]); a = lambda x: np.nan_to_num(np.broadcast_to(np.asarray(x, float), (n,)).copy())  # noqa: E731
    s = S.slip(d["sym"]) + xslip; mode = 0 if limit is None else 1
    lim = a(0.0) if limit is None else np.nan_to_num(np.asarray(limit, float))
    return _bt2(d["o"], d["h"], d["l"], d["c"], np.nan_to_num(np.asarray(sig, float)), mode, lim, a(tp), a(sl), a(trail), int(hold), int(delay),
                S.TAKER if mode == 0 else S.MAKER, S.MAKER, S.TAKER, s, int(cool), int(rev))


def trades(mk, period, coins=ALL, tf=5, **kw):
    """худший из задержек 0/1 внутри периода; сделки (монета, день, доход, t_in, t_out, сторона, причина выхода)"""
    T = []
    for s in coins:
        if not os.path.exists(os.path.join(S.DIR, f"{s}.npz")): continue
        d = S.load(s, tf); sig, ex = mk(d)
        best = None
        for dl in (0, 1):
            tr = bt2(d, sig, delay=dl, **{**kw, **ex})
            if len(tr):
                t = d["t"][tr[:, 1].astype(int)]; tr = tr[(t >= period[0]) & (t < period[1])]
            v = np.log1p(np.maximum(tr[:, 4], -0.99)).sum() if len(tr) else 0.0
            if best is None or v < best[0]: best = (v, tr)
        for a in best[1]:
            T.append((s, int(d["t"][int(a[1])] // 86400000), a[4], int(d["t"][int(a[1])]), int(d["t"][int(a[2])]), int(a[3]), int(a[5])))
    return T


def summ(nm, T, show=True):
    if not T:
        if show: print(f"{nm:66s} нет сделок")
        return None
    r = np.maximum(np.array([t[2] for t in T]), -0.99); day = np.array([t[1] for t in T]); side = np.array([t[5] for t in T])
    yr = (day * 86400 // 31557600 + 1970).astype(int); lg = np.log1p(r)
    ds = {}
    for dd, x in zip(day, lg): ds[dd] = ds.get(dd, 0) + x
    tot = lg.sum(); ex10 = tot - sum(sorted(ds.values(), reverse=True)[:10])
    cs = {}
    for t, x in zip(T, lg): cs[t[0]] = cs.get(t[0], 0) + x
    g = r[r > 0].sum(); b = -r[r < 0].sum()
    ys = " ".join(f"{y % 100}:{lg[yr == y].sum():+.1f}" for y in sorted(set(yr)))
    L = side > 0
    sd = f"L {L.sum()}/{lg[L].sum():+.1f} S {(~L).sum()}/{lg[~L].sum():+.1f}"
    o = {"n": len(r), "sum": tot, "avg": r.mean() * 1e4, "win": (r > 0).mean(), "pf": g / max(b, 1e-9), "ex10": ex10, "pos": sum(v > 0 for v in cs.values()), "nc": len(cs),
         "worst": r.min(), "years": {int(y): float(lg[yr == y].sum()) for y in set(yr)}}
    if show:
        print(f"{nm:66s} n {len(r):5d} Σ {tot:+6.2f} ср {o['avg']:+6.1f} + {o['win']:.0%} PF {o['pf']:4.2f} без10 {ex10:+6.2f} | {ys} | мон {o['pos']}/{o['nc']} | худш {o['worst'] * 100:+.0f}% | {sd}")
    return o


def port(T, f=0.1, lev_cap=1.0):
    """капитал 1; сделка берёт f капитала (номинал), сумма номиналов ≤ lev_cap × капитал; одна позиция на монету.
    Итог, доходность в год, худшая просадка по закрытым сделкам, число взятых сделок."""
    ev = sorted(T, key=lambda x: x[3]); eq = 1.0; busy = []; peak = 1.0; mdd = 0.0; taken = 0
    for t in ev:
        s, t0, t1, r = t[0], t[3], t[4], max(t[2], -1.0)
        for b in [b for b in busy if b[0] <= t0]:
            eq += b[1] * b[2]; busy.remove(b); peak = max(peak, eq); mdd = max(mdd, 1 - eq / peak)
        if eq <= 0: return 0.0, -1.0, 1.0, taken
        used = sum(b[1] for b in busy)
        if used + f * eq <= lev_cap * eq + 1e-12 and all(b[3] != s for b in busy):
            busy.append((t1, f * eq, r, s)); taken += 1
    for b in sorted(busy): eq += b[1] * b[2]; peak = max(peak, eq); mdd = max(mdd, 1 - eq / peak)
    yrs = (ev[-1][4] - ev[0][3]) / 86400000 / 365.25 if ev else 1
    return eq, (max(eq, 1e-9)) ** (1 / max(yrs, 0.1)) - 1, mdd, taken
