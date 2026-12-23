"""c25: скачки уровня ликвидаций. Уровень = (лонги + шорты) $ / OI $ (или к |доходности| дня), по месяцам; сравнение Binance / Bybit / OKX."""
import json, numpy as np, datetime as dt, collections, sys
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; ds = lambda t: str(dt.date(1970, 1, 1) + dt.timedelta(days=int(t)))
px = json.load(open(D + "px.json")); P = {}
for k, v in px.items(): P.setdefault(k.split("/")[1], {}).update(dict(zip(v["t"], v["c"])))
R = {}
for e in ("A", "6", "3"):
    try: L = json.load(open(D + f"liq/liq_{e}.json"))
    except FileNotFoundError: continue
    a = {k: v for k, v in L.items() if v["t"]}; print(e, "тикеров с рядом", len(a), "начало:", collections.Counter(ds(v["t"][0])[:4] for v in a.values())); R[e] = a
O = {k: v for k, v in json.load(open(D + "liq/oi_A.json")).items() if v["t"]}; print("OI начало", collections.Counter(ds(v["t"][0])[:7] for v in O.values()).most_common(6))
for e in R:
    # медиана по монетам: ликвидации$ дня / цена хода: уровень = медиана месяца log10(l+s) минус медиана того же монеты за весь ряд
    M = collections.defaultdict(list)
    for k, v in R[e].items():
        n = k.split("|")[0]; p = P.get(n, {})
        if n not in ("BTC", "ETH", "SOL", "DOGE", "XRP", "BNB", "ADA", "LTC", "LINK", "AVAX", "DOT", "BCH", "ETC", "ATOM", "FIL", "XLM", "TRX"): continue
        q = collections.defaultdict(list)
        for t, l, s in zip(v["t"], v["l"], v["s"]):
            if t in p and t - 1 in p and l + s > 0:
                r = abs(np.log(p[t] / p[t - 1])) + .01; q[ds(t)[:7]].append(np.log10((l + s) * p[t] / r))
        for m, x in q.items(): M[m].append(np.median(x))
    print(e, "log10(ликв$/ход), медиана по 17 крупным:", " ".join(f"{m[2:]}:{np.median(x):.2f}" for m, x in sorted(M.items())))
for n in ("BTC", "SOL"):
    k = n + "|" + n + "USDT_PERP.A"; v = R["A"][k]; i = [j for j, t in enumerate(v["t"]) if "2026-03-15" <= ds(t) <= "2026-05-15"]; print(n, [(ds(v["t"][j])[5:], round((v["l"][j] + v["s"][j]) * P[n].get(v["t"][j], np.nan) / 1e6, 1)) for j in i][::2])
