"""c29 круг 0: воспроизведение LV-1 / LV-2 на заново скачанных данных (до 30.11.2026), сравнение с found/lv-best.json. Запуск: C29_DIR=st5 python3 c29_r0.py"""
import os
os.environ.setdefault("C29_DIR", "st5")
import numpy as np
import c29_lib as L
import c29_lv as LV
import lv_lib as V
import lv_r11 as R11
import lv_r18 as R18

lg = L.Log("r0_" + os.environ["C29_DIR"]); OLDN = {("LV-1", "DEV2"): "+42% / −18%", ("LV-1", "OLD"): "+31% / −21%", ("LV-1", "HOLD"): "+5% / −9%", ("LV-2", "DEV2"): "+62% / −26%", ("LV-2", "OLD"): "+35% / −21%", ("LV-2", "HOLD"): "+9% / −12%"}
for pn in ("DEV2", "OLD", "HOLD"):
    R, p = R11.legs_v(pn); r = R["r"] - R["fund"]; F = LV.R10.filt(R)
    for g, nm in ((0, "LC1"), (1, "WL")): k = R["leg"] == g; lg(f"{pn} {nm}: сделок {k.sum()}, средняя {r[k].mean() * 1e4:+.0f} б.п." + (f"; с фильтром плана {(k & F['plan']).sum()}, {r[k & F['plan']].mean() * 1e4:+.0f} б.п." if g == 0 else ""))
    for nm, m in (("LV-1", 1.25), ("LV-2", 2.0)):
        o = R18.run(R, p, m); lg(f"   {nm} {pn}: {o['cagr']:+.1%} / −{o['mdd']:.1%}, ликвидаций {o['nliq']}, разорение {o['ruined']} | было {OLDN[nm, pn]}")
