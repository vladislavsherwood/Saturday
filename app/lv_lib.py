"""LV — торговля на больших плечах поверх коротких сигналов (SX и новые). Стенд плеча и портфеля.

Модель Hyperliquid (документация gitbook, раздел Trading → Margining / Liquidations / Margin tiers / Funding, проверено 2026-12-02):
- поддерживающая маржа (MMR) = половина начальной при максимальном плече монеты: mmr = 1 / (2·maxLev); maxLev — из /info meta (HL_MAXLEV);
- изолированная маржа: ликвидация, когда маржа + PnL < mmr·номинал. Цена ликвидации лонга = вход·(1 − 1/L)/(1 − mmr), шорта = вход·(1 + 1/L)/(1 + mmr);
- кросс-маржа: ликвидация всего счёта, когда стоимость счёта < Σ mmr·номинал;
- ликвидация считается по МИНИМУМУ (лонг) / МАКСИМУМУ (шорт) 5-мин свечи Binance (последняя цена). Марк Hyperliquid — медиана цен CEX и стакана HL,
  он обычно мельче фитиля одной биржи → оценка консервативная. 1-мин свечи не нужны: минимум 5-мин свечи = минимум её 1-мин свечей;
  внутри свечи порядок неизвестен — если задеты и ликвидация, и тейк, считаем ликвидацию;
- последствия ликвидации (консервативно): изолированная — потеря ВСЕЙ маржи позиции; кросс — разорение счёта (капитал → 0);
- фандинг — каждый час, 1/8 восьмичасовой ставки; история — Binance (ставка / длина интервала в часах), лонг платит при ставке > 0;
- комиссии от номинала: тейкер 0,045%, мейкер 0,015%; проскальзывание тейкера 1 б.п. BTC/ETH, 3 б.п. остальные, + xslip (стресс +10/+30 б.п.).
Периоды как у st5/SX: OLD 2020–2023, DEV2 2024-01…2026-05 (подбор), HOLD 2026-06…11 (проверка финалистов; для LC1/WL уже частично просмотрен)."""
import os
import pickle

import numpy as np
from numba import njit

import st5_lib as S
import sx_lib as X

HERE = os.path.dirname(os.path.abspath(__file__))
LOG = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/lv"
CACHE = os.path.join(S.DIR, "lv_trades")
os.makedirs(CACHE, exist_ok=True); os.makedirs(LOG, exist_ok=True)

# максимальное плечо Hyperliquid по монетам (/info meta, 2026-12-02); первая ступень маржинальной таблицы
HL_MAXLEV = {"BTCUSDT": 40, "ETHUSDT": 25, "SOLUSDT": 20, "XRPUSDT": 20, "DOGEUSDT": 10, "BNBUSDT": 10, "ADAUSDT": 10, "LINKUSDT": 10, "AVAXUSDT": 10,
             "LTCUSDT": 10, "DOTUSDT": 10, "1000PEPEUSDT": 10, "SUIUSDT": 10, "WIFUSDT": 5, "NEARUSDT": 10, "ENAUSDT": 10, "ZECUSDT": 10, "HYPEUSDT": 10,
             "PENGUUSDT": 5, "FARTCOINUSDT": 10, "TRXUSDT": 10, "BCHUSDT": 10,
             # монеты вне подбора (проверка на новых монетах)
             "ARBUSDT": 10, "OPUSDT": 5, "APTUSDT": 10, "INJUSDT": 5, "TIAUSDT": 5, "SEIUSDT": 5, "AAVEUSDT": 10, "UNIUSDT": 10, "ATOMUSDT": 5,
             "FILUSDT": 5, "ETCUSDT": 5, "WLDUSDT": 10, "LDOUSDT": 5, "CRVUSDT": 10, "JUPUSDT": 10, "ONDOUSDT": 10, "TAOUSDT": 5, "1000SHIBUSDT": 10,
             "1000BONKUSDT": 10, "RENDERUSDT": 5, "FETUSDT": 5, "STXUSDT": 5, "TRUMPUSDT": 10, "VIRTUALUSDT": 5, "KAITOUSDT": 5, "BERAUSDT": 5}
ALL = X.ALL


def maxlev(s): return HL_MAXLEV.get(s, 3)
def mmr(s): return 1.0 / (2 * maxlev(s))


def liq_dist(L, m, side=1):
    """доля движения против позиции до ликвидации изолированной позиции с плечом L (mmr = m)"""
    return (1.0 / L - m) / (1.0 - m) if side > 0 else (1.0 / L - m) / (1.0 + m)


def fund_cum(d):
    """накопленный фандинг на 1 номинала лонга по 5-мин свечам: ставка Binance / длина интервала (ч) / 12 на свечу"""
    p = os.path.join(S.DIR, f"{d['sym']}_fund.npz")
    if not os.path.exists(p): return np.zeros(len(d["t"]) + 1)
    f = np.load(p); ft = f["t"]; fr = f["r"]
    iv = np.r_[8.0, np.clip(np.diff(ft) / 3600000.0, 1, 8)]          # длина интервала, ч
    j = np.searchsorted(ft, d["t"], side="right") - 1; ok = j >= 0; jj = np.maximum(j, 0)
    jn = np.minimum(jj + 1, len(ft) - 1); ivn = np.where(jn > jj, iv[jn], iv[jj])
    per = np.where(ok, fr[jj] / ivn / (60 / d["tf"]), 0.0)
    return np.r_[0.0, np.cumsum(per)]


def _px_in(d, mode, a, slp, lim):
    j = int(a[1]); s = int(a[3])
    if mode == 0: return d["o"][j] * (1 + s * slp)
    L = lim[int(a[0])]; o = d["o"][j]
    return o if ((s > 0 and o < L) or (s < 0 and o > L)) else L


def gen(mk, period, coins=ALL, tf=5, name=None, delays=(0, 1), **kw):
    """сделки сигнала mk (как sx_lib.trades: худший из задержек 0/1 по монете внутри периода) + путь цены от входа до выхода.
    Возвращает dict массивов: sym, t_in, t_out, side, r (чистый доход на номинал после комиссий, без фандинга), why, fund (фандинг на номинал за удержание, + = платим),
    off/ln — смещение пути; пути O/H/Lo/C — цены свечей / цена входа."""
    if name:
        fp = os.path.join(CACHE, f"{name}_{period[0]}_{period[1]}_{tf}_{len(coins)}.pkl")
        if os.path.exists(fp): return pickle.load(open(fp, "rb"))
    rows = []; PO = []; PH = []; PL = []; PC = []; off = 0
    for s in coins:
        if not os.path.exists(os.path.join(S.DIR, f"{s}.npz")): continue
        d = S.load(s, tf); sig, ex = mk(d); kk = {**kw, **ex}
        best = None
        for dl in delays:
            tr = X.bt2(d, sig, delay=dl, **kk)
            if len(tr):
                t = d["t"][tr[:, 1].astype(int)]; tr = tr[(t >= period[0]) & (t < period[1])]
            v = np.log1p(np.maximum(tr[:, 4], -0.99)).sum() if len(tr) else 0.0
            if best is None or v < best[0]: best = (v, tr)
        tr = best[1]
        if not len(tr): continue
        F = fund_cum(d); mode = 0 if kk.get("limit") is None else 1
        slp = S.slip(s) + kk.get("xslip", 0.0); lim = None if mode == 0 else np.nan_to_num(np.asarray(kk["limit"], float))
        for a in tr:
            j, k, side = int(a[1]), int(a[2]), int(a[3]); px = _px_in(d, mode, a, slp, lim)
            n = k - j + 1
            PO.append(d["o"][j:k + 1] / px); PH.append(d["h"][j:k + 1] / px); PL.append(d["l"][j:k + 1] / px); PC.append(d["c"][j:k + 1] / px)
            if mode == 1: PO[-1][0] = 1.0   # лимитный вход: «открытие» пути = цена входа
            fu = side * (F[k + 1] - F[j])
            rows.append((s, int(d["t"][j]), int(d["t"][k]), side, a[4], int(a[5]), fu, off, n, int(a[0])))
            off += n
    if not rows:
        R = None
    else:
        R = {"sym": np.array([r[0] for r in rows]), "t_in": np.array([r[1] for r in rows], np.int64), "t_out": np.array([r[2] for r in rows], np.int64),
             "side": np.array([r[3] for r in rows], np.int64), "r": np.array([r[4] for r in rows]), "why": np.array([r[5] for r in rows], np.int64),
             "fund": np.array([r[6] for r in rows]), "off": np.array([r[7] for r in rows], np.int64), "ln": np.array([r[8] for r in rows], np.int64),
             "i_sig": np.array([r[9] for r in rows], np.int64),
             "O": np.concatenate(PO), "H": np.concatenate(PH), "Lo": np.concatenate(PL), "C": np.concatenate(PC), "tf": tf}
        o = np.argsort(R["t_in"], kind="stable")
        for k in ("sym", "t_in", "t_out", "side", "r", "why", "fund", "off", "ln", "i_sig"): R[k] = R[k][o]
    if name: pickle.dump(R, open(fp, "wb"))
    return R


def cat(*Rs, legs=None):
    """объединить наборы сделок (разные ноги); leg — номер ноги"""
    Rs = [r for r in Rs if r is not None]; out = {"tf": Rs[0]["tf"]}; base = 0
    keys = ("sym", "t_in", "t_out", "side", "r", "why", "fund", "off", "ln", "i_sig")
    for k in keys: out[k] = np.concatenate([r[k] for r in Rs])
    offs = []
    for r in Rs: offs.append(r["off"] + base); base += len(r["O"])
    out["off"] = np.concatenate(offs)
    for k in ("O", "H", "Lo", "C"): out[k] = np.concatenate([r[k] for r in Rs])
    out["leg"] = np.concatenate([np.full(len(r["r"]), i if legs is None else legs[i]) for i, r in enumerate(Rs)])
    o = np.argsort(out["t_in"], kind="stable")
    for k in keys + ("leg",): out[k] = out[k][o]
    return out


def sub(R, mask):
    o = dict(R)
    for k in ("sym", "t_in", "t_out", "side", "r", "why", "fund", "off", "ln", "i_sig", "leg"):
        if k in R: o[k] = R[k][mask]
    return o


def mae(R):
    """худшее движение против позиции от входа до выхода (доля, ≤ 0)"""
    out = np.zeros(len(R["r"]))
    for i in range(len(out)):
        a, n = R["off"][i], R["ln"][i]
        out[i] = (R["Lo"][a:a + n].min() - 1) if R["side"][i] > 0 else (1 - R["H"][a:a + n].max())
    return out


# ---------- портфель с плечом: поминутно (по 5-мин свечам) ----------
@njit(cache=True)
def _port(g0, g1, side, r, fund, off, ln, cid, mm, lmax, w, rest, O, H, Lo, C, G,
          m, L, cap, K, Kr, cross, stop, slp_stop, fee_in, fee_out, wick, ruin_lvl, day_bars):
    """g0/g1 — глобальные номера свечей входа/выхода; G — число свечей периода. m — доля счёта на маржу сделки (× w[i]), L — плечо (≤ lmax[i]),
    cap — потолок суммы номиналов / счёт, K — максимум позиций, cross 1 — кросс-маржа, stop — стоп (доля, 0 — нет), wick — добавка к фитилю (марк хуже).
    Возвращает статистику и дневной ряд стоимости счёта (на закрытии, по худшему минимуму)."""
    n = len(g0); P = 64
    po_i = np.full(P, -1); po_N = np.zeros(P); po_M = np.zeros(P); po_liq = np.zeros(P); po_L = np.zeros(P)
    E = 1.0; peak = 1.0; mdd = 0.0; ruined = 0; nliq = 0; nstop = 0; taken = 0; nxt = 0
    ndays = G // day_bars + 2; dclose = np.full(ndays, np.nan); dlow = np.full(ndays, np.nan)
    maxexp = 0.0; lastAV = 1.0; pnl_l = 0.0; pnl_w = 0.0; ruin_bar = -1
    for b in range(G):
        if ruined: break
        # 1) входы на этой свече (размер — от стоимости счёта на прошлом закрытии)
        while nxt < n and g0[nxt] < b: nxt += 1
        cnt0 = 0; Nsum0 = 0.0
        if nxt < n and g0[nxt] == b:
            for p in range(P):
                if po_i[p] >= 0:
                    Nsum0 += po_N[p]
                    if rest[po_i[p]] == 1: cnt0 += 1
        while nxt < n and g0[nxt] == b:
            i = nxt; nxt += 1
            busy = False; cnt = 0; Nsum = 0.0; Msum = 0.0
            for p in range(P):
                if po_i[p] >= 0:
                    Nsum += po_N[p]; Msum += po_M[p]
                    if rest[po_i[p]] == 0: cnt += 1
                    if cid[po_i[p]] == cid[i]: busy = True
            if w[i] <= 0: continue
            Li = min(L, lmax[i]); AV = lastAV
            if AV <= 0: continue
            Mi = m * w[i] * AV; Ni = Mi * Li
            if rest[i] == 1:
                # лимитка стояла с начала свечи: в общем обвале исполняются все стоящие ордера одновременно — ограничения проверяем по состоянию на начало свечи
                if busy or cnt0 >= Kr or Nsum0 + Ni > cap * AV + 1e-12: continue
                if cross == 0 and Msum + Mi > AV + 1e-12: continue   # изолированная: маржу под ордер нужно выделить заранее
            else:
                if busy or cnt >= K: continue
                if Nsum + Ni > cap * AV + 1e-12: continue
                if Msum + Mi > AV + 1e-12: continue
            for p in range(P):
                if po_i[p] < 0:
                    po_i[p] = i; po_N[p] = Ni; po_M[p] = Mi; po_L[p] = Li
                    po_liq[p] = (1.0 / Li - mm[i]) / (1.0 - mm[i]) if side[i] > 0 else (1.0 / Li - mm[i]) / (1.0 + mm[i])
                    taken += 1; break
        # 2) оценка открытых позиций на свече b
        unl = 0.0; unc = 0.0; mreq = 0.0; expo = 0.0
        for p in range(P):
            i = po_i[p]
            if i < 0: continue
            q = b - g0[i]; a = off[i] + q; s = side[i]
            adv = (Lo[a] - 1.0) if s > 0 else (1.0 - H[a])           # худшее движение на свече
            adv -= wick
            opn = (O[a] - 1.0) * s
            closed = False; res = 0.0
            if stop > 0 and (cross == 1 or stop < po_liq[p]) and adv <= -stop:
                ex = -stop if (q == 0 or opn > -stop) else opn
                if ex <= -po_liq[p] and cross == 0:
                    res = -po_M[p]; nliq += 1
                else:
                    res = po_N[p] * (ex - slp_stop - fee_in - fee_out - fund[i] * (q + 1) / ln[i]); nstop += 1
                closed = True
            elif cross == 0 and adv <= -po_liq[p]:
                res = -po_M[p] - po_N[p] * fee_in; nliq += 1; closed = True
            elif b == g1[i]:
                res = po_N[p] * (r[i] - fund[i]); closed = True
            if closed:
                E += res
                if res > 0: pnl_w += res
                else: pnl_l += res
                po_i[p] = -1
            else:
                unl += po_N[p] * max(adv, -po_liq[p] if cross == 0 else -10.0)
                unc += po_N[p] * (C[a] - 1.0) * s
                mreq += mm[i] * po_N[p] * (1.0 + adv); expo += po_N[p]
        AVlow = E + unl; lastAV = E + unc
        if cross == 1 and expo > 0 and AVlow < mreq:
            ruined = 1; E = 0.0; lastAV = 0.0; AVlow = 0.0; ruin_bar = b
        if AVlow <= ruin_lvl * peak:
            ruined = 1; ruin_bar = b
        if lastAV > peak: peak = lastAV
        dd = 1.0 - AVlow / peak
        if dd > mdd: mdd = dd
        if lastAV > 0 and expo / lastAV > maxexp: maxexp = expo / lastAV
        di = b // day_bars
        dclose[di] = lastAV
        if np.isnan(dlow[di]) or AVlow < dlow[di]: dlow[di] = AVlow
    return E if not ruined else min(E, lastAV), mdd, ruined, nliq, nstop, taken, maxexp, dclose, dlow, pnl_w, pnl_l, ruin_bar


def port(R, period, m=0.1, L=1.0, cap=1.0, K=64, cross=False, stop=0.0, w=None, xslip=0.0, wick=0.0, ruin_lvl=0.1, lev_by_coin=None, nf=None, stop_slip=0.0, rest=None, Kr=64):
    """rest — массив 0/1 «лимитка стояла заранее»: такие сделки в одной свече исполняются все сразу (ограничения — по состоянию на начало свечи, Kr — максимум открытых
    лимитных позиций, при котором лимитки ещё выставлены). K — максимум прочих (рыночных) позиций. По умолчанию rest=None — всё последовательно, как в кругах 2–6 (оптимистично для WL)."""
    """портфель по сделкам R в периоде. L — плечо (число или None = максимальное плечо монеты); lev_by_coin — словарь потолков плеча.
    Возвращает dict: eq, cagr, mdd, ruined, nliq, nstop, taken, n, maxexp, daily (закрытие), dlow."""
    if R is None or not len(R["r"]):
        return {"eq": 1.0, "cagr": 0.0, "mdd": 0.0, "ruined": 0, "nliq": 0, "nstop": 0, "taken": 0, "n": 0, "maxexp": 0.0, "daily": np.ones(1), "dlow": np.ones(1)}
    tfm = R["tf"] * 60000; t0 = period[0]
    g0 = ((R["t_in"] - t0) // tfm).astype(np.int64); g1 = ((R["t_out"] - t0) // tfm).astype(np.int64)
    G = int((period[1] - t0) // tfm) + int(R["ln"].max()) + 2
    syms = sorted(set(R["sym"])); cid = np.array([syms.index(s) for s in R["sym"]], np.int64)
    mm = np.array([mmr(s) for s in R["sym"]])
    lm = np.array([float(lev_by_coin.get(s, maxlev(s)) if lev_by_coin else maxlev(s)) for s in R["sym"]])
    Lx = 1e9 if L is None else float(L)
    ww = np.ones(len(R["r"])) if w is None else np.asarray(w, float)
    if nf is not None:   # задан номинал сделки nf × счёт; маржа = номинал / плечо монеты
        ww = ww * nf / np.minimum(Lx, lm); m = 1.0
    rr = R["r"] - 2 * xslip if xslip else R["r"]
    day_bars = 86400000 // tfm
    rs = np.zeros(len(R["r"]), np.int64) if rest is None else np.asarray(rest, np.int64)
    eq, mdd, ru, nl, ns, tk, mx, dc, dlw, pw, pl, rb = _port(g0, g1, R["side"], rr, R["fund"], R["off"], R["ln"], cid, mm, lm, ww, rs, R["O"], R["H"], R["Lo"], R["C"], G,
                                                     float(m), Lx, float(cap), int(K), int(Kr), int(cross), float(stop), 0.0003 + xslip + stop_slip, S.TAKER, S.TAKER,
                                                     float(wick), float(ruin_lvl), int(day_bars))
    dc = dc[np.isfinite(dc)]; dlw = dlw[np.isfinite(dlw)]
    yrs = (period[1] - period[0]) / 86400000 / 365.25
    cagr = max(eq, 1e-9) ** (1 / yrs) - 1 if not ru else -1.0
    return {"eq": eq, "cagr": cagr, "mdd": mdd, "ruined": ru, "nliq": nl, "nstop": ns, "taken": tk, "n": len(R["r"]), "maxexp": mx, "daily": dc, "dlow": dlw,
            "ruin_day": (rb * tfm + t0) // 86400000 if rb >= 0 else None}


def pline(nm, o):
    ru = " РАЗОРЕНИЕ" if o["ruined"] else ""
    return (f"{nm:58s} ×{o['eq']:8.2f} в год {o['cagr']:+7.0%} просадка −{o['mdd']:4.0%} ликв {o['nliq']:3d} стопов {o['nstop']:3d} "
            f"сделок {o['taken']}/{o['n']} макс.номинал {o['maxexp']:.1f}×{ru}")


def boot_ruin(daily, dlow, years=1.0, nsim=4000, block=5, dd_lim=0.5, ruin=0.9, seed=1):
    """блочный бутстрэп дневных доходностей счёта (блок 5 дней сохраняет кучность): вероятность просадки > dd_lim и разорения (−90%) за years лет"""
    rng = np.random.default_rng(seed)
    d = np.asarray(daily); lw = np.asarray(dlow)
    if len(d) < 30: return np.nan, np.nan, np.nan
    prev = np.r_[1.0, d[:-1]]; ret = d / prev - 1; lowr = lw / prev - 1
    n = len(ret); H = int(365 * years); p_dd = 0; p_ru = 0; meds = []
    for _ in range(nsim):
        eq = 1.0; pk = 1.0; mdd = 0.0; k = 0
        while k < H:
            st = rng.integers(0, n - block)
            for z in range(block):
                lo = eq * (1 + lowr[st + z]); eq *= (1 + ret[st + z]); mdd = max(mdd, 1 - lo / pk); pk = max(pk, eq); k += 1
                if k >= H: break
        p_dd += mdd > dd_lim; p_ru += mdd > ruin; meds.append(eq)
    return p_dd / nsim, p_ru / nsim, float(np.median(meds))


PERIODS = {"DEV2": S.DEV2, "OLD": S.OLD, "HOLD": S.HOLD, "P23": (1640995200000, S.OLD[1])}
