"""c10d: открытые данные CoinMarketCap (data-api v3, без ключа) для честной вселенной «топ-N на дату» с умершими монетами.
Стадии:
  snap  — недельные исторические снимки рейтинга (воскресенья 2017-01-01 … 2026-11-29), первые 500 мест: id, место, цена, объём 24 ч, капитализация
          → cache/c10d_snap.json  { meta: {id: [sym, name, slug, dateAdded, tags]}, d: {date: [[id, rank, price, vol, mcap], ...]} }
  daily — дневные OHLCV + капитализация по годам для всех монет, входивших в первые 150 мест на первое воскресенье месяца 2017-06 … 2026-06
          (кроме стейблов/обёрток) → cache/c10d_d/<id>.json  { cid, sym, t: [YYYY-MM-DD], v: [[o, h, l, c, vol, mcap]] }
Запуск: python3 app/c10d_fetch.py snap | daily [part:i:n]"""
import os, sys, json, time, urllib.request
from datetime import date, datetime, timedelta, timezone
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache")
B = "https://api.coinmarketcap.com/data-api/v3/cryptocurrency"


def get(u):
    err = None
    for i in range(5):
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:  # noqa: BLE001
            err = e; time.sleep(3 + 5 * i)
    print("fail", u, err, flush=True); return {}


def snap():
    fn = os.path.join(CACHE, "c10d_snap.json")
    S = json.load(open(fn)) if os.path.exists(fn) else {"meta": {}, "d": {}}
    d = date(2017, 1, 1); end = date(2026, 11, 29); n = 0
    while d <= end:
        k = d.isoformat()
        if k not in S["d"]:
            r = get(f"{B}/listings/historical?date={k}&start=1&limit=500&convertId=2781")
            rows = []
            for x in r.get("data") or []:
                q = (x.get("quotes") or [{}])[0]
                rows.append([x["id"], x.get("cmcRank"), q.get("price"), q.get("volume24h"), q.get("marketCap")])
                if str(x["id"]) not in S["meta"]:
                    S["meta"][str(x["id"])] = [x.get("symbol"), x.get("name"), x.get("slug"), (x.get("dateAdded") or "")[:10], x.get("tags") or []]
            S["d"][k] = rows; n += 1
            if n % 20 == 0:
                json.dump(S, open(fn, "w")); print(k, len(rows), flush=True)
            time.sleep(0.3)
        d += timedelta(days=7)
    json.dump(S, open(fn, "w")); print("snap done", len(S["d"]), flush=True)


STABLE_WORDS = ("usd", "dai", "tether", "stable", "wrapped", "staked", "bridged", "gold", "euro", "eur", "pax ", "paxos", "tusd", "busd", "frax", "lido", "steth", "weth", "wbtc", "cbbtc", "binance-peg", "tokenized")


def is_stable(meta, prices):
    sym, name, slug = meta[0] or "", meta[1] or "", meta[2] or ""
    low = (name + " " + slug).lower()
    if any(w in low for w in STABLE_WORDS) or "stablecoin" in (meta[4] or []) or sym.upper() in ("USDT", "USDC", "DAI", "TUSD", "BUSD", "USDP", "PAX", "GUSD", "UST", "USDD", "FDUSD", "PYUSD", "USDE", "USDS", "XAUT", "PAXG", "WBTC", "STETH", "WSTETH", "WEETH", "CBBTC", "USD1", "USDX", "EURS", "SUSD", "HUSD", "USDK", "USDN", "LUSD", "BSC-USD", "BTCB"):
        return True
    p = sorted(x for x in prices if x)
    if len(p) >= 5 and 0.9 < p[len(p) // 2] < 1.1 and p[int(len(p) * 0.1)] > 0.85 and p[int(len(p) * 0.9)] < 1.15:
        return True
    return False


def universe(top=150):
    S = json.load(open(os.path.join(CACHE, "c10d_snap.json")))
    prices = {}
    for k, rows in S["d"].items():
        for r in rows:
            prices.setdefault(str(r[0]), []).append(r[2])
    ids = set()
    for k in sorted(S["d"]):
        if k < "2017-06-01" or k > "2026-06-30" or int(k[8:]) > 7:
            continue
        for r in S["d"][k]:
            if r[1] and r[1] <= top and not is_stable(S["meta"][str(r[0])], prices[str(r[0])]):
                ids.add(r[0])
    return sorted(ids), S


def daily(part=None, only=None):
    ids, S = universe(120)
    if only: ids = only
    global FIRST, LAST
    FIRST, LAST = {}, {}
    for k, rows in S["d"].items():
        y = int(k[:4])
        for r in rows:
            FIRST[r[0]] = min(FIRST.get(r[0], 9999), y); LAST[r[0]] = max(LAST.get(r[0], 0), y)
    od = os.path.join(CACHE, "c10d_d"); os.makedirs(od, exist_ok=True)
    if part:
        pp = part.split(":"); ids = ids[int(pp[1])::int(pp[2])]
        if len(pp) > 3 and pp[3] == "rev": ids = ids[::-1]
    print("coins", len(ids), flush=True)
    for cid in ids:
        fn = os.path.join(od, f"{cid}.json")
        if os.path.exists(fn):
            continue
        da = S["meta"][str(cid)][3] or "2013-01-01"
        y0 = max(2013, int(da[:4]), FIRST[cid] - 2)
        y1 = min(2026, LAST[cid] + 1)
        rows = {}
        for year in range(y0, y1 + 1):
            t0 = int(datetime(year, 1, 1, tzinfo=timezone.utc).timestamp()); t1 = int(datetime(year + 1, 1, 1, tzinfo=timezone.utc).timestamp())
            u = get(f"{B}/historical?id={cid}&convertId=2781&timeStart={t0}&timeEnd={t1}&interval=1d")
            for q in ((u.get("data") or {}).get("quotes") or []):
                x = q["quote"]; rows[q["timeOpen"][:10]] = [x.get("open"), x.get("high"), x.get("low"), x.get("close"), x.get("volume") or 0, x.get("marketCap") or 0]
            time.sleep(0.25)
        days = sorted(rows)
        json.dump({"cid": cid, "sym": S["meta"][str(cid)][0], "t": days, "v": [rows[k] for k in days]}, open(fn, "w"))
        print(cid, S["meta"][str(cid)][0], len(days), flush=True)
    print("daily done", flush=True)


if __name__ == "__main__":
    if sys.argv[1] == "snap":
        snap()
    elif sys.argv[1] == "daily":
        daily(sys.argv[2] if len(sys.argv) > 2 else None)
    elif sys.argv[1] == "ids":   # монеты пользователя и др. по номерам CMC
        daily(None, [int(x) for x in sys.argv[2].split(",")])
    elif sys.argv[1] == "univ":
        ids, S = universe(); print(len(ids))
