"""c35: Hyperliquid — когда монета реально торговалась (дневные свечи с объёмом, включая снятые), фандинг HL для нужных монет/дат, стакан сейчас. Только чтение открытого API, без ключей.
Запуск: python3 c35_hl.py candles | funding (список блоков — hl_need.txt) | book"""
import json
import os
import sys
import time

import numpy as np
import requests

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c35/"; S = requests.Session()


def q(b):
    for k in range(9):
        try:
            r = S.post("https://api.hyperliquid.xyz/info", json=b, timeout=40)
            if r.ok: return r.json()
        except requests.RequestException: pass
        time.sleep(min(60, 3 * 2 ** k))
    raise RuntimeError(str(b))


if __name__ == "__main__":
    m = sys.argv[1]; U = q({"type": "meta"})["universe"]
    if m == "candles":
        D = {}
        for u in U:
            x = q({"type": "candleSnapshot", "req": {"coin": u["name"], "interval": "1d", "startTime": 1600000000000, "endTime": 1798000000000}}); D[u["name"]] = dict(del_=bool(u.get("isDelisted")), lev=u["maxLeverage"], k=[[c["t"], float(c["c"]), float(c["v"]) * float(c["c"]), c["n"]] for c in x if c["n"] > 0]); time.sleep(.8)
        json.dump(D, open(SP + "hl_day.json", "w")); print("монет", len(D))
    if m == "funding":
        p = SP + "hl_fund.json"; D = json.load(open(p)) if os.path.exists(p) else {}; N = [ln.split() for ln in open(SP + "hl_need.txt")]; t0 = time.time()
        for n, (c, a) in enumerate(N):
            if f"{c} {a}" in D: continue
            D[f"{c} {a}"] = [[x["time"], float(x["fundingRate"])] for x in q({"type": "fundingHistory", "coin": c, "startTime": int(a), "endTime": int(a) + 20 * 86400000 - 1})]; time.sleep(1.6)
            if n % 100 == 0: json.dump(D, open(p, "w")); print(n, len(N), round(time.time() - t0), flush=True)
        json.dump(D, open(p, "w")); print("готово")
    if m == "book":
        B = {u["name"]: q({"type": "l2Book", "coin": u["name"]}).get("levels") for u in U if not u.get("isDelisted")}; json.dump(dict(t=time.time(), b=B, ctx=q({"type": "metaAndAssetCtxs"})), open(SP + "hl_book.json", "w")); print("стаканов", len(B))
