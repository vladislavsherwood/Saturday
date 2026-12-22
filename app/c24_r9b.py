"""c24 круг 9b: не один победитель, а верхние N вариантов обучения на отложенном падении (средние), и обычные плацебо для П2 (место MVRV): случайное обязательное условие с той же долей дней."""
from c24_ev import *
import c24_r8 as Q
P = Log("r9b"); K, O = Q.confs(Q.Y0); al = list(range(6)); base = ev2(np.nan_to_num(S.values, nan=-1) >= .55)
P("средние верхних N вариантов обучения на отложенном падении (поймано / ложных); исходный 0,55:", " ".join(f"{f}:{int(b[0])}/{int(b[1])}" for f, b in zip(F6, base)))
for N in (1, 10, 50, 200, 1000):
    r = []
    for h in al: w = [i for i in al if i != h]; t = np.argsort(-Q.JJ(O, w), kind="stable")[:N]; r.append(O[t, h].mean(0))
    r = np.array(r); P(f"N {N}: " + " ".join(f"{f}:{x[0]:.2f}/{x[1]:.2f}" for f, x in zip(F6, r)) + f" | сумма {r[:,0].sum():.2f}/5, ложных {r[:,1].sum():.2f}")
fam = {k: [i for i, q in enumerate(K) if q[0] == Q.KC.index(k)] for k in ("mvrv", "resid_ndx10", "exch_in_z", "rloss_peak180", "btc_gold_dd", "y10_d60")}
for k, ix in fam.items():
    ix = np.array(ix); r = np.zeros(6)
    for h in al: w = [i for i in al if i != h]; r += O[ix[np.argmax(Q.JJ(O[ix], w))], h]
    P(f"только ряд {k}: вложенно поймано {int(r[0])}/5, ложных {int(r[1])}/{int(r[2])}")
# плацебо обязательного условия: все 210 рядов × 8 сторон как «обязательное» при 0,55 — доля случайных сдвигов с 4/5 и 0 ложных
rg = np.random.default_rng(11); sc = np.nan_to_num(S.values, nan=-1) >= .55
for k, q in (("mvrv", .2), ("resid_ndx10", .1)):
    v = Q.Y0[:, Q.KC.index(k)]; g0 = np.where(np.isfinite(v), v < q, True); z = []
    for _ in range(3000): z.append(ev2(sc & np.roll(g0, int(rg.integers(300, 5400)))).sum(0)[:2])
    z = np.array(z); P(f"плацебо «{k} < {q}», сдвиг условия по времени, 3000: поймано ≥ 4 и ложных 0 — {100*np.mean((z[:,0]>=4)&(z[:,1]==0)):.1f}%; поймано ≥ 4 и ложных ≤ 1 — {100*np.mean((z[:,0]>=4)&(z[:,1]<=1)):.1f}%")
