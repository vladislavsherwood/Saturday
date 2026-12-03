"""LV круг 20: итоговая таблица (LV-1 / LV-2 / шаг выше / изолированные 10×) по DEV2, OLD, HOLD и 15 новым монетам; состояние «сейчас» на конец данных.
Запуск: python3 lv_r20.py"""
import datetime as dt
import json
import os
import urllib.request

import numpy as np

import lv_lib as V
import lv_r10 as R10
import lv_r11 as R11
import lv_r14 as R14
import lv_r15 as R15
import lv_r18 as R18
import st5_ev2 as E
import st5_lib as S

VARS = {"LV-1 (LC1 ×1,25)": dict(m=1.25), "LV-2 (LC1 ×2)": dict(m=2.0), "LV-2 шаг выше (LC1 ×3)": dict(m=3.0),
        "LV-2, изолированные 10×": dict(m=2.0, iso=10), "LV-2, изолированные 20×": dict(m=2.0, iso=20)}


def runv(R, p, v):
    if "iso" in v:
        return V.port(R, p, nf=1.0, w=R18.weights(R, v["m"]), L=v["iso"], cap=50, K=2, Kr=1, cross=0, rest=(R["leg"] == 1).astype(int))
    return R18.run(R, p, v["m"])


def fmt(o): return f"{'РАЗОРЕНИЕ' if o['ruined'] else format(o['cagr'], '+.0%')} / −{o['mdd']:.0%} / ликв {o['nliq']}"


if __name__ == "__main__":
    print("=== итог: рост в год / просадка / ликвидации (разорение — если есть) ===")
    sets = {pn: R11.legs_v(pn) for pn in ("DEV2", "OLD", "HOLD")}
    lc, wl = R14.legs_new(R14.ALLP, "ВСЯ"); sets["15 новых (вся история, только LC1 по классу)"] = (V.cat(lc, wl), R14.ALLP)
    for nm, v in VARS.items():
        print(f"{nm:28s} | " + " | ".join(f"{pn.split(' (')[0]}: {fmt(runv(R, p, v))}" for pn, (R, p) in sets.items()))
    # состояние «сейчас»
    print("\n=== сейчас (конец данных Binance) ===")
    try:
        req = urllib.request.Request("https://api.hyperliquid.xyz/info", data=b'{"type":"allMids"}', headers={"Content-Type": "application/json"})
        mids = json.loads(urllib.request.urlopen(req, timeout=20).read())
    except Exception as e:  # noqa: BLE001
        mids = {}; print("HL allMids недоступен:", e)
    hl = {"BTCUSDT": "BTC", "ETHUSDT": "ETH", "SOLUSDT": "SOL", "XRPUSDT": "XRP"}
    for s in V.ALL:
        d = S.load(s); t = d["t"][-1]; sg = S.roll_std(S.lr(d), 864)[-1]; z1 = S.zret(d, 12)[-1]; pl = S.plan_day(d)[-1]
        M = E.met(d); oi = E.chg(M["oi"], 12)[-1] if M is not None else np.nan
        c = R15.cls(s); line = f"{s:13s} класс {c:4.2f} план вчера {pl:+.2f} | z1ч {z1:+.1f} OI 1ч {oi * 100:+.1f}%"
        if c >= 1:
            depth = 1 - np.exp(-17 * sg); line += f" | WL: лимитка на −{depth * 100:.1f}% от закрытия свечи"
            if hl.get(s) in mids: line += f" (HL сейчас {float(mids[hl[s]]):.4g} → лимит {float(mids[hl[s]]) * (1 - depth):.4g})"
        print(line + f" | данные до {dt.datetime.utcfromtimestamp(t / 1000):%Y-%m-%d %H:%M}")
    R, p = sets["HOLD"]; F = R10.filt(R); w = R18.weights(R, 2.0); k = w > 0
    last = np.argsort(R["t_in"])[::-1]
    print("\nпоследние сделки LV в HOLD:")
    for i in [j for j in last if k[j]][:8]:
        print(f"  {dt.datetime.utcfromtimestamp(R['t_in'][i] / 1000):%Y-%m-%d %H:%M} {R['sym'][i]:12s} {'LC1' if R['leg'][i] == 0 else 'WL '} доход на номинал {(R['r'][i] - R['fund'][i]) * 100:+.1f}%")
