"""c35 круг 7. python3 c35_r7.py tune — соседние окна для меры «без беты в σ» на подборе; check — У и М на проверке (запускать после записи У в журнал)"""
import sys
import warnings

import numpy as np

import c35_hlmap as HM
import c35_lib as E
from c35_r4 import boot
from c35_r6 import AX, run

warnings.filterwarnings("ignore")
if sys.argv[1] == "tune":
    for w in (14, 21, 28, 42, 56): print(w, "ret", E.line(run(sig=("ret", w, 0)), True), "| residsig", E.line(run(sig=("residsig", w, 0)), True))
else:
    lg = E.Log("r7"); U = dict(sig=("residsig", 28, 0)); m, u = run(), run(**U); a, z = E.T_, E.ND; lg("М ", E.line(m)); lg("У ", E.line(u))
    lg("У разложение, подбор / проверка в год: " + " ".join(f"{x:+.3f}" for x in u["dec"][E.A_:a, :6].sum(0) / (a - E.A_) * 365) + " / " + " ".join(f"{x:+.3f}" for x in u["dec"][a:, :6].sum(0) / (z - a) * 365))
    for nm, s0 in (("весь срок", E.A_), ("проверка", a)):
        for lab, b, k in (("М", m, {}), ("У", u, U)): c = b["con"][s0:].sum(0); d = tuple(E.SY[j] for j in np.argsort(-c)[:5]); d2 = tuple(E.SY[j] for j in np.argsort(c)[:5]); lg(f"{lab} без 5 лучших ({nm}: {' '.join(x[:-4] for x in d)})", E.line(run(drops=d, **k))); lg(f"{lab}   зато без 5 худших", E.line(run(drops=d2, **k)))
    lg("У на день позже", E.line(run(lag=1, **U))); lg("У без фандинга", E.line(run(fe=np.zeros_like(E.FE), **U))); zz = boot(u["r"], a, z); lg(f"У бутстрэп проверка {np.quantile(zz, .05):+.1%} … {np.quantile(zz, .95):+.1%}, P(≤ векселей) {np.mean(zz <= .043):.1%}")
    lg("У, HL-листинг, фандинг Binance", E.line(run(listed=HM.LIST, **U)))
    lg("\nвсе варианты сеток на проверке (после выбора У; для поправки на перебор)"); B = [m["r"][a:] - E.TB[a:]]; N = ["М"]
    ts, cs = [], []
    for ax, V in AX.items():
        for nm, k in V.items(): o = run(**k); B.append(o["r"][a:] - E.TB[a:]); N.append(f"{ax}: {nm}"); ts.append(E.st(o["r"], E.A_, a)["sh"]); cs.append(E.st(o["r"], a)["sh"]); lg(f"{N[-1]:44s}", E.line(o))
    lg(f"связь Шарпа подбора и проверки по {len(ts)} вариантам: {np.corrcoef(ts, cs)[0, 1]:+.2f}; вариантов с плюсом сверх векселей на проверке {np.mean(np.array(cs) > 0):.0%}")
    # поправка на перебор (Уайт): t-число лучшего варианта против бутстрэпа со сдвинутым к нулю средним
    for lab, s0 in (("проверка", a), ("весь срок", E.A_)):
        X = np.array([run(**k)["r"][s0:] - E.TB[s0:] for k in [{}] + [k for V in AX.values() for k in V.values()]]); X = np.nan_to_num(X); n = X.shape[1]; mu, sd = X.mean(1), X.std(1); t = mu / sd * n ** .5; rng = np.random.default_rng(3); mx = []; Y = np.c_[X - mu[:, None], (X - mu[:, None])[:, :30]]; cs_ = np.c_[np.zeros(len(X)), np.cumsum(Y, 1)]
        for _ in range(3000): s = rng.integers(0, n, n // 30); mx.append(((cs_[:, s + 30] - cs_[:, s]).sum(1) / sd / (len(s) * 30) ** .5).max())
        mx = np.array(mx); lg(f"поправка на перебор, {lab}: М t {t[0]:+.2f}, лучший {N[int(np.argmax(t))]} t {t.max():+.2f}; лучший из {len(t)} пустых: середина {np.median(mx):+.2f}, 95% {np.quantile(mx, .95):+.2f}; p лучшего {np.mean(mx >= t.max()):.1%}, p для М {np.mean(mx >= t[0]):.1%}")
