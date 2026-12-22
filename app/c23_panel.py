"""c23: дневная панель признаков дна (research/c23_journal.md). Значение в строке дня d известно к концу суток d UTC (задержки публикации учтены сдвигом);
решение — по строке d, исполнение — по закрытию d+1 (как сдвиг 0 стенда). → scratchpad/c23/panel.pkl {df: признаки, px: BTC c/h/l, meta: группа и описание}"""
import json, os, numpy as np, pandas as pd
W = "/tmp/claude-0/s/340590105700/scratchpad/c23/"; R = W + "raw/"; AD = "/tmp/claude-0/s/340590105700/scratchpad/agent_data/"; DC = "/tmp/claude-0/s/340590105700/scratchpad/c22/dcache/"
IDX = pd.date_range("2011-01-01", "2026-12-21")
E0 = pd.Timestamp("1970-01-01")
J = lambda n: json.load(open(R + n + ".json")) if os.path.exists(R + n + ".json") else None
F, G = {}, {}


def ser(pairs, unit=None, lag=0, ff=0):
    """пары (дата, значение) → ряд по календарю; lag — через сколько суток известно; ff — на сколько дней тянуть последнее"""
    a = [(x, float(y)) for x, y in pairs if y is not None and y == y]
    ix = pd.to_datetime([x for x, _ in a], unit=unit).tz_localize(None).normalize() if unit else pd.to_datetime([str(x)[:10] for x, _ in a])
    s = pd.Series([y for _, y in a], index=ix); s = s[~s.index.duplicated(keep="last")].sort_index(); s.index = s.index + pd.Timedelta(days=lag)
    full = s.reindex(pd.date_range(s.index[0], max(s.index[-1], IDX[-1])))
    return (full.ffill(limit=ff) if ff else full).reindex(IDX)


def add(name, s, grp): F[name] = s; G[name] = grp
def pct(s, w=365, mp=180): return s.rolling(w, min_periods=mp).rank(pct=True)
def rng(s, w): lo, hi = s.rolling(w, min_periods=w // 2).min(), s.rolling(w, min_periods=w // 2).max(); return (s - lo) / (hi - lo)
def ret(s, n): return np.log(s / s.shift(n))
def since_min(s, w): return s.rolling(w, min_periods=w // 2).apply(lambda a: len(a) - 1 - np.nanargmin(a), raw=True)


# ---------- цена BTC ----------
cmb = J("cm_btc"); CM = lambda d, k, lag=0: ser([(x["time"], x.get(k)) for x in d], lag=lag)
yb = J("y_BTC_USD"); Y = lambda n, k=4, ff=5: ser([(r[0], r[k]) for r in J("y_" + n)], unit="s", ff=ff)
bs = J("bitstamp"); bsc, bsh, bsl, bsv = (ser([(r[0], r[k]) for r in bs], unit="s") for k in (4, 2, 3, 5))
yc, yh, yl, yv = (ser([(r[0], r[k]) for r in yb], unit="s") for k in (4, 2, 3, 5))
c = yc.fillna(bsc).fillna(CM(cmb, "PriceUSD")).ffill(limit=2); h = yh.fillna(bsh).fillna(c); l = yl.fillna(bsl).fillna(c)
h = np.maximum(h, c); l = np.minimum(l, c)
pre = CM(cmb, "PriceUSD"); r1 = np.log(c).diff()
ath = c.cummax(); dd = 1 - c / ath
add("dd", -dd, "база"); at = pd.Series(np.where(c >= ath, np.arange(len(c)), np.nan), index=IDX).ffill(); dsa = pd.Series(np.arange(len(c)), index=IDX) - at
add("days_since_ath", dsa, "время")
HV = pd.to_datetime(["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-20"]); add("days_since_halving", pd.Series([min([(d - x).days for x in HV if x <= d] or [np.nan]) for d in IDX], index=IDX, dtype=float), "время")
add("ath_speed", dd / dsa.clip(lower=30) * 100, "время")
for n in (30, 90): add(f"btc_ret{n}", ret(c, n), "цена")
add("btc_sma200", c / c.rolling(200).mean(), "цена"); add("btc_sma200w", c / c.rolling(1400, min_periods=700).mean(), "цена")
rv = lambda n: r1.rolling(n).std() * np.sqrt(365); add("rv30", rv(30), "вола"); add("rv30_365", rv(30) / rv(365), "вола"); add("rv10_peak60", rv(10) / rv(10).rolling(60).max(), "вола")
add("rv_peak90", rv(10).rolling(90).max(), "вола")
u, dn = r1.clip(lower=0).ewm(alpha=1 / 14).mean(), (-r1.clip(upper=0)).ewm(alpha=1 / 14).mean(); rsi = 100 * u / (u + dn); add("rsi14", rsi, "цена")
w7 = np.log(c).diff(7); add("rsi_w", 100 * w7.clip(lower=0).ewm(alpha=1 / 98).mean() / (w7.abs().ewm(alpha=1 / 98).mean()), "цена")
# усталость продаж
lowd = c <= c.rolling(60).min() * 1.0001
add("newlow60_30", lowd.rolling(30).sum(), "усталость"); add("since_low120", since_min(c, 120), "усталость")
add("since_low365", since_min(c, 365), "усталость")
add("rsi_div", rsi - rsi.rolling(60).min() - 100 * (c / c.rolling(60).min() - 1), "усталость")  # RSI выше своего минимума 60 дн, а цена у минимума
neg = (-r1.clip(upper=0)); add("sell_exh", neg.rolling(14).sum() / neg.rolling(14).sum().rolling(90).max(), "усталость")
add("wick7", ((np.minimum(c, c.shift(1)) - l) / (h - l).replace(0, np.nan)).clip(-1, 1).rolling(7).mean(), "усталость")
dv = CM(cmb, "volume_reported_spot_usd_1d", 1); vb = (yv / 1).where(yv > 0); vz = np.log(vb / vb.rolling(180).median()); add("vol7", vz.rolling(7).mean(), "усталость"); add("vol_climax60", vz.rolling(60).max(), "усталость")
vlow = pd.Series(np.where(lowd, vz, np.nan), index=IDX).ffill(limit=60); add("vol_on_low", vlow - vz.rolling(120).max(), "усталость")  # объём на последнем минимуме против пика 120 дн
bsz = np.log(bsv / bsv.rolling(180).median()); add("bitstamp_vol7", bsz.rolling(7).mean(), "усталость")
# ---------- сеть ----------
L = lambda k, d=cmb: CM(d, k, 1)
mv = L("CapMVRVCur"); rc = L("CapMrktCurUSD") / mv; add("mvrv", mv, "сеть"); add("mvrv_pct4y", pct(mv, 1460, 400), "сеть")
add("rcap30", ret(rc, 30), "сеть"); add("rcap90", ret(rc, 90), "сеть"); add("rcap_dd", rc / rc.cummax() - 1, "сеть")
ls_ = (-ret(rc, 1).clip(upper=0)); l14 = ls_.rolling(14).sum(); add("rloss14", l14, "сеть"); add("rloss_exh", l14 / l14.rolling(180).max(), "сеть"); add("rloss_peak180", l14.rolling(180).max(), "сеть"); add("rloss_cum180", ls_.rolling(180).sum(), "сеть")
hr = L("HashRate").rolling(7).mean(); add("hash_ribbon", L("HashRate").rolling(30).mean() / L("HashRate").rolling(60).mean(), "сеть"); add("hash_dd", hr / hr.cummax() - 1, "сеть"); add("hash_ribbon_min90", (L("HashRate").rolling(30).mean() / L("HashRate").rolling(60).mean()).rolling(90).min(), "сеть")
iss = L("IssTotUSD").rolling(7).mean(); add("puell", iss / L("IssTotUSD").rolling(365).mean(), "сеть"); hp = iss / hr; add("hashprice_pct2y", pct(hp, 730, 365), "сеть"); add("fee_share", (L("FeeTotNtv") / (L("FeeTotNtv") + L("IssTotNtv"))).rolling(14).mean(), "сеть")
aa = L("AdrActCnt").rolling(14).mean(); add("addr_yoy", ret(aa, 365), "сеть"); add("addr30", ret(aa, 30), "сеть"); add("nvt", np.log(L("CapMrktCurUSD") / aa ** 2), "сеть"); add("tx30", ret(L("TxCnt").rolling(14).mean(), 30), "сеть")
ex = L("SplyExNtv"); add("exch_btc30", ret(ex, 30), "сеть"); add("exch_btc90", ret(ex, 90), "сеть"); fi = L("FlowInExNtv"); add("exch_in_z", np.log(fi.rolling(7).mean() / fi.rolling(180).median()), "сеть"); add("exch_in_peak60", np.log(fi.rolling(3).mean() / fi.rolling(180).median()).rolling(60).max(), "сеть")
add("netflow30", ((fi - L("FlowOutExNtv")).rolling(30).sum() / ex), "сеть")
for a in ("eth", "ltc", "doge", "xrp"):
    d = J("cm_" + a); m = CM(d, "CapMVRVCur", 1); add(f"mvrv_{a}", m, "сеть")
    if a in ("eth", "xrp"): rcc = CM(d, "CapMrktCurUSD", 1) / m; add(f"rcap30_{a}", ret(rcc, 30), "сеть"); x = (-ret(rcc, 1).clip(upper=0)).rolling(14).sum(); add(f"rloss_exh_{a}", x / x.rolling(180).max(), "сеть")
ce = CM(J("cm_eth"), "SplyExNtv", 1); add("exch_eth30", ret(ce, 30), "сеть")
# ---------- стейблы ----------
dm = json.load(open(DC + "dominances_v3.json")); dom = {k: ser(zip(dm["t"], dm[k]), ff=2) for k in ("usdt", "btc", "eth")}
ud = dom["usdt"].where(dom["usdt"] > 0); add("usdt_dom_pct2y", pct(ud, 730, 365), "стейблы"); add("usdt_dom_vs_max90", ud / ud.rolling(90).max(), "стейблы"); add("usdt_dom30", ret(ud, 30), "стейблы")
us = CM(J("cm_usdt"), "SplyCur", 1); add("usdt_sup30", ret(us, 30), "стейблы"); add("usdt_sup90", ret(us, 90), "стейблы"); add("usdt_sup_acc", ret(us, 30) - ret(us, 90) / 3, "стейблы")
ll = ser(J("llama_stab"), unit="s", lag=1, ff=3); add("stab_all30", ret(ll, 30), "стейблы"); add("ssr_pct2y", pct(L("CapMrktCurUSD") / ll.where(ll > 1e9), 730, 365), "стейблы")
bc = ser([(k[0], k[4]) for k in J("bin_BTCUSDT")], unit="ms"); cb = ser([(k[0], k[4]) for k in J("cb_BTCUSD")], unit="s"); bn7 = (cb / bc - 1) * 100
uy = Y("USDT_USD", ff=1); add("usdt_prem7", (1 - uy).rolling(7).mean() * -100, "стейблы"); add("usdt_prem_impl7", bn7.rolling(7).mean(), "стейблы")  # Coinbase USD / Binance USDT: + = USDT дешевле $ или спрос США
add("usdt_prem_min60", bn7.rolling(3).mean().rolling(60).min(), "стейблы"); add("cb_premium", ((cb / bsc - 1) * 100).rolling(7).mean(), "стейблы")
krw = Y("KRW_X"); kp = ser([(r[0], r[1]) for r in J("upbit")]) / krw / cb * 100 - 100; add("kimchi7", kp.rolling(7).mean(), "внимание"); add("kimchi_pct1y", pct(kp.rolling(7).mean()), "внимание")
# ---------- деривативы ----------
lq = json.load(open(DC + "liq_extra.json")); lt = pd.to_datetime(lq["t"], unit="D"); LQ = lambda k: pd.Series(lq[k], index=lt, dtype=float).reindex(IDX).ffill(limit=5)
fd = (LQ("bfund")); df_ = ser(J("drb_fund"), unit="D"); 
fdn = fd.rolling(7).mean(); add("fund7", fdn, "деривативы"); add("fund30", fd.rolling(30).mean(), "деривативы"); add("fund_neg30", (fd < 0).where(fd.notna()).rolling(30).mean(), "деривативы"); add("drb_fund30", df_.rolling(30).mean(), "деривативы"); add("fund_eth30", LQ("efund").rolling(30).mean(), "деривативы")
oi = LQ("boi"); add("oi_dd30", oi / oi.rolling(30).max() - 1, "деривативы"); add("oi30", ret(oi, 30), "деривативы"); oic = LQ("boic"); add("oi_coin90", ret(oic, 90), "деривативы"); add("top_ls", LQ("btls").rolling(7).mean(), "деривативы"); add("ls", LQ("bls").rolling(7).mean(), "деривативы"); add("taker7", LQ("btaker").rolling(7).mean(), "деривативы")
odd = (oi / oi.rolling(7).max() - 1); add("oi_flush_exh", odd.rolling(7).min() - odd.rolling(90).min(), "деривативы")
bl = ser(list(J("bfx_h_long")) + list(J("bfx_w_long") or []), unit="D", ff=8); bsx = ser(list(J("bfx_h_short")) + list(J("bfx_w_short") or []), unit="D", ff=8)
add("bfx_long30", ret(bl, 30), "деривативы"); add("bfx_long90", ret(bl, 90), "деривативы"); add("bfx_ls", np.log(bl / bsx), "деривативы"); add("bfx_long_pct1y", pct(bl), "деривативы"); add("bfx_short_pct1y", pct(bsx), "деривативы")
fu = ser([(r[0], r[2]) for r in J("bfx_trade_1D_fUSD_a30_p2_p30")], unit="ms", ff=5) * 36500; add("fusd30", fu.rolling(30).median(), "деривативы"); add("fusd_pct1y", pct(fu.rolling(14).median()), "деривативы")
for a in ("BTC", "ETH"):
    dvl = ser([(k, v[3]) for k, v in J("dvol_" + a)], unit="D")
    if a == "BTC": add("dvol", dvl, "деривативы"); add("dvol_vs_max60", dvl / dvl.rolling(60).max(), "деривативы"); add("dvol_rv", dvl / 100 / rv(30), "деривативы")
kl = J("bin_BTCUSDT"); tb = ser([(k[0], float(k[9]) / max(float(k[5]), 1e-9)) for k in kl], unit="ms"); add("spot_taker7", tb.rolling(7).mean(), "деривативы"); add("spot_taker30", tb.rolling(30).mean(), "деривативы")
ct = J("cftc_btc")
def cot(kl_, ks_): return ser([(r["report_date_as_yyyy_mm_dd"], (float(r.get(kl_, 0) or 0) - float(r.get(ks_, 0) or 0)) / float(r["open_interest_all"])) for r in ct], lag=4, ff=9)
lk = [k for k in ct[-1] if "lev_money_positions_long" in k or "lev_money_positions_short" in k]; ak = [k for k in ct[-1] if "asset_mgr_positions" in k]
lev = cot([k for k in lk if "long" in k][0], [k for k in lk if "short" in k][0]); am = cot([k for k in ak if "long" in k][0], [k for k in ak if "short" in k][0])
nr = cot("nonrept_positions_long_all", "nonrept_positions_short_all")
add("cme_lev_net", lev, "деривативы"); add("cme_lev_pct2y", pct(lev, 730, 300), "деривативы"); add("cme_am_net", am, "деривативы"); add("cme_am_pct2y", pct(am, 730, 300), "деривативы"); add("cme_lev_d13w", lev - lev.shift(91), "деривативы"); add("cme_retail", nr, "деривативы")
gb = Y("GBTC"); yrs = pd.Series((IDX - pd.Timestamp("2024-01-10")).days / 365.25, index=IDX); per = 0.000892 * np.exp(-0.02 * yrs)
gp = (gb / (per * c) - 1).where(IDX < "2024-01-11"); add("gbtc_prem", gp, "внимание")
# ---------- макро ----------
C = {k: Y(k) for k in ["_VIX", "_VIX3M", "_VVIX", "_SKEW", "_MOVE", "_GSPC", "_NDX", "SMH", "IWM", "ARKK", "HYG", "LQD", "IEF", "TIP", "TLT", "EEM", "KRE", "XLU", "XLY", "XLP", "DX_Y_NYB", "_TNX", "_IRX", "GC_F", "SI_F", "HG_F", "CL_F", "KRW_X", "JPY_X", "MSTR", "COIN", "MARA", "RIOT", "_KS11", "GDX", "_GVZ", "_OVX", "HOOD"]}
A = {k: Y(k, 6) for k in ["HYG", "LQD", "IEF", "SMH", "IWM", "KRE", "XLU", "XLY", "XLP", "EEM", "ARKK"]}
M = "макро"; vx = C["_VIX"]; add("vix", vx, M); add("vix_pct1y", pct(vx), M); add("vix_vs_max60", vx / vx.rolling(60).max(), M); add("vix_max60", vx.rolling(60).max(), M); add("vix_term", vx / C["_VIX3M"], M); add("vvix", C["_VVIX"], M); add("skew", C["_SKEW"], M)
mo = C["_MOVE"]; add("move_pct1y", pct(mo), M); add("move_vs_max90", mo / mo.rolling(90).max(), M); add("gvz_pct1y", pct(C["_GVZ"]), M); add("ovx_pct1y", pct(C["_OVX"]), M)
sp, nd = C["_GSPC"], C["_NDX"]
for n, s in (("spx", sp), ("ndx", nd)): add(n + "_dd", s / s.rolling(365, min_periods=200).max() - 1, M); add(n + "_ret30", ret(s, 30), M); add(n + "_sma200", s / s.rolling(280).mean(), M)
FR = lambda k, lag, ff: ser(J("fred_" + k), lag=lag, ff=ff)
ba = FR("BAA10Y", 2, 5); add("baa", ba, M); add("baa_d60", ba - ba.shift(60), M); add("baa_vs_max90", ba - ba.rolling(90).max(), M); nf = FR("NFCI", 6, 8); add("nfci", nf, M); add("nfci_d60", nf - nf.shift(63), M); sf = FR("STLFSI4", 6, 8); add("stlfsi", sf, M)
hy = np.log(A["HYG"] / A["IEF"]); add("hyg_ief60", hy - hy.shift(60), M); add("hyg_ief_dd", hy - hy.rolling(250, min_periods=120).max(), M); 
r10, r2, rr = C["_TNX"], FR("DGS2", 1, 5), FR("DFII10", 2, 5); add("y10_d60", r10 - r10.shift(60), M); add("y2_d60", r2 - r2.shift(60), M); add("real10", rr, M); add("real10_d60", rr - rr.shift(60), M); add("curve_2_10", FR("DGS10", 1, 5) - r2, M); be = FR("T10YIE", 1, 5); add("breakeven_d60", be - be.shift(60), M)
dx = C["DX_Y_NYB"]; add("dxy60", ret(dx, 60), M); add("dxy20", ret(dx, 20), M); add("dxy_vs_max90", dx / dx.rolling(90).max() - 1, M); add("dxy_pct2y", pct(dx, 730, 365), M)
nl = FR("WALCL", 2, 8) / 1e3 - FR("RRPONTSYD", 1, 5).fillna(0) - FR("WTREGEN", 2, 8) / 1e3; add("netliq90", ret(nl, 91), M); m2 = FR("M2SL", 56, 40); add("m2_yoy", ret(m2, 365), M); add("m2_6m", ret(m2, 182), M); ff_ = FR("DFF", 2, 5); add("fed_d180", ff_ - ff_.shift(180), M)
gd = C["GC_F"]; add("gold60", ret(gd, 60), M); bg = c / gd; add("btc_gold_dd", bg / bg.cummax() - 1, M); add("btc_gold90", ret(bg, 90), M); add("cu_au60", ret(C["HG_F"] / gd, 60), M); add("gold_silver30", ret(gd / C["SI_F"], 30), M); add("oil60", ret(C["CL_F"], 60), M); add("gdx_gold60", ret(C["GDX"] / gd, 60), M)
add("jpy60", ret(C["JPY_X"], 60), M); add("krw60", ret(C["KRW_X"], 60), M); add("krw_vs_max90", C["KRW_X"] / C["KRW_X"].rolling(90).max() - 1, M); add("kospi60", ret(C["_KS11"], 60), M); add("eem60", ret(A["EEM"], 60), M)
sa = Y("_GSPC", 6); 
for n in ("SMH", "IWM", "KRE"): add(n.lower() + "_spx60", ret(A[n] / sa, 60), M)
add("xly_xlp60", ret(A["XLY"] / A["XLP"], 60), M); add("arkk_dd", A["ARKK"] / A["ARKK"].rolling(730, min_periods=300).max() - 1, M); add("arkk_since_low", since_min(A["ARKK"], 250), M); add("ndx_since_low", since_min(nd, 250), M)
# ---------- связи BTC с рынками (по торговым дням США) ----------
bd = nd.index.dayofweek < 5; q = pd.DataFrame({"b": np.log(c), "n": np.log(nd), "g": np.log(gd), "d": np.log(dx), "e": np.log(A["ARKK"])})[bd].diff(); S = "связи"
cr = lambda a, b, n: q[a].rolling(n, min_periods=n * 2 // 3).corr(q[b]).reindex(IDX).ffill(limit=4)
add("corr_ndx40", cr("b", "n", 40), S); add("corr_ndx120", cr("b", "n", 120), S); add("corr_ndx_chg", cr("b", "n", 20) - cr("b", "n", 120), S); add("corr_gold60", cr("b", "g", 60), S); add("corr_dxy60", cr("b", "d", 60), S)
bt = (q.b.rolling(120).cov(q.n) / q.n.rolling(120).var()); rs = (q.b - bt.shift(1) * q.n); add("resid_ndx40", rs.rolling(40).sum().reindex(IDX).ffill(limit=4), S); add("resid_ndx10", rs.rolling(10).sum().reindex(IDX).ffill(limit=4), S)
add("lead_ndx", since_min(nd, 120) - since_min(c, 120), S)  # акции прошли минимум раньше BTC
for k in ("MSTR", "COIN", "MARA", "RIOT"): add(k.lower() + "_btc_rng60", rng(C[k], 60) - rng(c, 60), S)
for k in ("MSTR", "MARA"): add(k.lower() + "_btc30", ret(C[k] / c, 30), S)
# ---------- внутри крипты ----------
PX = {}
for nm in ["strategy-builder-sol", "valid", "exam", "memes6", "mine"] + [f"rnd{k}" for k in range(5)] + [f"n{k}" for k in range(10)]:
    j = json.load(open(AD + nm + ".json")); a = np.fromfile(AD + nm + ".bin")
    for m in j["meta"]:
        g = lambda k: a[m["off"] + m["cols"].index(k) * m["n"]:][:m["n"]]
        s = pd.Series(g("c"), index=E0 + pd.to_timedelta(g("t"), unit="D"))
        if m["name"] not in PX: PX[m["name"]] = s.reindex(IDX)
P = pd.DataFrame(PX); P = P.where(P > 0); al = P.drop(columns=[x for x in ("BTC",) if x in P]); age = al.notna().cumsum(); al = al.where(age > 60); lr = np.log(al).diff().clip(-1, 1); N = al.notna().sum(axis=1); ok = N >= 12; K = "крипта"
add("br_sma50", ((al > al.rolling(50).mean()).sum(axis=1) / N).where(ok), K); add("br_sma200", ((al > al.rolling(200).mean()).sum(axis=1) / N).where(ok), K)
nlo = ((al <= al.rolling(90, min_periods=60).min() * 1.0001).sum(axis=1) / N).where(ok); n5 = nlo.rolling(5).max(); add("newlows90_5", n5, K); add("newlows_exh", n5 / nlo.rolling(120).max(), K); add("newlows_peak60", nlo.rolling(60).max(), K)
btlow = pd.Series(np.where(lowd, nlo, np.nan), index=IDX).ffill(limit=60); add("newlows_on_btclow", btlow - nlo.rolling(180).max(), K)  # на последнем минимуме BTC новых минимумов у альтов меньше, чем на пике паники
add("med_alt_dd", (al / al.rolling(730, min_periods=60).max() - 1).median(axis=1).where(ok), K); med = lr.median(axis=1).where(ok); ai = med.cumsum()
for n in (14, 30, 90): add(f"alt_btc{n}", ai - ai.shift(n) - ret(c, n), K)
v1 = lr.var(); ew = lr.mean(axis=1); cs = lambda n: (ew.rolling(n).std() / lr.rolling(n, min_periods=n * 2 // 3).std().mean(axis=1)).where(ok); add("corr_all30", cs(30), K); add("corr_all_vs_max90", cs(20) - cs(20).rolling(90).max(), K); add("corr_all_max60", cs(20).rolling(60).max(), K)
disp = lr.std(axis=1).where(ok); add("disp14", disp.rolling(14).mean() / disp.rolling(365, min_periods=180).mean(), K)
ups = (al / al.rolling(60, min_periods=40).min() - 1).median(axis=1).where(ok); add("alt_up_from_low60", ups - (c / c.rolling(60).min() - 1), K)
lead = (al.apply(lambda s: s.rolling(60, min_periods=40).min()) < al.shift(20).rolling(60, min_periods=40).min()).sum(axis=1) / N; add("alt_lowerlow20", lead.where(ok), K)  # доля альтов, сделавших новый минимум за 20 дн
eb = ser([(k[0], k[4]) for k in J("bin_ETHBTC")], unit="ms"); add("ethbtc30", ret(eb, 30), K); add("ethbtc_rng180", rng(eb, 180), K); add("ethbtc_pct2y", pct(eb, 730, 365), K)
so = Y("SOL_USD", ff=1) / c; add("solbtc30", ret(so, 30), K); add("solbtc_rng180", rng(so, 180), K)
bdm = dom["btc"]; add("btcd30", bdm - bdm.shift(30), K); add("btcd_rng180", rng(bdm, 180), K); oth = 100 - dom["btc"] - dom["eth"].fillna(0) - ud.fillna(0); add("oth_dom90", oth - oth.shift(90), K)
tv = ser(J("llama_tvl"), unit="s", lag=1, ff=2); add("tvl_coin30", ret(tv, 30) - ret(c, 30), K); dex = ser(J("llama_dex"), unit="s", lag=1).rolling(7).mean(); add("dex_vol", np.log(dex / dex.rolling(180).median()).where(IDX > "2020-06-01"), K)
# ---------- внимание и страх ----------
fg = json.load(open(DC.replace("c22/dcache/", "fng/") + "fng.json")); fn = ser([(int(x["timestamp"]), x["value"]) for x in fg["data"]], unit="s", ff=2); V = "внимание"
add("fng", fn, V); add("fng30", fn.rolling(30).mean(), V); add("fear20_90", (fn < 20).where(fn.notna()).rolling(90, min_periods=60).sum(), V); add("fear25_180", (fn < 25).where(fn.notna()).rolling(180, min_periods=120).sum(), V); add("fng_div", (fn - fn.rolling(90, min_periods=60).min()) - 100 * (c / c.rolling(90).min() - 1), V)
for a in ("Bitcoin", "Cryptocurrency", "Ethereum", "Recession", "Stock_market_crash", "Ponzi_scheme", "Gold", "Cryptocurrency_bubble"):
    w = J("wiki_" + a)
    if w: s = ser([(f"{x[0][:4]}-{x[0][4:6]}-{x[0][6:]}", x[1]) for x in w], lag=1, ff=2); add(f"wiki_{a.lower()}_spike", np.log(s.rolling(7).mean() / s.rolling(180).median()), V); add(f"wiki_{a.lower()}_yoy", np.log(s.rolling(30).mean() / s.rolling(365).mean()), V)
etf = json.load(open("/home/user/Saturday/app/cache/etf_flows.json"))["btc"]; ef = ser([(x["date"], (x["netFlowUsd"] or 0) / x["btcCloseUsd"]) for x in etf], lag=1).fillna(0).where((IDX >= "2024-01-12") & (IDX <= "2026-12-01")); add("etf20", ef.rolling(20).sum(), "ETF"); add("etf_exh", ef.rolling(10).sum() - ef.rolling(10).sum().rolling(90).min(), "ETF")
ib = ser([(r[0], r[5]) for r in J("y_IBIT")], unit="s"); ib = np.log(ib / ib.dropna().rolling(120, min_periods=60).median().reindex(IDX).ffill()); add("ibit_vol_climax30", ib.rolling(30, min_periods=10).max(), "ETF")
df = pd.DataFrame(F).replace([np.inf, -np.inf], np.nan)
pd.to_pickle({"df": df, "px": pd.DataFrame({"c": c, "h": h, "l": l, "ath": ath}), "grp": G, "coins": P}, W + "panel.pkl")
print(df.shape, "признаков", len(F)); print(df.iloc[-1].to_string() if os.environ.get("SHOW") else "")
print({k: str(v.first_valid_index())[:10] for k, v in df.items()} if os.environ.get("SHOW") else "")
