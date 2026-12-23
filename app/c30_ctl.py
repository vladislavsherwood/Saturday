"""c30: ряд OI / лонг-шорт из перекачанного архива → scratchpad/c30/arch.json {t, oidd, lsr, ls} (для c30_r4.js). Запуск: python3 c30_ctl.py"""
import json, os
import numpy as np, pandas as pd
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; z = np.load(os.path.dirname(os.path.abspath(__file__)) + "/cache/st5f/BTCUSDT_met.npz"); d = pd.DataFrame({"oi": z["oi"], "ls": z["ls_acc"]}, index=pd.to_datetime(z["t"], unit="ms")); g = d.groupby(d.index.normalize())
q = g.oi.last(); L = np.nan; o = []
for v in q: L = L if (v > 0 and v < .7 * L) else (v if v > 0 else L); o.append(L)
o = pd.Series(o, q.index); dd = (o / o.rolling(30, min_periods=1).max() - 1) * 100; ls = g.ls.mean(); lsr = ls / ls.rolling(90).mean()
json.dump({"t": [int(x) for x in (q.index - pd.Timestamp("1970-01-01")).days], "oidd": [None if pd.isna(v) else round(float(v), 5) for v in dd], "lsr": [None if pd.isna(v) else round(float(v), 5) for v in lsr]}, open(SP + "c30/arch.json", "w")); print(len(dd))
