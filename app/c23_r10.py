"""c23 круг 10–11: честная вложенная проверка счёта (отбор признаков и порога без отложенного падения) + 2011; круг 12: «сейчас» — аналоги, удерживалось ли дно, за и против."""
import itertools, json
from c23_ev import *
P = Log("r10"); Z5 = pd.read_pickle(W + "r5.pkl"); A, S = Z5["A"], Z5["S"]; F = [f for f, _, _ in FOLDS]; m0 = zone & ~unk
lf = -np.log(1 - D180.clip(0, .95)); gb = pd.Series(np.nan, index=IDX)
for f in F: i = IDX[m0 & (fold == f)]; dv, tv = dd[i].values, lf[i].values; gb[i] = [tv[np.abs(dv - z) < .05].mean() for z in dv]
gn = gb - lf; A1 = A.shift(1); iF = {f: np.where((m0 & (fold == f)).values)[0] for f in F}; av = A1.values; g = gn.values
def ev(cols, th, fs):
    out = {}
    for f in fs:
        i = iF[f]; x = av[i][:, cols]; n = np.isfinite(x).sum(1); s = np.where(n >= max(3, len(cols) // 2), np.nansum(x, 1) / np.maximum(n, 1), np.nan) >= th; out[f] = (g[i][s].mean() if s.sum() >= 5 else 0.0, int(s.sum()))
    return out
subs = [c for k in (4, 5, 6, 7) for c in itertools.combinations(range(A.shape[1]), k)]; rows = {}
P(f"круг 10: вложенная проверка — {len(subs)} наборов × 3 порога; критерий на обучении: средний + худший выигрыш к той же просадке")
for h in F:
    tr = [f for f in F if f != h]; best = (-9, None)
    for c_ in subs:
        for th in (.45, .55, .65):
            v = np.array([x[0] for x in ev(list(c_), th, tr).values()]); u = v.mean() + .5 * v.min()
            if u > best[0]: best = (u, (c_, th))
    c_, th = best[1]; o = ev(list(c_), th, [h])[h]; rows[h] = o; P(f"  отложено {h}: выигрыш {o[0]:+.3f} (дней {o[1]}), порог {th}, набор: " + "; ".join(A.columns[i].split(":")[0].split(" (")[0][:22] for i in c_))
P("итог: лучше случайного дня той же просадки в", sum(v[0] > 0 for v in rows.values()), "из", len(rows), "падений, среднее", round(np.mean([v[0] for v in rows.values()]), 3))
# --- круг 11: удерживается ли дно? дни как сейчас: просадка ≥ 50%, ≥ N дней без нового минимума года, цена ≤ +15% над минимумом года
P("\nкруг 11: «минимум года был ≥ 14 дн назад, цена ≤ +20% к нему, BTC ≥ 50% ниже максимума» — удержался ли минимум следующие 180 дн")
low365 = c.rolling(365, min_periods=200).min(); sl = X.since_low365; up = c / low365 - 1; hold = pd.Series([c.iloc[i + 1:i + 181].min() >= low365.iloc[i] * .99 for i in range(len(c))], index=IDX)
full = pd.Series(IDX <= END - pd.Timedelta(days=180), index=IDX); cnd = (sl >= 14) & (sl <= 60) & (up <= .20) & (dd >= .5) & full & fold.notna()
E = episodes(IDX[cnd], 30); 
def tab(m, nm): 
    e = episodes(IDX[m], 30); P(f"{nm}: дней {int(m.sum())}, минимум удержался {100*hold[m].mean() if m.sum() else float('nan'):.0f}% дней; эпизоды: " + "; ".join(f"{str(x[0])[:10]} {'удержался' if hold[x[0]] else 'пробит −%.0f%%' % (100*D180[x[0]])}" for x in e))
tab(cnd, "все"); tab(cnd & (S >= .55), "счёт ≥ 0,55"); tab(cnd & (S < .45), "счёт < 0,45"); tab(cnd & (X.days_since_ath > 300), "возраст > 300"); tab(cnd & (X.days_since_ath <= 300), "возраст ≤ 300")
# --- сейчас
P("\nсейчас (данные по 21.12.2026):", {k.split(":")[0].split(" (")[0]: (None if v != v else int(v)) for k, v in A.iloc[-1].items()}, "счёт", round(S.iloc[-1], 2)); P("счёт по дням с 15.11:", " ".join(f"{str(d)[8:10]}.{str(d)[5:7]}={v:.2f}" for d, v in S["2026-11-15":].items()))
K = ["mvrv", "btc_sma200w", "days_since_ath", "rsi_div", "since_low365", "rv10_peak60", "sell_exh", "vol_on_low", "fund30", "drb_fund30", "fund_neg30", "oi_dd30", "dvol", "dvol_vs_max60", "exch_btc30", "netflow30", "hash_ribbon", "hashprice_pct2y", "rloss_exh", "rcap30", "usdt_dom_pct2y", "usdt_sup90", "stab_all30", "usdt_prem_impl7", "cb_premium", "kimchi7", "cme_lev_net", "cme_am_net", "bfx_long30", "y2_d60", "real10", "real10_d60", "dxy60", "vix", "vix_max60", "hyg_ief_dd", "ndx_dd", "ndx_since_low", "lead_ndx", "corr_ndx40", "resid_ndx40", "smh_spx60", "btcd_rng180", "ethbtc_rng180", "alt_btc30", "newlows90_5", "newlows_exh", "newlows_on_btclow", "corr_all30", "fng", "fng30", "fear20_90", "mvrv_eth", "netliq90"]
H = [pd.Timestamp(x) for x in ("2015-01-30", "2018-12-31", "2020-03-28", "2022-07-04", "2022-12-07", "2026-06-22")]
P("\nпризнак: через 16 дн после минимума — 01.2015 / 12.2018 / 03.2020 / 06.2022 (ложное) / 11.2022 / 06.2026 (ложное) | сейчас")
for k in K: P(f"{k:20s} " + " ".join(f"{X[k][t]:9.3g}" for t in H) + f" | {X[k].dropna().iloc[-1]:9.3g}")
P("счёт               ", " ".join(f"{S[t]:9.2f}" for t in H), f"| {S.iloc[-1]:9.2f}")
e = json.load(open(W + "raw/etf_tftc.json"))["days"]; fl = pd.Series([(x["netFlowUsd"] or 0) / x["btcCloseUsd"] for x in e], index=pd.to_datetime([x["date"] for x in e])); r20 = fl.rolling(20).sum(); r5 = fl.rolling(5).sum()
P("ETF, поток 20 торг. дн (BTC): сейчас", round(r20.iloc[-1]), "| минимум за всё время", round(r20.min()), str(r20.idxmin())[:10], "| 5 дн сейчас", round(r5.iloc[-1]), "минимум", round(r5.min()), str(r5.idxmin())[:10]); P("ETF 20 дн у прошлых минимумов: ", {t: round(r20[:t].iloc[-1]) for t in ("2024-08-05", "2025-04-08", "2026-02-06", "2026-06-06", "2026-12-04")}, "через 15 торг. дн:", {t: round(r20[t:].iloc[15]) for t in ("2024-08-05", "2025-04-08", "2026-02-06", "2026-06-06")})
P("бирж. запас BTC (CoinMetrics) по дням декабря, тыс.:", " ".join(f"{x['time'][8:10]}:{float(x['SplyExNtv'])/1e3:.0f}" for x in json.load(open(W + "raw/cm_btc.json"))[-35:]))
