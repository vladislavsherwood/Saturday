"""c30 круг 2: живые стаканы (открытые адреса, без ключа) по 14 монетам: полспреда и цена покупки/продажи на $200 / $1000 / $5000, б.п. от середины → scratchpad/c30/book_<время>.json. Снимок, не история. Запуск: python3 c30_book.py [повторов] [пауза, с]"""
import json, sys, time, urllib.request, datetime as dt
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c30/"
C = "BTC ETH SOL DOGE PEPE ENA ZEC PENGU HYPE PUMP XMR FARTCOIN USELESS LIT".split(); HL = {"PEPE": "kPEPE"}


def J(u, d=None):
    r = urllib.request.Request(u, data=json.dumps(d).encode() if d else None, headers={"User-Agent": "Mozilla/5.0", "Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=15))


f2 = lambda L: [(float(x[0]), float(x[1])) for x in L]  # noqa: E731
def mexc(c): d = J(f"https://api.mexc.com/api/v3/depth?symbol={c}USDT&limit=500"); return f2(d["bids"]), f2(d["asks"])
def binance(c): d = J(f"https://data-api.binance.vision/api/v3/depth?symbol={c}USDT&limit=500"); return f2(d["bids"]), f2(d["asks"])
def okx(c): d = J(f"https://www.okx.com/api/v5/market/books?instId={c}-USDT&sz=400")["data"][0]; return f2(d["bids"]), f2(d["asks"])
def kucoin(c): d = J(f"https://api.kucoin.com/api/v1/market/orderbook/level2_100?symbol={c}-USDT")["data"]; return f2(d["bids"]), f2(d["asks"])
def hl(c): b, a = J("https://api.hyperliquid.xyz/info", {"type": "l2Book", "coin": HL.get(c, c)})["levels"]; g = lambda L: [(float(x["px"]), float(x["sz"])) for x in L]; return g(b), g(a)  # noqa: E702


def cost(L, mid, usd):
    q = v = 0.0
    for p, s in L:
        t = min(s * p, usd - v); v += t; q += t / p
        if v >= usd - 1e-9: return abs(v / q / mid - 1) * 1e4
    return None


out = []
for k in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1):
    if k: time.sleep(float(sys.argv[2]))
    for nm, f in (("MEXC спот", mexc), ("Binance спот", binance), ("OKX спот", okx), ("KuCoin спот", kucoin), ("Hyperliquid перп", hl)):
        for c in C:
            try:
                b, a = f(c)
                if not b or not a: raise ValueError("пусто")
                m = (b[0][0] + a[0][0]) / 2; r = {"t": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "ex": nm, "c": c, "mid": m, "half": (a[0][0] - b[0][0]) / 2 / m * 1e4}
                for u in (200, 1000, 5000): x, y = cost(a, m, u), cost(b, m, u); r[f"c{u}"] = None if x is None or y is None else (x + y) / 2
                out.append(r)
            except Exception as e: out.append({"ex": nm, "c": c, "err": str(e)[:60]})  # noqa: BLE001
json.dump(out, open(SP + "book.json", "w"), ensure_ascii=False); ex = list(dict.fromkeys(r["ex"] for r in out)); f1 = lambda v: "—" if v is None else f"{v:.1f}"  # noqa: E731
med = lambda L: sorted(L)[len(L) // 2] if L else None  # noqa: E731
print("монета | " + " | ".join(ex) + "   (полспреда / $200 / $1000 / $5000, б.п. на сторону, середина снимков)")
for c in C:
    s = []
    for e in ex:
        R = [r for r in out if r["ex"] == e and r["c"] == c and "err" not in r]; s.append("нет" if not R else " / ".join(f1(med([r[k] for r in R if r[k] is not None])) for k in ("half", "c200", "c1000", "c5000")))
    print(f"{c:9s}| " + " | ".join(s))
print(sorted({(r["ex"], r["err"]) for r in out if "err" in r})[:12])
