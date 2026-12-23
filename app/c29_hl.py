"""c29: исполнились бы лимитки WL на самой Hyperliquid? 5-мин свечи HL за последние ~17 дней против Binance: насколько глубже фитили Binance. Запуск: python3 c29_hl.py"""
import json
import urllib.request

import numpy as np

import c29_lib as L
import c29_lv as LV

S = LV.S; lg = L.Log("hl"); T1 = 1797897600000; tot = [0, 0, 0]
for s, h in (("BTCUSDT", "BTC"), ("ETHUSDT", "ETH"), ("SOLUSDT", "SOL"), ("XRPUSDT", "XRP")):
    rq = urllib.request.Request("https://api.hyperliquid.xyz/info", data=json.dumps({"type": "candleSnapshot", "req": {"coin": h, "interval": "5m", "startTime": T1 - 20 * 86400000, "endTime": T1}}).encode(), headers={"Content-Type": "application/json"})
    x = json.loads(urllib.request.urlopen(rq, timeout=30).read()); H = {int(c["t"]): (float(c["o"]), float(c["l"]), float(c["c"])) for c in x}
    d = S.load(s); sg = S.roll_std(S.lr(d), 864); t = d["t"]; i = np.array([k for k in range(1, len(t)) if int(t[k]) in H and int(t[k - 1]) in H])
    b = np.log(d["l"][i] / d["c"][i - 1]) / sg[i - 1]; hh = np.array([np.log(H[int(t[k])][1] / H[int(t[k - 1])][2]) for k in i]) / sg[i - 1]
    f = [f"−{z}σ: Binance {int((b < -z).sum())}, из них и на HL {int(((b < -z) & (hh < -z)).sum())}, только HL {int(((b >= -z) & (hh < -z)).sum())}" for z in (4, 6, 8, 17)]; lg(f"{h}: общих свечей {len(i)}; фитиль глубже " + " | ".join(f) + f" | самый глубокий Binance {b.min():.1f}σ")
