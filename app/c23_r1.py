"""c23 круг 1: разведка всех признаков панели — связь с «у дна» и с дальнейшим падением внутри каждого падения; поправка на просадку; плацебо сдвигом по времени."""
from c23_ev import *
P = Log("r1"); F = [f for f, _, _ in FOLDS]; ok = lab_ok(); y = near.values; lf = -np.log(1 - D180.clip(0, .95)).values; ddv = dd.values; okd = ok & (full180 | (D180 > .25) | True)
idx = {f: np.where((ok & (fold == f)).values)[0] for f in F}
P("дней зоны:", {f: len(v) for f, v in idx.items()}, "у дна:", {f: int(y[v].sum()) for f, v in idx.items()}, "дно:", {k: str(v)[:10] for k, v in lowd.items()})
def score(col, shift=0):
    v = col.values if not shift else np.roll(col.values, shift); A, S, Q = [], [], []
    for f in F: i = idx[f]; A.append(auc(v[i], y[i])); S.append(-spear(v[i], lf[i])); Q.append(-partial(v[i], lf[i], ddv[i]))
    return A, S, Q
R = []
for k in X.columns:
    A, S, Q = score(X[k]); m = np.isfinite(Q); s = np.sign(np.nanmean(Q)); 
    R.append(dict(k=k, g=GRP[k], A=A, S=S, Q=Q, nf=int(m.sum()), same=int((np.sign(np.array(Q)[m]) == s).sum()), q=np.nanmean(Q), a=np.nanmean(A), sa=int((np.sign(np.array(A)[np.isfinite(A)] - .5) == np.sign(np.nanmean(A) - .5)).sum()), na=int(np.isfinite(A).sum()), mn=np.nanmin(np.abs(Q)) if m.any() else 0))
T = pd.DataFrame(R); T["full"] = (T.same == T.nf) & (T.nf >= 4)
# плацебо: сдвиг ряда по кругу
rng_ = np.random.default_rng(1); cnt = []
for s in rng_.integers(700, len(X) - 700, 12):
    n = 0
    for k in X.columns[::3]:
        Q = np.array(score(X[k], int(s))[2]); m = np.isfinite(Q); n += (m.sum() >= 4) and abs(np.sign(Q[m]).sum()) == m.sum()
    cnt.append(n * 3)
P(f"признаков {len(T)}; знак связи (поправка на просадку) одинаков во всех падениях (≥ 4): {int(T.full.sum())}; плацебо (сдвиг по времени): медиана {np.median(cnt):.0f}, макс {max(cnt)}")
f2 = lambda a: " ".join(f"{x:+.2f}" if x == x else "  —  " for x in a)
P("— по |средней связи с «дальше почти не падает» с поправкой на просадку|; Q по падениям " + " ".join(F) + "; AUC у дна по падениям")
T["ab"] = T.q.abs(); 
for _, r in T[T.full | ((T.nf >= 4) & (T.nf - T.same == 1))].sort_values(["full", "ab"], ascending=False).head(95).iterrows():
    P(f"{r.k:26s} {r.g:10s} {'✔' if r.full else ' '} Q {r.q:+.2f} [{f2(r.Q)}] AUC {r.a:.2f} [{' '.join(f'{x:.2f}' if x == x else ' —  ' for x in r.A)}]")
T.to_pickle(W + "r1.pkl")
