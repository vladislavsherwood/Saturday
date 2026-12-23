"""c25: проверка тикеров: цена из метрик (OI$ / OI) к цене стенда по месяцам → множитель; дни, где отношение уходит от нормы > 15%, вырезаются (чужой контракт). Скачок уровня ликвидаций по кварталам. → scratchpad/c25/okdays.json"""
import json, glob, os, sys, numpy as np, datetime as dt, collections
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; px = json.load(open(D + "px.json")); P = {}
for k, v in px.items(): P.setdefault(k.split("/")[1], {}).update(dict(zip(v["t"], v["c"])))
day = lambda s: (dt.date.fromisoformat(s) - dt.date(1970, 1, 1)).days; ds = lambda t: str(dt.date(1970, 1, 1) + dt.timedelta(days=t)); probe = json.load(open(D + "probe.json")); OK = {}
def seg(n, tk, days, price, verbose=True):
    """доля дней, где цена контракта = 10^k × цена монеты (±15%)"""
    r = [(t, p / P[n][t]) for t, p in zip(days, price) if p and t in P[n] and P[n][t] > 0]
    if not r: return None
    m = np.array([10 ** round(np.log10(q)) if q > 0 else np.nan for _, q in r]); k = collections.Counter(m).most_common(1)[0][0]; good = [t for t, q in r if abs(q / k - 1) < .15]
    bad = len(r) - len(good); 
    if verbose and bad > 3: b = sorted(set(t for t, _ in r) - set(good)); print(f"  {n:10s} {tk:14s} множитель {k:g}: дней {len(r)}, не совпало {bad} ({ds(b[0])} … {ds(b[-1])}); совпало {ds(good[0]) if good else '-'} … {ds(good[-1]) if good else '-'}")
    return k, good
if __name__ == "__main__":
    print("metrics:")
    for n, s in probe.items():
        if n == "SN51": continue
        for tk in s:
            p = D + f"met/{tk}USDT.json"
            if not os.path.exists(p): continue
            J = {day(d): x for d, x in json.load(open(p)).items() if x}; q = seg(n, tk, list(J), [x[14] for x in J.values()])
            if q and len(q[1]) >= 60 and len(q[1]) >= .5 * len(P[n].keys() & set(J)): OK[f"{n}|{tk}"] = {"k": q[0], "t": q[1]}
    print("монет с рядом", len({k.split('|')[0] for k in OK}), "контрактов", len(OK), "дней", sum(len(v["t"]) for v in OK.values()))
    json.dump(OK, open(D + "okdays.json", "w"), default=float)
    V = json.load(open(D + "liq/vol_A.json")) if os.path.exists(D + "liq/vol_A.json") else {}; LQ = json.load(open(D + "liq/liq_A.json")); OL = {}
    print("coinalyze:")
    for k, v in V.items():
        n, s = k.split("|"); 
        if n == "SN51" or not v["t"]: continue
        q = seg(n, s, v["t"], v["c"])
        if q and len(q[1]) >= 60 and len(q[1]) >= .5 * len(P[n].keys() & set(v["t"])): OL[k] = {"k": q[0], "t": q[1]}
    json.dump(OL, open(D + "okliq.json", "w"), default=float); print("контрактов", len(OL))
    print("ликвидации / оборот (в монетах), ×1e-4, медиана по кварталам (лонги+шорты)"); 
    for n in ("BTC", "ETH", "SOL", "DOGE", "XRP", "XMR"):
        k = next((k for k in V if k.startswith(n + "|")), None)
        if not k: continue
        vv = dict(zip(V[k]["t"], V[k]["v"])); q = collections.defaultdict(list)
        for t, l, s in zip(LQ[k]["t"], LQ[k]["l"], LQ[k]["s"]):
            if vv.get(t): d = ds(t); q[f"{d[2:4]}Q{(int(d[5:7]) - 1) // 3 + 1}"].append((l + s) / vv[t] * 1e4)
        print(n, " ".join(f"{a}:{np.median(b):.1f}" for a, b in q.items()))
