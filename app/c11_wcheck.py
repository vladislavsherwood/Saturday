"""Сверка цен в дни срабатывания фитилей (c11): для каждого кандидата из c11_wcheck.js пересчитать срабатывание по ценам биржи —
опорная цена = закрытие биржи в день обновления лесенки, минимум = минимум биржи в день срабатывания (UTC).
Источники: Binance спот 1d (data.binance.vision), иначе Hyperliquid 1d (candleSnapshot). Кэш cache/c11_wx/. Запуск: python3 c11_wcheck.py"""
import io
import json
import os
import time
import urllib.request
import zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c11/"
CA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "c11_wx"); os.makedirs(CA, exist_ok=True)
EV = json.load(open(SP + "wcheck_events.json"))


def get(url, path, post=None):
    if os.path.exists(path): return open(path, "rb").read() or None
    for k in range(4):
        try:
            req = urllib.request.Request(url, data=post, headers={"Content-Type": "application/json"} if post else {})
            with urllib.request.urlopen(req, timeout=60) as r: b = r.read()
            open(path, "wb").write(b); return b
        except urllib.error.HTTPError as e:
            if e.code in (404, 400): open(path, "wb").close(); return None
            time.sleep(2 ** k)
        except Exception:  # noqa: BLE001
            time.sleep(2 ** k)
    return None


def binance(nm, months):
    out = {}
    def one(ym):
        s = f"{nm}USDT"; b = get(f"https://data.binance.vision/data/spot/monthly/klines/{s}/1d/{s}-1d-{ym}.zip", os.path.join(CA, f"bn_{s}_{ym}.zip"))
        if not b: return []
        z = zipfile.ZipFile(io.BytesIO(b)); rows = []
        for ln in z.read(z.namelist()[0]).decode().splitlines():
            x = ln.split(",")
            if not x[0].isdigit(): continue
            ts = int(x[0]); ts = ts // 1000 if ts > 10 ** 14 else ts   # с 2025 г. метки в микросекундах
            rows.append((ts // 86400000, float(x[3]), float(x[4])))
        return rows
    with ThreadPoolExecutor(8) as ex:
        for rows in ex.map(one, sorted(months)):
            for d, lo, cl in rows: out[d] = (lo, cl)
    return out


def hyper(nm):
    out = {}
    for coin, mul in ((nm, 1), ("k" + nm, 1000)):
        b = get("https://api.hyperliquid.xyz/info", os.path.join(CA, f"hl_{coin}.json"),
                json.dumps({"type": "candleSnapshot", "req": {"coin": coin, "interval": "1d", "startTime": 1500000000000, "endTime": 1800000000000}}).encode())
        try: js = json.loads(b) if b else []
        except Exception: js = []  # noqa: BLE001
        if js:
            for k in js: out[int(k["t"]) // 86400000] = (float(k["l"]) / mul, float(k["c"]) / mul)
            return out
    return out


def ym(day):
    d = date.fromordinal(date(1970, 1, 1).toordinal() + day); return f"{d.year}-{d.month:02d}"


by = defaultdict(list)
for e in EV: by[e["nm"]].append(e)
res = []; src_n = defaultdict(int)


def coin(nm):
    es = by[nm]; months = set()
    for e in es:
        back = (e["day"] - 1 + e["f"]) % 3; e["dref"] = e["day"] - 1 - back; months |= {ym(e["day"]), ym(e["dref"])}
    B = binance(nm, months); src = "binance"
    if not any(e["day"] in B and e["dref"] in B for e in es):
        B = hyper(nm); src = "hyperliquid"
    return nm, src, B, es


with ThreadPoolExecutor(4) as ex:
    for nm, src, B, es in ex.map(coin, list(by)):
        for e in es:
            if e["day"] in B and e["dref"] in B:
                lo, _ = B[e["day"]]; _, cref = B[e["dref"]]; lv = cref * (1 - e["k"])
                res.append({**e, "src": src, "ex_low": lo, "ex_ref": cref, "ex_lv": lv, "ok": lo <= lv * (1 + 1e-9)}); src_n[src] += 1
            else:
                res.append({**e, "src": "нет данных"}); src_n["нет данных"] += 1

json.dump(res, open(SP + "wcheck_res.json", "w"))
chk = [r for r in res if "ok" in r]
print(f"срабатываний {len(res)}; сверено {len(chk)} (Binance {src_n['binance']}, Hyperliquid {src_n['hyperliquid']}), без данных биржи {src_n['нет данных']}")
for k in (0.25, 0.4, 0.6):
    x = [r for r in chk if r["k"] == k]
    if x: print(f"  уровень −{k:.0%}: сверено {len(x)}, подтверждено биржей {sum(r['ok'] for r in x)} ({sum(r['ok'] for r in x) / len(x):.0%})")
bad = [r for r in chk if not r["ok"]]
print(f"не подтверждено {len(bad)} из {len(chk)} ({len(bad) / max(1, len(chk)):.1%})")
# насколько биржа не дошла до уровня
import statistics as st
if bad:
    gap = sorted((r["ex_low"] / r["ex_lv"] - 1) * 100 for r in bad)
    print(f"  не дошла до уровня: медиана {st.median(gap):.1f}%, 90-й перцентиль {gap[int(len(gap) * 0.9)]:.1f}%, максимум {gap[-1]:.0f}%")
# расхождение минимумов и опорных цен стенд/биржа
dl = sorted((r["low"] / r["ex_low"] - 1) * 100 for r in chk); dr = sorted((r["ref"] / r["ex_ref"] - 1) * 100 for r in chk)
print(f"минимум стенда к бирже: медиана {st.median(dl):+.2f}%, 5% {dl[len(dl) // 20]:+.1f}%, 95% {dl[len(dl) * 19 // 20]:+.1f}%")
print(f"опорное закрытие стенда к бирже: медиана {st.median(dr):+.2f}%, 5% {dr[len(dr) // 20]:+.1f}%, 95% {dr[len(dr) * 19 // 20]:+.1f}%")
mine = {"BTC", "ETH", "SOL", "DOGE", "PEPE", "ENA", "ZEC", "PENGU", "HYPE", "PUMP", "XMR", "FARTCOIN", "USELESS", "LIT"}
print("\nмонеты пользователя:")
for nm in sorted(mine):
    x = [r for r in res if r["nm"] == nm]
    if not x: continue
    c = [r for r in x if "ok" in r]
    print(f"  {nm}: срабатываний {len(x)}, сверено {len(c)} ({c[0]['src'] if c else '—'}), подтверждено {sum(r['ok'] for r in c)}" +
          ("; не подтверждены: " + ", ".join(f"{datetime.fromtimestamp(r['day'] * 86400, timezone.utc):%Y-%m-%d} −{r['k']:.0%} (биржа {r['ex_low']:.6g} > {r['ex_lv']:.6g})" for r in c if not r['ok'])[:600] if any(not r['ok'] for r in c) else ""))
worst = defaultdict(lambda: [0, 0])
for r in chk: worst[r["nm"]][0] += 1; worst[r["nm"]][1] += (not r["ok"])
print("\nмонеты с наибольшей долей неподтверждённых (≥ 5 сверено):")
for nm, (n, b) in sorted(worst.items(), key=lambda x: -x[1][1] / x[1][0])[:15]:
    if n >= 5: print(f"  {nm}: {b}/{n}")
