"""c25: дневные ликвидации (и OI, объём) по монетам из Coinalyze. Ключ подставляет прокси сервера (здесь только заглушка). Лимит 40 обращений в минуту (каждый тикер — обращение).
Выход scratchpad/c25/liq/<вид>_<биржа>.json {монета: {тикер, t: [день], ...}}; последний (незаконченный) день отброшен. Величины — в монетах контракта: с convert_to_usd=true архив отдаёт только ~1500 дней. Запуск: python3 -I c25_liq.py <вид liq|oi|vol> <код биржи A|6|3|4>"""
import json, sys, time, urllib.request, urllib.error, os
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"
kind, exg = sys.argv[1:3]; EP = {"liq": ("liquidation-history", ""), "oi": ("open-interest-history", ""), "vol": ("ohlcv-history", "")}[kind]
names = sorted({k.split("/")[1] for k in json.load(open(D + "px.json"))}); M = [m for m in json.load(open(D + "liq/markets.json")) if m["exchange"] == exg and m["is_perpetual"] and m["quote_asset"] == "USDT"]
ALT = {"RNDR": ["RENDER"], "SKY": ["MKR"], "KAIA": ["KLAY"], "EOS": ["A"], "HNT": [], "ELON": ["10000ELON", "1000ELON"]}
by = {}
for m in M: by.setdefault(m["base_asset"].upper(), []).append(m); by.setdefault(m["symbol_on_exchange"].upper().replace("USDT", "").strip("-_").replace("-SWAP", ""), []).append(m)
want = []
for n in names:
    seen = set()
    for c in [n, "1000" + n, "1000000" + n, n + "1000"] + ALT.get(n, []):
        for m in by.get(c.upper(), []):
            if m["symbol"] not in seen: seen.add(m["symbol"]); want.append((n, m["symbol"]))
out = f"{D}liq/{kind}_{exg}.json"; J = json.load(open(out)) if os.path.exists(out) else {}; todo = [(n, s) for n, s in want if f"{n}|{s}" not in J]
print(kind, exg, "тикеров", len(want), "осталось", len(todo), flush=True); NOW = int(time.time()) // 86400 * 86400
B = 10
for i in range(0, len(todo), B):
    q = todo[i:i + B]; u = f"https://api.coinalyze.net/v1/{EP[0]}?symbols={','.join(s for _, s in q)}&interval=daily&from=1546300800&to={int(time.time())}{EP[1]}"
    for k in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"api_key": "placeholder"}), timeout=90) as r: R = json.load(r)
            break
        except urllib.error.HTTPError as e:
            w = float(e.headers.get("Retry-After") or 20); print("HTTP", e.code, "жду", w, flush=True); time.sleep(w + 1)
        except Exception as e: print("сбой", type(e).__name__, flush=True); time.sleep(5)
    else: print("не вышло", q); continue
    got = {r["symbol"]: [x for x in r["history"] if x["t"] < NOW] for r in R}
    for n, s in q: J[f"{n}|{s}"] = {k: [x[k] // 86400 if k == "t" else x[k] for x in got.get(s, [])] for k in ({"liq": "tls", "oi": "tohlc", "vol": ["t", "o", "h", "l", "c", "v", "bv", "tx", "btx"]}[kind])}
    json.dump(J, open(out, "w"), separators=(",", ":")); time.sleep(B * 60 / 38)
print("готово", len(J), flush=True)
