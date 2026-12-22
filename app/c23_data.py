"""c23: сбор рядов многих рынков для поиска дна (research/c23_journal.md). Всё бесплатно и без ключей.
Сырые ответы — scratchpad/c23/raw/*.json|csv (не коммитятся). Панель собирает c23_panel.py.
Запуск: python3 app/c23_data.py <шаг> …   шаги: cm fred yahoo exch bfx wiki cftc deribit llama chain
"""
import csv, io, json, os, subprocess, sys, time
import requests

R = "/tmp/claude-0/s/340590105700/scratchpad/c23/raw/"
os.makedirs(R, exist_ok=True)
SS = requests.Session(); SS.headers["User-Agent"] = "Mozilla/5.0"


def get(url, tries=5, pause=3, text=False, **kw):
    for k in range(tries):
        try:
            r = SS.get(url, timeout=60, **kw)
            if r.status_code == 200:
                return r.text if text else r.json()
            err = f"{r.status_code} {r.text[:120]}"
            if r.status_code in (401, 403, 404, 451):
                break
        except Exception as e:  # noqa: BLE001
            err = str(e)
        time.sleep(pause * (k + 1))
    raise RuntimeError(url[:110] + " -> " + err)


def save(nm, d):
    json.dump(d, open(R + nm + ".json", "w"))
    print(nm, len(d), flush=True)


def ms(s):
    return int(time.mktime(time.strptime(s, "%Y-%m-%d"))) * 1000


def cm():
    M = {"btc": "PriceUSD,CapMVRVCur,CapMrktCurUSD,HashRate,AdrActCnt,TxCnt,FeeTotNtv,IssTotUSD,IssTotNtv,SplyExNtv,SplyCur,FlowInExNtv,FlowOutExNtv,volume_reported_spot_usd_1d",
         "eth": "PriceUSD,CapMVRVCur,CapMrktCurUSD,AdrActCnt,SplyExNtv,SplyCur,FlowInExNtv,FlowOutExNtv,volume_reported_spot_usd_1d", "ltc": "PriceUSD,CapMVRVCur,CapMrktCurUSD", "doge": "PriceUSD,CapMVRVCur,CapMrktCurUSD",
         "xrp": "PriceUSD,CapMVRVCur,CapMrktCurUSD", "usdt": "PriceUSD,SplyCur,AdrActCnt,volume_reported_spot_usd_1d", "usdc": "PriceUSD,SplyCur"}
    for a, m in M.items():
        url = f"https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets={a}&metrics={m}&frequency=1d&start_time=2010-07-01&page_size=10000"
        out = []
        while url:
            d = get(url); out += d["data"]; url = d.get("next_page_url")
        save("cm_" + a, out)


def fred():
    for i in ["BAA10Y", "NFCI", "STLFSI4", "T10YIE", "DGS2", "DGS10", "DFII10", "WALCL", "RRPONTSYD", "WTREGEN", "M2SL", "DTWEXBGS", "BAMLH0A0HYM2", "BAMLH0A3HYC", "DFF"]:
        t = subprocess.run(["curl", "-s", "-m", "60", "--retry", "4", f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={i}"], capture_output=True, text=True).stdout  # requests получает обрыв, curl — нет
        save("fred_" + i, [[a, float(b)] for a, b in list(csv.reader(io.StringIO(t)))[1:] if b not in ("", ".")]); time.sleep(0.5)


YH = ["BTC-USD", "ETH-USD", "SOL-USD", "USDT-USD", "^VIX", "^VIX3M", "^VVIX", "^SKEW", "^MOVE", "^GSPC", "^NDX", "QQQ", "SMH", "IWM", "ARKK", "HYG", "LQD", "IEF", "TIP", "TLT", "EEM", "KRE", "XLU", "XLY", "XLP",
      "DX-Y.NYB", "^TNX", "^IRX", "GC=F", "SI=F", "HG=F", "CL=F", "KRW=X", "JPY=X", "MSTR", "COIN", "MARA", "RIOT", "GBTC", "BITO", "IBIT", "ETHA", "^KS11", "BTC=F", "HOOD", "GDX", "^GVZ", "^OVX"]


def yahoo():
    for s in YH:
        try:
            d = get(f"https://query1.finance.yahoo.com/v8/finance/chart/{requests.utils.quote(s)}?period1=1230768000&period2=9999999999&interval=1d")["chart"]["result"][0]
            q = d["indicators"]["quote"][0]; adj = d["indicators"].get("adjclose", [{}])[0].get("adjclose") or q["close"]
            save("y_" + "".join(c if c.isalnum() else "_" for c in s), [[t, o, h, l, c, v, a] for t, o, h, l, c, v, a in zip(d["timestamp"], q["open"], q["high"], q["low"], q["close"], q["volume"], adj) if c])
        except Exception as e:  # noqa: BLE001
            print(s, "нет:", e)
        time.sleep(1.2)


def exch():
    for p in ["BTCUSDT", "ETHUSDT", "ETHBTC", "BTCUSDC"]:
        out, st = [], 0
        while True:
            d = get(f"https://data-api.binance.vision/api/v3/klines?symbol={p}&interval=1d&startTime={st}&limit=1000"); out += d
            if len(d) < 1000: break
            st = d[-1][0] + 1
        save("bin_" + p, out)
    out, to = [], ""
    while True:
        d = get("https://api.upbit.com/v1/candles/days?market=KRW-BTC&count=200" + (f"&to={to}" if to else "")); out += d; time.sleep(0.3)
        if len(d) < 200: break
        to = d[-1]["candle_date_time_utc"] + "Z"
    save("upbit", [[x["candle_date_time_utc"][:10], x["trade_price"], x["candle_acc_trade_volume"]] for x in out])
    for p, a in [("BTC-USD", "2015-07-20"), ("USDT-USD", "2021-05-01")]:
        out, t = [], int(time.mktime(time.strptime(a, "%Y-%m-%d"))); now = int(time.time())
        while t < now:
            e = min(now, t + 299 * 86400)
            out += get(f"https://api.exchange.coinbase.com/products/{p}/candles?granularity=86400&start={time.strftime('%Y-%m-%dT00:00:00Z', time.gmtime(t))}&end={time.strftime('%Y-%m-%dT00:00:00Z', time.gmtime(e))}"); t = e + 86400; time.sleep(0.3)
        save("cb_" + p.replace("-", ""), out)
    out, t = [], 1313600000
    while t < time.time():
        d = get(f"https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&start={t}")["data"]["ohlc"]; out += [[int(x["timestamp"]), float(x["open"]), float(x["high"]), float(x["low"]), float(x["close"]), float(x["volume"])] for x in d]; t += 1000 * 86400; time.sleep(0.3)
    save("bitstamp", out)


def bfx():
    # маржинальные позиции Bitfinex: 2021-02+ часовые (берём 00:00), раньше — минутные, пробы раз в 7 дней; ставка займа USD (fUSD) дневные свечи
    for sd in ("long", "short"):
        out = {}
        t = 1614013200000
        while True:
            d = get(f"https://api-pub.bitfinex.com/v2/stats1/pos.size:1h:tBTCUSD:{sd}/hist?limit=10000&sort=1&start={t}", pause=20); time.sleep(4)
            for a, v in d: out[a // 86400000] = v
            if len(d) < 1000: break
            t = d[-1][0] + 1
        save("bfx_h_" + sd, sorted(out.items()))
    for k in ["trade:1D:fUSD:a30:p2:p30", "trade:1D:fUSD:p2"]:
        out, t = [], 0
        while True:
            try: d = get(f"https://api-pub.bitfinex.com/v2/candles/{k}/hist?limit=10000&sort=1&start={t}", pause=20)
            except Exception as e: print(k, e); break  # noqa: E701,BLE001
            out += d; time.sleep(4)
            if len(d) < 1000: break
            t = d[-1][0] + 1
        save("bfx_" + k.replace(":", "_"), out)


def bfxw():
    for sd in ("long", "short"):
        out = []; t = 1478476800000
        while t < 1614013200000:
            try:
                d = get(f"https://api-pub.bitfinex.com/v2/stats1/pos.size:1m:tBTCUSD:{sd}/hist?limit=1&sort=1&start={t}", pause=25)
                if d: out.append([d[0][0] // 86400000, d[0][1]])
            except Exception as e:  # noqa: BLE001
                print(t, e, flush=True)
            t += 7 * 86400000; time.sleep(3)
        save("bfx_w_" + sd, out)


def wiki():
    SS.headers["User-Agent"] = "market-research-script/1.0 (generic client)"
    for a in ["Bitcoin", "Cryptocurrency", "Ethereum", "Stock_market_crash", "Recession", "Ponzi_scheme", "Cryptocurrency_bubble", "Gold"]:
        try:
            d = get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/{a}/daily/20150701/20261222", tries=3, pause=15)
            save("wiki_" + a, [[x["timestamp"][:8], x["views"]] for x in d["items"]])
        except Exception as e:  # noqa: BLE001
            print(a, e)
        time.sleep(8)


def cftc():
    for nm, code in [("btc", "133741")]:
        save("cftc_" + nm, get(f"https://publicreporting.cftc.gov/resource/gpe5-46if.json?$limit=5000&cftc_contract_market_code={code}&$order=report_date_as_yyyy_mm_dd"))


def deribit():
    out = {}; t = ms("2019-05-01"); now = time.time() * 1000
    while t < now:
        e = t + 30 * 86400000
        for x in get(f"https://www.deribit.com/api/v2/public/get_funding_rate_history?instrument_name=BTC-PERPETUAL&start_timestamp={t}&end_timestamp={e}")["result"]:
            out.setdefault(x["timestamp"] // 86400000, {})[x["timestamp"]] = x["interest_1h"]
        t = e; time.sleep(0.2)
    save("drb_fund", [[d, sum(v.values()) / len(v) * 24 * 365] for d, v in sorted(out.items())])
    for c in ("BTC", "ETH"):
        rows = {}; e = int(now)
        while True:
            j = get(f"https://www.deribit.com/api/v2/public/get_volatility_index_data?currency={c}&start_timestamp={ms('2021-01-01')}&end_timestamp={e}&resolution=1D")["result"]
            for r in j["data"]: rows[r[0] // 86400000] = r[1:]
            if not j.get("continuation") or not j["data"]: break
            e = int(j["continuation"])
        save("dvol_" + c, sorted(rows.items()))


def llama():
    save("llama_stab", [[int(x["date"]), x["totalCirculatingUSD"].get("peggedUSD")] for x in get("https://stablecoins.llama.fi/stablecoincharts/all")])
    save("llama_tvl", [[x["date"], x["tvl"]] for x in get("https://api.llama.fi/v2/historicalChainTvl")])
    save("llama_dex", get("https://api.llama.fi/overview/dexs?excludeTotalDataChart=false&excludeTotalDataChartBreakdown=true&dataType=dailyVolume")["totalDataChart"])


def chain():
    for c in ["miners-revenue", "n-unique-addresses", "hash-rate", "estimated-transaction-volume-usd", "mempool-size", "cost-per-transaction", "difficulty"]:
        try: save("bci_" + c, [[v["x"], v["y"]] for v in get(f"https://api.blockchain.info/charts/{c}?timespan=all&format=json&sampled=false")["values"]])
        except Exception as e: print(c, e)  # noqa: E701,BLE001
        time.sleep(1)


if __name__ == "__main__":
    for s in sys.argv[1:]:
        try: globals()[s]()
        except Exception as e: print("ОШИБКА", s, e)  # noqa: E701,BLE001
