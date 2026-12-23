"""c25 круг 2–3: правила формы на обвалах отраслей. tune — перебор 1926–1969 + плацебо (ряд признаков сдвинут по времени); check <правила> — записанные точки на 1970–2026."""
import sys; sys.path.insert(0, "/home/user/Saturday/app")
from c25_eqlib import *
R, m = load(); P, M, sy, f = feats(R, m); T = pd.Timestamp("1970-01-01"); zone = (f["ddv"] >= 1.25) & (f["dd"] >= .25); ep = episodes(zone).values
FW = {H: target(P, H) for H in (60, 125, 250)}; tune = (P.index < T)
f["climax_quiet"] = ((f["vr"].rolling(60).max() > 2) & (f["vex"] < .5)).astype(float); f["thrust"] = (f["b_up10"].rolling(10).max() > .9).astype(float); f["washout"] = (f["b_a50"].rolling(20).min() < .05).astype(float); f["wash_thrust"] = f["thrust"] * f["washout"]
f["knife"] = (f["r20v"] < -2).astype(float); f["knife_up"] = ((f["r20v"].rolling(40).min() < -2.5) & (f["bounce"] > .3)).astype(float); f["newlow"] = (f["dlo"] * 250 < 5).astype(float); f["nolow60"] = (f["dlo"] * 250 > 60).astype(float)
def prep(mask):
    z = zone.values & mask[:, None] & (ep >= 0)[:, None]; return z
def score(sig, z, H, minobs=50):
    fw = FW[H][1].values; ok = z & np.isfinite(fw); i, j = np.nonzero(ok); e = ep[i]; y = fw[i, j]; s = sig[i, j]; K = e.max() + 1
    n = np.bincount(e, minlength=K); a = np.bincount(e, y, minlength=K); ns = np.bincount(e, s, minlength=K); b = np.bincount(e, y * s, minlength=K); g = (ns >= minobs) & (n - ns >= minobs)
    if g.sum() < 5: return None
    d = b[g] / ns[g] - a[g] / n[g]; return d.mean(), (d > 0).mean(), d.mean() / (d.std(ddof=1) / np.sqrt(len(d))), len(d), ns[g].sum() / n[g].sum(), d
def grid(z):
    G = []
    for nm, F in f.items():
        v = F.values; x = v[z & np.isfinite(v)]; u = np.unique(x[:200000])
        if len(u) <= 3: G.append((nm, ">", .5)); continue
        for q in (.1, .2, .3): G.append((nm, "<", float(np.quantile(x, q)))); G.append((nm, ">", float(np.quantile(x, 1 - q))))
    return G
sg = lambda nm, op, t, sh=0: ((lambda v: (v > t) if op == ">" else (v < t))(np.roll(f[nm].values, sh, axis=0) if sh else f[nm].values)).astype(float)
if __name__ == "__main__" and sys.argv[1] == "tune":
    z = prep(tune); G = grid(z); out = []
    for g in G:
        for H in (60, 125, 250):
            r = score(sg(*g), z, H)
            if r: out.append((*g, H, *r[:5]))
    O = pd.DataFrame(out, columns="признак знак порог H избыток доля+ t эп покр".split()); print("вариантов", len(O)); O["a"] = O.t.abs(); print(O.sort_values("a", ascending=False).head(28).round(3).to_string())
    rng = np.random.default_rng(1); n0 = tune.sum(); mx = []
    for k in range(60):  # плацебо: признаки сдвинуты по кругу внутри 1926–1969 на 2–40 лет
        s = int(rng.integers(500, n0 - 500)); b = 0
        for nm in f:
            v = f[nm].values[:n0]; w = np.vstack([np.roll(v, s, axis=0), f[nm].values[n0:]])
            for g in [x for x in G if x[0] == nm]:
                r = score(((w > g[2]) if g[1] == ">" else (w < g[2])).astype(float), z, 125)
                if r and abs(r[2]) > b: b = abs(r[2])
        mx.append(b)
    b = O[O.H == 125].a.max(); print("H 125: лучший |t|", round(b, 2), "плацебо медиана", round(np.median(mx), 2), "p95", round(np.quantile(mx, .95), 2), "доля плацебо не хуже", np.mean(np.array(mx) >= b))
if __name__ == "__main__" and sys.argv[1] == "check":
    z = prep(~tune); EP = ep
    for nm, op, t, H in (("b_dd", ">", .907, 125), ("b_dd", "<", .673, 125), ("rs60", ">", .213, 250), ("wash_thrust", ">", .5, 60)):
        r = score(sg(nm, op, t), z, H); print(nm, op, t, H, "избыток %.3f доля+ %.2f t %.2f эп %d покр %.2f" % r[:5], np.round(r[5], 2))
        for q in ((.8, .85, .93, .95) if t == .907 else (.5, .6, .75) if t == .673 else ()): x = score(sg(nm, op, q), z, H); print("   сосед", q, x and "избыток %.3f доля+ %.2f t %.2f эп %d покр %.2f" % x[:5])
    print("эпизоды", [(str(P.index[EP == k][0])[:7], str(P.index[EP == k][-1])[:7]) for k in sorted(set(EP[~tune])) if k >= 0])
