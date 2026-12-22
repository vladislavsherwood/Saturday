"""c24 круг 6: исправленная оценка исходного счёта, вклад и дубли признаков, удаление по одному и парами."""
from c24_ev import *
import itertools
P = Log("r6"); a = A.values; T = [6/11 - .001, 7/11 - .001]; g = lambda s, t: ev2(np.nan_to_num(s, nan=-1) >= t)
P("== исходный счёт (исправленная оценка)"); 
for t in (.45, .5, .55, .6, .65, .7, .8): P(f"≥ {t}: {line(g(S.values, t))}")
b = np.nan_to_num(S.values, nan=-1) >= .55; e = pd.Series(b).shift(1).fillna(False).values.astype(bool) & zv
P("эпизоды ≥ 0,55:", "; ".join(f"{str(x[0])[:10]}…{str(x[-1])[:10]} BTC {c[x[0]]:.0f} ещё −{100*R[x[0]]:.0f}% возраст {X.days_since_ath[x[0]]:.0f}" for x in episodes(IDX[e & (IDX >= '2013-12-05')])))
P("\n== каждый признак сам (зона)"); 
for i, n in enumerate(NM): P(f"{n:28s} {line(ev2(np.nan_to_num(a[:, i], nan=0) > .5))} | дней в зоне 1: {100*np.nanmean(a[zv, i]):.0f}%")
P("\n== взаимная связь признаков в зоне (φ), |φ| ≥ 0,3"); C = pd.DataFrame(a[zv], columns=NM).corr(); 
for i, j in itertools.combinations(range(11), 2):
    if abs(C.iloc[i, j]) >= .3: P(f"  {NM[i]} — {NM[j]}: {C.iloc[i, j]:+.2f}; по падениям " + " ".join(f"{pd.DataFrame(a[zv & (fv == k)][:, [i, j]]).corr().iloc[0, 1]:+.2f}" for k in range(6)))
P("\n== удаление по одному (порог 0,55 и «на один меньше»)")
for i in range(11):
    M = np.delete(a, i, 1); s = score(M, 5); P(f"− {NM[i]:26s} ≥0,55: {line(g(s, .55))} || ≥0,6: {line(g(s, .6))}")
P("\n== удаление парами: лучшие 15 по J (порог 0,55 / 0,6)"); L = []
for i, j in itertools.combinations(range(11), 2):
    s = score(np.delete(a, [i, j], 1), 5)
    for t in (.55, .6): o = g(s, t); L.append((J(o), f"−{NM[i]} −{NM[j]} ≥{t}: {line(o)}"))
L.sort(key=lambda x: -x[0]); [P(f"J {x[0]:+.2f} {x[1]}") for x in L[:15]]; P("исходный J", round(J(g(S.values, .55)), 2), "вариантов", 7 + 22 + len(L))
