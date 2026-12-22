"""c24 круг 9c: счёт с обязательным MVRV < 1 — соседние пороги и какие из 11 признаков при нём лишние (все удаления 0–5 признаков, порог ≥ 0,55 и ≥ 0,6)."""
from c24_ev import *
import itertools
P = Log("r9c"); a = A.values; mv = X.mvrv.values.astype(float); sc = np.nan_to_num(S.values, nan=-1)
for q in (.85, .9, .95, 1, 1.05, 1.1, 1.15, 1.2): P(f"MVRV < {q} в день сигнала: " + " || ".join(f"≥{t}: {line(ev2((sc >= t - 1e-9) & (mv < q))).split(' | ')[0]}" for t in (.5, .55, .6)))
P(f"только MVRV < 1, без счёта: {line(ev2(mv < 1))}")
P("без одного (≥ 0,55; ложных/поймано):", " ".join(f"−{NM[i][:12]} {int(o[1])}/{int(o[0])}" for i in range(11) for o in [ev2((np.nan_to_num(score(np.delete(a, i, 1), 5), nan=-1) >= .55) & (mv < 1)).sum(0)]))
R_ = []; nv = 0
for d in range(0, 7):
    for D in itertools.combinations(range(11), d):
        s = np.nan_to_num(score(np.delete(a, D, 1), max(3, (11 - d + 1) // 2)), nan=-1)
        for t in (.55, .6): o = ev2((s >= t) & (mv < 1)).sum(0); nv += 1; R_.append((d, D, t, o[0], o[1], o[3], o[5] / max(1, o[3])))
Z = pd.DataFrame(R_, columns=["d", "D", "t", "cau", "fal", "n", "near"]); P("удалений", nv); 
for d in range(7): z = Z[Z.d == d]; P(f"убрано {d}: вариантов {len(z)}, 4/5 и 0 ложных — {100*np.mean((z.cau>=4)&(z.fal==0)):.0f}%, 4/5 и ≤ 1 — {100*np.mean((z.cau>=4)&(z.fal<=1)):.0f}%, медиана ложных {z.fal.median():.0f}")
g = Z[(Z.d.between(1, 4))]; good = (g.cau >= 4) & (g.fal == 0); P("доля удачных удалений (1–4 признака), где признак убран / оставлен:"); 
for i in range(11): m = g.D.map(lambda D: i in D); P(f"  {NM[i]:28s} убран {100*good[m].mean():.0f}% / оставлен {100*good[~m].mean():.0f}%")
for D in ((0, 4), (0, 4, 9), (4, 9), (0, 9), (0, 1, 4), (0, 1, 4, 9)):
    M = np.delete(a, D, 1); s = np.nan_to_num(score(M, 4), nan=-1); P(f"без {[NM[i] for i in D]}: " + " || ".join(f"≥{t}: {line(ev2((s >= t - 1e-9) & (mv < 1))).split(' | ')[0]}" for t in (.45, .5, .55, .6)) + f" | сейчас {s[-1]:.2f} ({int(np.nansum(M[-1]))} из {M.shape[1]})")
