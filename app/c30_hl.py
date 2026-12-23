"""c30: дневные минимумы перпов Hyperliquid (открытый candleSnapshot, без ключа) → scratchpad/c30/hl_1d.json {монета: {номер дня: минимум}}. Запуск: python3 c30_hl.py"""
import json, sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from exec.hl_info import info
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c30/"; o = {}
for c in "BTC ETH SOL DOGE PEPE ENA ZEC PENGU HYPE PUMP XMR FARTCOIN USELESS LIT".split():
    try: r = info({"type": "candleSnapshot", "req": {"coin": "kPEPE" if c == "PEPE" else c, "interval": "1d", "startTime": 1600000000000, "endTime": int(time.time() * 1000)}}); m = 1000 if c == "PEPE" else 1; o[c] = {str(x["t"] // 86400000): float(x["l"]) / m for x in r}; print(c, len(r), time.strftime("%Y-%m-%d", time.gmtime(r[0]["t"] / 1000)) if r else "")
    except Exception as e: print(c, "ошибка", e)  # noqa: BLE001
    time.sleep(1)
json.dump(o, open(SP + "hl_1d.json", "w"))
