"""c9n, круги 6–7: модель walk-forward на индикаторах стенда (признаки — c9n_mlx.js → scratchpad/c9n/ml_feat.bin).
Цель — лог-рост монеты за H = 60/90 дн от дня исполнения. Обучение — каждый 1 января года Y (2019…2026) только на строках монет отбора/экзамена/50 случ. (81),
у которых горизонт цели закончился до 1 января Y («очистка»), каждый 3-й день, возраст монеты ≥ 60 дн. Прогноз — на все дни года Y всех монет (100 новых в обучение не входят никогда).
Модели: gb — HistGradientBoostingRegressor (sklearn), lin — гребневая регрессия на стандартизованных признаках (NaN → медиана обучения).
Контроль: shuf — цель каждой монеты сдвинута по кругу на случайные 365…(n−365) дней (модель «ни о чём», та же схема).
Выход: scratchpad/c9n/ml_pred_<модель>_<H>[_shuf].json — { монета: [перцентиль прогноза к прогнозам модели на её обучающих строках, 0…1 | null] },
диагностика по годам (ранговая корреляция прогноза и цели вне выборки, разница верхнего и нижнего дециля) — в ml_diag.txt.
Запуск: python3 c9n_ml.py [gb|lin] [60|90] [shuf]"""
import json, sys, numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor
LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c9n/'
model = sys.argv[1] if len(sys.argv) > 1 else 'gb'; H = int(sys.argv[2]) if len(sys.argv) > 2 else 90; shuf = len(sys.argv) > 3 and sys.argv[3] == 'shuf'
meta = json.load(open(LOG + 'ml_meta.json')); F = meta['F']; nc = len(F) + 2
A = np.fromfile(LOG + 'ml_feat.bin', dtype=np.float32).reshape(meta['rows'], nc)
X = A[:, :len(F)].astype(np.float64); Y = A[:, len(F) + (0 if H == 60 else 1)].astype(np.float64)
T = np.concatenate([np.array(t, dtype=np.int64) for t in meta['t']])
G = np.concatenate([np.full(c['n'], c['g']) for c in meta['coins']]); CI = np.concatenate([np.full(c['n'], k) for k, c in enumerate(meta['coins'])])
J = np.concatenate([np.arange(c['n']) for c in meta['coins']])
if shuf:
    rng = np.random.default_rng(5)
    for k, c in enumerate(meta['coins']):
        a, n = c['off'], c['n']
        if n > 800: Y[a:a + n] = np.roll(Y[a:a + n], int(rng.integers(365, n - 365)))
train_g = np.isin(G, ['sel', 'ex', 'rnd'])
# круг 8: gbx/linx — цель «сверх рынка»: рост монеты минус медиана роста монет выборки в тот же день (межмонетный прогноз для распределения взноса)
if model in ('gbx', 'linx'):
    import collections
    Yx = Y.copy(); byd = collections.defaultdict(list)
    for r in np.where(np.isfinite(Y) & train_g)[0]: byd[T[r]].append(Y[r])
    medd = {t: np.median(v) for t, v in byd.items() if len(v) >= 5}
    Y = np.array([Y[r] - medd[T[r]] if T[r] in medd and np.isfinite(Y[r]) else np.nan for r in range(len(Y))])
# мета-модель (круг 7): gbs/lins — обучение только на днях продаж combo8, gbb/linb — только на днях покупок из резерва (ml_code.bin, c9n_mlm.js)
kind = 'gb' if model.startswith('gb') else 'lin'
if model[-1] in 'sb' and model not in ('gb', 'lin', 'gbx', 'linx'):
    CODE = np.fromfile(LOG + 'ml_code.bin', dtype=np.uint8); train_g = train_g & (CODE == (1 if model[-1] == 's' else 2))
age_ok = X[:, F.index('age')] >= np.log1p(60)
day = lambda s: int(np.datetime64(s, 'D').astype(np.int64))
pred = np.full(len(Y), np.nan); pct = np.full(len(Y), np.nan)
out = []
def spear(a, b):
    m = np.isfinite(a) & np.isfinite(b)
    if m.sum() < 50: return np.nan
    ra = np.argsort(np.argsort(a[m])); rb = np.argsort(np.argsort(b[m])); return np.corrcoef(ra, rb)[0, 1]
for Yr in range(2019, 2027):
    cut = day(f'{Yr}-01-01'); end = day(f'{Yr + 1}-01-01')
    tr = train_g & age_ok & np.isfinite(Y) & (T + 1 + H < cut) & (J % 3 == 0)
    te = (T >= cut) & (T < end)
    # признаки, которых в обучении нет (до 2021 — опционы и т. п.) или они постоянны, выключаются на этот год
    keep = np.array([np.isfinite(X[tr, k]).sum() > 100 and np.nanstd(X[tr, k]) > 0 for k in range(X.shape[1])])
    Xt, yt = X[tr][:, keep], Y[tr]
    if kind == 'gb':
        m = HistGradientBoostingRegressor(max_iter=200, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=300, l2_regularization=1.0, random_state=1)
        m.fit(Xt, yt); f = m.predict
    else:
        med = np.nanmedian(Xt, axis=0); med = np.where(np.isfinite(med), med, 0)
        Z = lambda Q: np.where(np.isfinite(Q), Q, med)
        mu = Z(Xt).mean(0); sd = Z(Xt).std(0) + 1e-9
        Xs = (Z(Xt) - mu) / sd; lam = 50.0
        w = np.linalg.solve(Xs.T @ Xs + lam * np.eye(Xs.shape[1]), Xs.T @ (yt - yt.mean()))
        f = lambda Q, w=w, mu=mu, sd=sd, b=yt.mean(): ((Z(Q) - mu) / sd) @ w + b
    ptr = np.sort(f(Xt)); p = f(X[te][:, keep]); pred[te] = p; pct[te] = np.searchsorted(ptr, p) / len(ptr)
    # диагностика вне выборки (цель известна только там, где горизонт есть)
    for nm, gm in [('81', train_g), ('n100', (G == 'n100') & (CODE == (1 if model[-1] == 's' else 2)) if model not in ('gb', 'lin', 'gbx', 'linx') else (G == 'n100'))]:
        mm = te & gm & age_ok & np.isfinite(Y)
        if mm.sum() < 100: continue
        r = spear(pred[mm], Y[mm]); q = pct[mm]; y = Y[mm]
        top = y[q >= np.quantile(q, 0.9)].mean() if mm.sum() > 0 else np.nan; bot = y[q <= np.quantile(q, 0.1)].mean()
        out.append(f'{model} H{H}{" shuf" if shuf else ""} {Yr} {nm}: обуч. строк {tr.sum()}, проверка {mm.sum()}, ранг. корр. {r:+.3f}, верх. дециль {top:+.3f} − нижн. {bot:+.3f} = {top - bot:+.3f}')
        print(out[-1], flush=True)
res = {}
for k, c in enumerate(meta['coins']):
    a, n = c['off'], c['n']; v = pct[a:a + n]
    res[c['name']] = [None if not np.isfinite(x) else round(float(x), 4) for x in v]
json.dump(res, open(LOG + f'ml_pred_{model}_{H}{"_shuf" if shuf else ""}.json', 'w'))
with open(LOG + 'ml_diag.txt', 'a') as fh: fh.write('\n'.join(out) + '\n')
if model == 'gb' and not shuf:
    # важность признаков (перестановкой) на последней модели — только для описания
    from sklearn.inspection import permutation_importance
    mm = te & train_g & age_ok & np.isfinite(Y)
    if mm.sum() > 200:
        Fk = [F[k] for k in range(len(F)) if keep[k]]; pi = permutation_importance(m, X[mm][:, keep][::3], Y[mm][::3], n_repeats=3, random_state=1)
        idx = np.argsort(-pi.importances_mean)[:12]
        s = f'gb H{H}: важность (последний год, перестановкой): ' + ', '.join(f'{Fk[i]} {pi.importances_mean[i]:.4f}' for i in idx)
        print(s); open(LOG + 'ml_diag.txt', 'a').write(s + '\n')
