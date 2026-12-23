"""c36: сводка сетки плеча. Клетка: ликвидации без стресса/−20%/−30%, з — запас, Δ — худшее по сдвигам изменение лога медианы к нынешней схеме 2/1,45/1,45 того же набора."""
import glob, json, math
O = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c36/"; R = {}
for f in glob.glob(O + "s*.json"): R.update(json.load(open(f)))
P = ["U", "P9", "B", "M", "P2+BTC", "P3+BTC"]; Z = list(dict.fromkeys(k.split("|")[2] for k in R))
for nm in ("base", "А+Б+В1"):
    print("==", nm)
    for z in Z:
        r = []; tot = [0, 0, 0]
        for p in P:
            o, b = R.get(f"{p}|{nm}|{z}"), R.get(f"{p}|{nm}|2/1.45/1.45")
            if not o: continue
            l = [sum(o[x][k] for x in o) for k in ("liq", "l20", "l30")]; tot = [a + c for a, c in zip(tot, l)]
            r.append(f"{p} {l[0]}/{l[1]}/{l[2]} з{min(o[x]['lvl'] for x in o):.2f} {min(math.log((1 + o[x]['med'] / 100) / (1 + b[x]['med'] / 100)) for x in o):+.2f}")
        print(f"{z:16s} Σ{tot} " + " | ".join(r))
