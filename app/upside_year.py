"""«Что стратегия может дать за следующий год»: три варианта (плохой P25 / базовый медиана / хороший P75) по каждой монете и данные для портфеля.

Метод: дни истории с похожим состоянием рынка (BTC на 35–65% ниже рекорда и ниже своей SMA200 — как сейчас; если рынок сменит режим, правило
аналога пересчитается от текущего состояния, см. analog_rule). От каждого такого дня — год стратегии combo7 (план app_combo4, спот, без фитиля):
взнос 1/день с нуля, итог = (позиция + резерв) / вложено − 1, %. Каждый эпизод (год старта) — с равным весом, чтобы 2019–2020 не раздували ожидание.
Монеты без своей истории в похожем рынке (< 3 эпизодов) получают в каждый день медиану зрелых монет того же дня (пометка proxy).
Портфель: для каждого дня-аналога сумма исходов монет по весам (доли пользователя), затем те же три квантиля — так монеты падают и растут вместе.

Запуск: python3 app/upside_year.py <куда.json>  (≈ 1–3 мин). JSON:
{as_of, market: {btc_from_ath_pct, btc_to_sma200, mvrv}, analog_rule, episodes: {год: дней}, days: [дата…], w: [вес дня…],
 coins: {символ: {p25, p50, p75, p10, proxy: bool, v: [исход % по days]}}, portfolio_example: {weights, p25, p50, p75}}
Портфель в приложении: v_portf[d] = Σ w_coin × coins[c].v[d] (веса — доли монет пользователя), квантили 0,25/0,5/0,75 по весам w."""
import json
import os
import sys

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import app_combo4 as C4  # noqa: E402

COINS = [("BTC-USD", "btc"), ("ETH-USD", "alt"), ("SOL-USD", "alt"), ("DOGE-USD", "alt"), ("XRP-USD", "alt"), ("BNB-USD", "alt"), ("PEPE24478-USD", "alt"),
         ("HYPE32196-USD", "alt"), ("ADA-USD", "alt"), ("LINK-USD", "alt"), ("PUMP36507-USD", "alt"), ("ENA-USD", "alt"), ("ZEC-USD", "alt"),
         ("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("LIT39125-USD", "alt"), ("PENGU34466-USD", "alt"), ("FARTCOIN-USD", "alt")]
EXAMPLE = {"ETH-USD": 3, "SOL-USD": 3, "BTC-USD": 2, "XMR-USD": 2, "DOGE-USD": 2, "PEPE24478-USD": 2, "ENA-USD": 2, "ZEC-USD": 2, "PENGU34466-USD": 2,
           "PUMP36507-USD": 2, "LIT39125-USD": 2, "HYPE32196-USD": 2, "USELESS36828-USD": 1, "FARTCOIN-USD": 1}


def year(c, plan, i0, fee=0.001):
    units = cash = inv = 0.0
    for i in range(i0 + 1, i0 + 366):
        p = c[i]; a = plan[i - 1]
        before = cash; cash += 1.0; inv += 1.0
        if not np.isfinite(p) or p <= 0: continue
        if a < 0: x = -a * units * p; units += a * units; cash += x * (1 - fee)
        elif a > 0:
            want = a if a < 1 else 1.0 + (a - 1) * before; x = min(cash, want); units += x * (1 - fee) / p; cash -= x
    return ((units * c[i0 + 365] + cash) / inv - 1) * 100


def wq(v, w, qs):
    o = np.argsort(v); v, w = np.asarray(v, float)[o], np.asarray(w, float)[o]; cw = np.cumsum(w) / w.sum()
    return [round(float(np.interp(q, cw, v)), 1) for q in qs]


def main(out):
    R = C4.compute(COINS, "combo7")
    B = next(iter(R.values()))["B"]; IDX = next(iter(R.values()))["idx"]
    kb = R["BTC-USD"]["k"]; btc = B.C[:, kb]
    ath = np.fmax.accumulate(np.nan_to_num(btc, nan=0)); dd = (1 - btc / np.where(ath > 0, ath, np.nan)) * 100
    s200 = pd.Series(btc).rolling(200).mean().values; mv = B.series("mvrv")[:, kb]
    last = int(np.where(np.isfinite(btc))[0][-1])
    d0, below = float(dd[last]), bool(btc[last] < s200[last])
    lo, hi = max(0.0, d0 - 15), d0 + 15            # окно по глубине от рекорда вокруг текущей
    an = np.where(np.isfinite(dd) & (dd > lo) & (dd < hi) & ((btc < s200) == below))[0]
    an = an[an + 365 <= last]
    ep = {}
    for i in an: ep[int(IDX[i].year)] = ep.get(int(IDX[i].year), 0) + 1
    w = np.array([1.0 / ep[int(IDX[i].year)] for i in an])
    V = {}
    for s, r in R.items():
        c = B.C[:, r["k"]]; ok = np.where(np.isfinite(c))[0]
        if not len(ok): continue
        first = int(ok[0]); V[s] = {int(i): year(c, r["plan"], i) for i in an if i >= first + 60}
    mature = [s for s in V if len({int(IDX[i].year) for i in V[s]}) >= 3]
    proxy = {int(i): float(np.median([V[s][i] for s in mature if i in V[s]])) for i in an}
    coins = {}
    for s in V:
        own = s in mature
        v = [round(V[s][int(i)] if own and int(i) in V[s] else proxy[int(i)], 1) for i in an]
        use = [k for k, i in enumerate(an) if (int(i) in V[s]) or not own]
        if own:
            en = {}
            for k in use: en[int(IDX[an[k]].year)] = en.get(int(IDX[an[k]].year), 0) + 1
            ww = [1.0 / en[int(IDX[an[k]].year)] for k in use]
        else:
            ww = [w[k] for k in use]
        q = wq([v[k] for k in use], ww, [0.10, 0.25, 0.5, 0.75])
        coins[s] = {"p10": q[0], "p25": q[1], "p50": q[2], "p75": q[3], "proxy": not own, "v": v}
    tot = sum(EXAMPLE.values()); pv = np.zeros(len(an))
    for s, u in EXAMPLE.items():
        if s in coins: pv += np.array(coins[s]["v"]) * u / tot
    qp = wq(pv, w, [0.25, 0.5, 0.75])
    snap = {"as_of": str(IDX[last].date()), "market": {"btc_from_ath_pct": round(d0, 1), "btc_to_sma200": round(float(btc[last] / s200[last]), 3), "mvrv": round(float(mv[last]), 3)},
            "analog_rule": f"BTC ниже рекорда на {lo:.0f}–{hi:.0f}% и {'ниже' if below else 'выше'} SMA200; год стратегии combo7 от каждого такого дня; эпизоды (годы) с равным весом",
            "episodes": ep, "days": [str(IDX[i].date()) for i in an], "w": [round(float(x), 6) for x in w], "coins": coins,
            "portfolio_example": {"weights": EXAMPLE, "p25": qp[0], "p50": qp[1], "p75": qp[2]}}
    tmp = out + ".tmp"
    json.dump(snap, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":")); os.replace(tmp, out)
    print(out, round(os.path.getsize(out) / 1024), "КБ;", snap["analog_rule"], "; эпизоды", ep)
    for s, x in sorted(coins.items(), key=lambda t: -t[1]["p50"]):
        print(f"  {s}: {x['p25']:+.0f} / {x['p50']:+.0f} / {x['p75']:+.0f}{' *' if x['proxy'] else ''}")
    print(f"  портфель (пример весов): {qp[0]:+.0f} / {qp[1]:+.0f} / {qp[2]:+.0f}")


if __name__ == "__main__":
    main(sys.argv[1])
