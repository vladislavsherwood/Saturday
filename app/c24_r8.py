"""c24 круг 8: замена / добавка / обязательное условие из 210 рядов (перцентиль по прошлому) к счёту 11; вложенная проверка (выбор без падения → проверка на нём) и плацебо (кандидаты сдвинуты по времени)."""
from c24_ev import *
import sys
from multiprocessing import Pool
Y0 = pctpanel().values; a = A.values; N0 = np.isfinite(a); S0 = np.nansum(a, 1); C0 = N0.sum(1); KC = list(X.columns); TH = (.5, .55, .6, .65); SD = [(-1, .1), (-1, .2), (-1, 1/3), (-1, .5), (1, .5), (1, 2/3), (1, .8), (1, .9)]; MOD = list(range(11)) + ["+", "и"]
def confs(Y):
    """→ список (k, сторона, режим, порог), массив [конфигурация, 6 падений, 6 чисел]"""
    K, O = [], []; az = np.nan_to_num(a)
    for k in range(Y.shape[1]):
        v = Y[:, k]; f = np.isfinite(v)
        for q, (sd, t) in enumerate(SD):
            x = np.where(f, (v < t) if sd < 0 else (v > t), 0).astype(float)
            for m in MOD:
                if m == "и": s, n = S0, C0
                elif m == "+": s, n = S0 + x, C0 + f
                else: s, n = S0 - az[:, m] + x, C0 - N0[:, m] + f
                r = np.where(n >= 6, s / np.maximum(n, 1), -1)
                for h in TH:
                    z = r >= h - 1e-9
                    if m == "и": z = z & ((x > 0) | ~f)
                    K.append((k, q, m, h)); O.append(ev2(z))
    return K, np.array(O)
def JJ(O, w): s = O[:, w].sum(1); d = np.maximum(1, s[:, 3]); return s[:, 0] - s[:, 1] - .5 * s[:, 4] / d + .5 * s[:, 5] / d
def nested(O):  # сумма по отложенным падениям [поймано, ложных, …], выбранные конфигурации
    out = np.zeros(6); ch = []
    for h in range(6): w = [i for i in range(6) if i != h]; b = int(np.argmax(JJ(O, w))); ch.append(b); out += O[b, h]
    return out, ch
def one(seed):
    rg = np.random.default_rng(seed); Y = np.stack([np.roll(Y0[:, k], int(rg.integers(500, 5000))) for k in range(Y0.shape[1])], 1); K, O = confs(Y); o, _ = nested(O); s = O.sum(1); return o[0], o[1], JJ(O, list(range(6))).max(), s[:, 1][s[:, 0] >= 4].min() if (s[:, 0] >= 4).any() else 9
if __name__ == "__main__":
    P = Log("r8"); K, O = confs(Y0); s = O.sum(1); nm = lambda b: f"{KC[K[b][0]]} {'<' if SD[K[b][1]][0] < 0 else '>'} {SD[K[b][1]][1]:.2f} " + (f"вместо «{NM[K[b][2]]}»" if isinstance(K[b][2], int) else "добавить" if K[b][2] == "+" else "обязательное") + f", счёт ≥ {K[b][3]}"
    base = [ev2(np.nan_to_num(S.values, nan=-1) >= h - 1e-9) for h in TH]; P("исходный:", " || ".join(f"≥{h} {int(o.sum(0)[0])}/5, ложных {int(o.sum(0)[1])}" for h, o in zip(TH, base))); P("вариантов", len(K))
    al = JJ(O, list(range(6))); od = np.argsort(-al)[:30]; P("\nлучшие на всех падениях (в выборке):"); [P(f"J {al[b]:+.2f} {nm(b)}: {line(O[b])}") for b in od]
    o, ch = nested(O); P("\nвложенная проверка:"); [P(f"  отложено {F6[h]}: {nm(b)} → на нём поймано {int(O[b, h, 0])}, ложных {int(O[b, h, 1])}/{int(O[b, h, 2])}, дней {int(O[b, h, 3])}") for h, b in enumerate(ch)]
    P(f"  сумма на отложенных: поймано {int(o[0])}/5, ложных {int(o[1])}/{int(o[2])}")
    # устойчиво: средняя по всем вариантам одного ряда-условия «обязательное» (сколько рядов снимают ≥ 2 ложных без потери доньев)
    g = (s[:, 0] >= 4) & (s[:, 1] <= 1); P("\nвариантов с 4/5 и ≤ 1 ложным:", int(g.sum()), "; ряды чаще всего:", pd.Series([KC[K[i][0]] for i in np.where(g)[0]]).value_counts().head(25).to_dict())
    g0 = (s[:, 0] >= 4) & (s[:, 1] == 0); P("с 4/5 и 0 ложных:", int(g0.sum()), pd.Series([KC[K[i][0]] for i in np.where(g0)[0]]).value_counts().head(20).to_dict())
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    with Pool(4) as p: Z = np.array(p.map(one, range(n)))
    me = (o[0], o[1]); P(f"\nплацебо {n}: вложенно поймано − ложных: моё {me[0]-me[1]:+.0f}, плацебо медиана {np.median(Z[:,0]-Z[:,1]):+.0f}, не хуже моего {100*np.mean(Z[:,0]-Z[:,1] >= me[0]-me[1]):.0f}%; поймано ≥ 4 и ложных ≤ моих {100*np.mean((Z[:,0]>=4)&(Z[:,1]<=me[1])):.0f}%")
    P(f"лучший в выборке J: мой {al.max():+.2f}, плацебо медиана {np.median(Z[:,2]):+.2f}, не хуже {100*np.mean(Z[:,2] >= al.max()):.0f}%; наименьшее число ложных при ≥ 4 пойманных — моё {int(s[:,1][s[:,0]>=4].min())}, плацебо не хуже {100*np.mean(Z[:,3] <= s[:,1][s[:,0]>=4].min()):.0f}%")
