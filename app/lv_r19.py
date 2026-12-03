"""LV круг 19: худшие дни истории, по годам, без 10 лучших дней; LV-1 (LC1 ×1,25) и LV-2 (LC1 ×2) против «наивного большого плеча» (изолированная, 5% счёта маржи на сделку, 10×/20×, все монеты). Запуск: python3 lv_r19.py"""
import datetime as dt

import numpy as np

import lv_lib as V
import lv_r11 as R11
import lv_r18 as R18

DAYS = ["2020-03-12", "2020-03-13", "2021-05-19", "2021-12-04", "2022-05-12", "2022-06-13", "2022-11-09", "2024-04-13", "2024-08-05", "2025-02-03", "2025-04-07",
        "2025-10-10", "2025-10-11"]


def dnum(s): return (dt.date.fromisoformat(s) - dt.date(1970, 1, 1)).days


def per_day(o, p):
    d0 = p[0] // 86400000; c = o["daily"]; lw = o["dlow"]; prev = np.r_[1.0, c[:-1]]
    return d0, c / prev - 1, lw / prev - 1


def yearly(o, p):
    d0, ret, _ = per_day(o, p); yrs = {}
    for i, r in enumerate(ret):
        y = (dt.date(1970, 1, 1) + dt.timedelta(days=int(d0 + i))).year; yrs[y] = yrs.get(y, 1.0) * (1 + r)
    ex = np.sort(ret)[::-1][10:]; yn = (p[1] - p[0]) / 86400000 / 365.25
    return {y: v - 1 for y, v in yrs.items()}, np.prod(1 + ex) ** (1 / yn) - 1


if __name__ == "__main__":
    data = {pn: R11.legs_v(pn) for pn in ("OLD", "DEV2", "HOLD")}
    variants = {"LV-1": lambda R, p: R18.run(R, p, 1.25), "LV-2": lambda R, p: R18.run(R, p, 2.0),
                "наивное 10× изол.": lambda R, p: V.port(R, p, m=0.05, L=10, cap=50, K=64, cross=0, rest=(R["leg"] == 1).astype(int)),
                "наивное 20× изол.": lambda R, p: V.port(R, p, m=0.05, L=20, cap=50, K=64, cross=0, rest=(R["leg"] == 1).astype(int))}
    res = {}
    for pn, (R, p) in data.items():
        for nm, f in variants.items():
            o = f(R, p); res[(pn, nm)] = o
            print(V.pline(f"[{pn}] {nm}", o))
            if nm.startswith("LV"):
                ys, ex = yearly(o, p)
                print(f"      по годам: " + " ".join(f"{y}:{v:+.0%}" for y, v in sorted(ys.items())) + f" | без 10 лучших дней: {ex:+.0%} в год")
    print("\n=== худшие дни: изменение счёта за день (закрытие / худший момент) ===")
    for ds in DAYS:
        dn = dnum(ds); s = f"{ds}:"
        for nm in variants:
            for pn, (R, p) in data.items():
                d0 = p[0] // 86400000
                if not (0 <= dn - d0 < (p[1] - p[0]) // 86400000): continue
                o = res[(pn, nm)]; _, ret, low = per_day(o, p); i = dn - d0
                if o["ruined"] and o["ruin_day"] is not None and dn > o["ruin_day"]: s += f" | {nm}: уже разорён"; continue
                s += f" | {nm}: {ret[i]:+.0%} / {low[i]:+.0%}" if i < len(ret) else ""
        print(s)
    # худшие 5 дней LV-2 в каждом периоде
    for pn, (R, p) in data.items():
        o = res[(pn, "LV-2")]; d0, ret, low = per_day(o, p); j = np.argsort(low)[:5]
        print(f"[{pn}] 5 худших дней LV-2 (по худшему моменту):", ", ".join(f"{dt.date(1970, 1, 1) + dt.timedelta(days=int(d0 + i))} {low[i]:+.0%}" for i in j))
