"""c23 круг 2: одиночные признаки с порогом — подбор порога на остальных падениях, проверка на отложенном (leave-one-out).
Мера T = лог(цена / минимум ±180 дней вокруг): штрафует и «рано», и «поздно». Выигрыш = T случайного дня той же просадки того же падения − T на сигнале."""
from c23_ev import *
P = Log("r2"); F = [f for f, _, _ in FOLDS]; ok = lab_ok()
m2 = pd.Series([c.iloc[max(0, i - 180):i + 181].min() for i in range(len(c))], index=IDX); T = np.log(c / m2)
# ожидание T по просадке внутри падения (окно ±5 п.п.)
base = pd.Series(np.nan, index=IDX)
for f in F:
    ix = IDX[(ok & (fold == f))]; dv, tv = dd[ix].values, T[ix].values
    base[ix] = [tv[np.abs(dv - x) < .05].mean() for x in dv]
gain = (base - T); gz = pd.Series({f: T[ok & (fold == f)].mean() for f in F})
Xs = X.shift(1)  # исполнение на следующий день
ix = {f: np.where((ok & (fold == f)).values)[0] for f in F}; tv, gv = T.values, gain.values
QS = [.05, .1, .15, .2, .3]
def lobo(v):
    """→ по отложенным падениям: (доля дней, T сигнал, T зоны, выигрыш к просадке), выбранные пороги"""
    av = {f: v[i] for f, i in ix.items() if np.isfinite(v[i]).sum() > 40}; fs = list(av); out = {}
    if len(fs) < 4: return None
    for h in fs:
        tr = [f for f in fs if f != h]; pool = np.concatenate([av[f][np.isfinite(av[f])] for f in tr]); best = None
        for sg in (1, -1):
            for q in QS:
                th = np.quantile(pool * sg, q); r = []
                for f in tr:
                    s = av[f] * sg <= th
                    if s.sum() >= 5: r.append(gz[f] - tv[ix[f]][s].mean())
                if len(r) >= max(3, len(tr) - 1):
                    u = np.mean(r) * .5 + np.min(r) * .5
                    if best is None or u > best[0]: best = (u, sg, th)
        if best is None: out[h] = None; continue
        s = av[h] * best[1] <= best[2]; k = ix[h][s]
        out[h] = (s.mean(), tv[k].mean() if len(k) else np.nan, gz[h], np.nanmean(gv[k]) if len(k) else np.nan, best[1], best[2])
    return out
rows = []
for k in X.columns:
    o = lobo(Xs[k].values)
    if not o: continue
    d = {h: (r[2] - r[1]) if r and r[0] >= .01 else np.nan for h, r in o.items()}; g = {h: r[3] if r and r[0] >= .01 else np.nan for h, r in o.items()}
    a = np.array(list(d.values()), float); b = np.array(list(g.values()), float); m = np.isfinite(a)
    if m.sum() < 3: continue
    rows.append((k, len(o), m.sum(), (a[m] > 0).sum(), a[m].mean(), np.nanmean(b), (b[m] > 0).sum(), a[m].min(), d, g, o))
rows.sort(key=lambda r: -(r[4] + r[5]) * (r[3] / r[1]))
P("признаков проверено:", len(rows), "| колонки: падений с сигналом / всего, лучше зоны, средний выигрыш к зоне, к случайному дню той же просадки (лучше в N), худшее падение | выигрыш по падениям", F)
for r in rows[:60]:
    s = next(x for x in r[10].values() if x); P(f"{r[0]:26s} {GRP[r[0]]:10s} {r[2]}/{r[1]} лучше {r[3]} | зона {r[4]:+.2f} просадка {r[5]:+.2f} ({r[6]}) худшее {r[7]:+.2f} | " + " ".join(f"{r[8].get(f, np.nan):+.2f}" if r[8].get(f, np.nan) == r[8].get(f, np.nan) else "  —  " for f in F) + f" | {'<' if s[4] > 0 else '>'} {s[5]*s[4]:.3g}")
allg = np.array([r[5] for r in rows]); P(f"все признаки: медиана выигрыша к просадке {np.nanmedian(allg):+.3f}, доля > 0 {np.mean(allg > 0):.2f}")
# плацебо
rg = np.random.default_rng(2); best = []
for s in rg.integers(700, len(X) - 700, 10):
    z = []
    for k in X.columns[::4]:
        o = lobo(np.roll(Xs[k].values, int(s)))
        if not o: continue
        a = np.array([r[2] - r[1] if r and r[0] >= .01 else np.nan for r in o.values()]); b = np.array([r[3] if r and r[0] >= .01 else np.nan for r in o.values()]); m = np.isfinite(a)
        if m.sum() >= 3: z.append((np.mean(a[m]) + np.nanmean(b)) * (a[m] > 0).sum() / len(o))
    best.append(sorted(z)[::-1][:3])
P("плацебо (сдвиг по времени, 1/4 признаков): лучшие итоговые счёты", [[round(x, 2) for x in b] for b in best]); P("лучшие настоящие счёты:", [round((r[4] + r[5]) * r[3] / r[1], 2) for r in rows[:15]])
pd.to_pickle(rows, W + "r2.pkl")
