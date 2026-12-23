"""c30: живой снимок долей рынка (USDT, BTC, ETH, остальные) из четырёх открытых источников; дописывает строку в scratchpad/c30/now.jsonl. Запуск: python3 c30_now.py"""
import json, time, urllib.request, datetime as dt
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c30/"
J = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30))  # noqa: E731
def cmc():
    t1 = int(time.time()); q = J(f"https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart&interval=1h&timeStart={t1-10800}&timeEnd={t1}")["data"]["quotes"][-1]; T = q["quote"][0]["totalMarketCap"]; L = J("https://api.coinmarketcap.com/data-api/v3/cryptocurrency/listing?start=1&limit=20&sortBy=market_cap&sortType=desc&convert=USD")["data"]["cryptoCurrencyList"]; m = {c["symbol"]: c["quotes"][-1]["marketCap"] for c in L}
    return m["USDT"], m["BTC"], m["ETH"], T
def gecko(): d = J("https://api.coingecko.com/api/v3/global")["data"]; p = d["market_cap_percentage"]; return p["usdt"], p["btc"], p["eth"], 100
def paprika(): T = J("https://api.coinpaprika.com/v1/global")["market_cap_usd"]; g = lambda i: J(f"https://api.coinpaprika.com/v1/tickers/{i}")["quotes"]["USD"]["market_cap"]; return g("usdt-tether"), g("btc-bitcoin"), g("eth-ethereum"), T  # noqa: E731,E702
def lore(): T = J("https://api.coinlore.net/api/global/")[0]["total_mcap"]; m = {c["symbol"]: float(c["market_cap_usd"]) for c in J("https://api.coinlore.net/api/tickers/?start=0&limit=20")["data"]}; return m["USDT"], m["BTC"], m["ETH"], T  # noqa: E702
r = {"t": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")}
for n, f in (("CMC", cmc), ("CoinGecko", gecko), ("CoinPaprika", paprika), ("CoinLore", lore)):
    try: u, b, e, T = f(); r[n] = [round(u / T * 100, 3), round(b / T * 100, 3), round(e / T * 100, 3), round(100 - (u + b + e) / T * 100, 3), round(T / 1e9 if T > 1000 else 0)]
    except Exception as x: r[n] = "ошибка " + str(x)[:80]  # noqa: BLE001
open(SP + "now.jsonl", "a").write(json.dumps(r, ensure_ascii=False) + "\n"); print("USDT, BTC, ETH, остальные %, рынок $ млрд"); [print(k, v) for k, v in r.items()]
