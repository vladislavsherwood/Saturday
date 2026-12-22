"""c23 диагноз (часть 1): эпизоды «потрачено > 30% резерва» и взносы по правилу C (c18): дата, цена BTC, насколько ниже упала потом. → scratchpad/c23/d1.txt"""
import json, numpy as np, pandas as pd
W = "/tmp/claude-0/s/340590105700/scratchpad/c23/"
d = json.load(open(W + "base.json")); D = lambda t: str(pd.Timestamp("1970-01-01") + pd.Timedelta(days=int(t)))[:10]
b = d["btc"]; T = np.array(b["t"]).astype(int); c = np.array(b["c"]); l = np.array(b["l"]); I = {t: i for i, t in enumerate(T)}
f = open(W + "d1.txt", "w")
def P(*a): s = " ".join(map(str, a)); print(s); f.write(s + "\n")
# дно цикла: минимум (low) от максимума до следующего обновления максимума / конца
ath = np.maximum.accumulate(c); LOW = np.empty(len(c)); LT = np.empty(len(c), int)
i = 0
while i < len(c):
    j = i
    while j + 1 < len(c) and ath[j + 1] == ath[i]: j += 1
    for k in range(i, j + 1): m = k + int(np.argmin(l[k:j + 1])); LOW[k] = l[m]; LT[k] = m
    i = j + 1
def fw(i):
    r = []
    for h in (30, 90, 180): r.append(f"{100*(l[i:i+h+1].min()/c[i]-1):.0f}%" + ("" if i + h < len(c) else "*"))
    return f"BTC {c[i]:.0f} (−{100*(1-c[i]/ath[i]):.0f}% от макс) | ниже потом 30/90/180: {'/'.join(r)} | до дна цикла {100*(LOW[i]/c[i]-1):.0f}% через {LT[i]-i} дн ({D(T[LT[i]])}, {LOW[i]:.0f})"
for key in ("pf_2018-01-01", "pf_2022-02-01"):
    r = d[key]; t = [x[0] for x in r]; P("==", key, "— эпизоды: за ≤ 10 дн потрачено > 30% резерва (резерв был ≥ 20% портфеля)")
    k = 1
    while k < len(r):
        c0 = r[k][1]; sh = r[k - 1][4]
        if c0 > 0 and sh >= .2:
            sp = 0; e = None; fm = {}
            for m in range(k, min(k + 10, len(r))):
                sp += r[m][2]
                for a, v in r[m][6].items(): fm[a] = fm.get(a, 0) + v
                if sp > .3 * c0: e = m; break
            if e is not None and r[k][2] > .02 * c0:
                # продолжаем копить до 30 дн
                for m in range(e + 1, min(k + 30, len(r))):
                    sp += r[m][2]
                    for a, v in r[m][6].items(): fm[a] = fm.get(a, 0) + v
                i = I[t[k]]; top = sorted(fm.items(), key=lambda x: -x[1])[:3]
                P(f"{D(t[k])} резерв {100*sh:.0f}% → потрачено за 30 дн {100*min(1, sp/c0):.0f}% [{', '.join(f'{a} {100*v/sp:.0f}%' for a, v in top)}] страх {b['fng'][i-1] or float('nan'):.0f} | {fw(i)}")
                k += 30; continue
        k += 1
    P("-- взносы по правилу C (BTC > 50% ниже максимума и резерв < 5%), первые дни эпизодов (разрыв > 60 дн)")
    last = -999
    for k in range(1, len(r)):
        i = I[t[k]]
        if 1 - c[i - 1] / ath[i - 1] > .5 and r[k - 1][4] < .05:
            if t[k] - last > 60: P(f"C {D(t[k])} | {fw(i)}")
            last = t[k]
f.close()
