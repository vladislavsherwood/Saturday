"""c25: какие тикеры USDT-M есть в архиве metrics (listing S3 закрыт — проверка HEAD по 15-м числам месяцев). → scratchpad/c25/probe.json {монета: {тикер: [месяцы]}}"""
import json, urllib.request, urllib.error, time, sys
from concurrent.futures import ThreadPoolExecutor
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"
names = sorted({k.split("/")[1] for k in json.load(open(D + "px.json"))})
ALT = {"RNDR": ["RENDER"], "SKY": ["MKR"], "FTT": ["FTT"], "KAIA": ["KLAY"], "KLAY": ["KAIA"], "EPS": ["ELLIPSIS"], "SN51": ["TAO"], "XEC": ["1000XEC"], "MOG": ["1000000MOG"], "ELON": ["1000ELON", "10000ELON"], "NEXO": [], "EOS": ["EOS", "A"], "B": ["B"], "HOLO": ["HOLO"], "CELO": ["CELO"], "TON": ["TON"], "XCN": ["XCN"], "APEPE": ["1000APEPE"], "LBT": [], "BABY": ["BABY"], "TIBBIR": ["TIBBIR"], "WFI": ["WFI"]}
MON = [(y, m) for y in range(2021, 2027) for m in range(1, 13) if (y, m) >= (2021, 12)]
def head(s, d):
    u = f"https://data.binance.vision/data/futures/um/daily/metrics/{s}USDT/{s}USDT-metrics-{d}.zip"
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, method="HEAD"), timeout=30) as r: return r.status == 200
        except urllib.error.HTTPError as e:
            if e.code in (403, 404): return False
        except Exception: pass
        time.sleep(1 + k)
    return None
jobs = [(n, s, f"{y}-{m:02d}-15") for n in names for s in dict.fromkeys([n, "1000" + n, "1000000" + n] + ALT.get(n, [])) for y, m in MON]
t = time.time()
with ThreadPoolExecutor(32) as ex: res = list(ex.map(lambda j: head(j[1], j[2]), jobs))
out = {}; bad = 0
for (n, s, d), r in zip(jobs, res):
    if r is None: bad += 1
    if r: out.setdefault(n, {}).setdefault(s, []).append(d[:7])
json.dump(out, open(D + "probe.json", "w")); print(len(jobs), "запросов", round(time.time() - t), "с; ошибок", bad)
for n in names: print(n, {s: (v[0], v[-1], len(v)) for s, v in out.get(n, {}).items()})
