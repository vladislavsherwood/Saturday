"""Дневной план combo7 (как в приложении) для монет коротких графиков: cache/st5/plan7.json = {SYM: {d: [дата…], a: [act…], fam: [семья…]}}.
act дня D — решение по данным дня D (в приложении исполняется на D+1); на коротких графиках действует весь день D+1. Запуск: python3 st5_plan.py"""
import json
import os

import numpy as np

import app_combo4 as C4
import st5_lib as S

Y = {"BTCUSDT": "BTC-USD", "ETHUSDT": "ETH-USD", "SOLUSDT": "SOL-USD", "DOGEUSDT": "DOGE-USD", "XRPUSDT": "XRP-USD", "BNBUSDT": "BNB-USD", "ADAUSDT": "ADA-USD",
     "LINKUSDT": "LINK-USD", "AVAXUSDT": "AVAX-USD", "LTCUSDT": "LTC-USD", "DOTUSDT": "DOT-USD", "1000PEPEUSDT": "PEPE24478-USD", "SUIUSDT": "SUI20947-USD",
     "WIFUSDT": "WIF-USD", "NEARUSDT": "NEAR-USD", "ENAUSDT": "ENA-USD", "ZECUSDT": "ZEC-USD", "HYPEUSDT": "HYPE32196-USD", "PENGUUSDT": "PENGU34466-USD",
     "FARTCOINUSDT": "FARTCOIN-USD", "TRXUSDT": "TRX-USD", "BCHUSDT": "BCH-USD"}
coins = [(y, "btc" if y == "BTC-USD" else "alt") for y in Y.values()]
R = C4.compute(coins, "combo7")
out = {}
for s, y in Y.items():
    if y not in R: print("нет", y); continue
    r = R[y]; d = [str(x)[:10] for x in r["idx"]]; a = np.asarray(r["plan"], float)
    fam = [int(x) for x in r["fam"]]
    out[s] = {"d": d, "a": [round(float(x), 6) if np.isfinite(x) else None for x in a], "fam": fam, "defer": [int(x) for x in r["defer"]]}
    print(s, y, len(d), d[-1], "посл. act", a[-1])
json.dump(out, open(os.path.join(S.DIR, "plan7.json"), "w"))
