"""c29 круг 8: проверка идеи С на прочность — все 7 дней недели, без каждой монеты, пропуск исполнения, скачки данных, внутринедельный риск, лонг и шорт отдельно, отложенные годы по кварталам, скромный выбор площадки. Запуск: python3 c29_r8.py"""
import numpy as np

import c29_judge as J
import c29_lib as L
import c29_xs as X

lg = L.Log("r8"); w = lambda **k: min((X.run(lag=0, **k), X.run(lag=1, **k)), key=lambda v: np.nansum(np.log1p(v))); s = w()
def row(nm, z):
    b0, t0, m = L.evalmix("combo8", z, 0.0), L.evalmix("combo8", J.tb_like(z), .1), L.evalmix("combo8", z, .1); a, b = J.cmp_(m, b0), J.cmp_(m, t0); o, h, g = L.own(z), L.own(z, "2024-01-01"), L.own(z, "2026-06-01")
    lg(f"{nm:34s} {o['cagr']:+6.1%} −{o['mdd']:.0%} Ш {o['sh']:+.2f} | с 2024 {h['cagr']:+6.1%} −{h['mdd']:.0%} | с 06.26 {g['tot']:+6.1%} | дек {L.own(z, '2026-12-01')['tot']:+.1%} | годы {' '.join(f'{q:+.2f}' for q in L.syears(z))} | 10%: к базе {a['dm']:+.3f}/{a['dp']:+.3f} к векс. {b['dm']:+.3f}/{b['dp']:+.3f} просадка {b['dd']:+.1%}")
row("главная", s); i0 = int(np.argmax(np.isfinite(s))); lg("начало", L.DATES[i0], "2020–2023:", L.pr(L.own(s, str(L.DATES[i0]), "2024-01-01")))
lg("\nдень недели, когда считается отбор (0 — понедельник; главная — 6)"); D = [w(dow=d) for d in range(7)]; [row(f"день {d}", z) for d, z in enumerate(D)]; row("счёт поровну между 7 днями", np.where(np.all(np.isfinite(D), 0), np.mean(D, 0), np.nan))
lg("\nпропуск исполнения и стороны")
F0 = X.FM.copy()
def miss(p, seed, **k):
    """каждая сделка недели с вероятностью p не исполнилась: монета осталась вне портфеля"""
    rg = np.random.default_rng(seed); M = rg.random(X.C.shape) > p; return X.run(mask=M, **k)
P = [L.own(miss(.25, k))["cagr"] for k in range(40)]; lg(f"25% позиций не открылись (40 раз): середина {np.median(P):+.1%}, худший {min(P):+.1%}")
Lo, Sh = X.run(side=1), X.run(side=-1); row("только лонг-нога (по 1/12)", Lo); row("только шорт-нога (по 1/12)", Sh); row("без фандинга", X.run(F=np.zeros_like(X.FM)))
_, con, _ = X.run(detail=True); used = np.nonzero(con)[0]; V = [(L.own(z := X.run(drop=int(j)))["cagr"], L.own(z, "2024-01-01")["cagr"], X.SY[j]) for j in np.argsort(-con)[:25]]; lg(f"\nмонет в сделках {len(used)}; без каждой из 25 самых прибыльных: худший весь срок {min(V)[0]:+.1%} (без {min(V)[2]}), худший с 2024 {min(v[1] for v in V):+.1%}")
top = np.argsort(-con)[:5]; z = X.run(drops=set(int(j) for j in top)); row("без ПЯТИ лучших монет сразу", z)
tot = con.sum(); lg(f"сумма вклада {tot:+.2f}; пять лучших {con[top].sum():+.2f}; монет в плюсе {np.mean(con[used] > 0):.0%}")
R = X.CF[1:] / X.CF[:-1] - 1; big = X.run(clip=.5); row("дневной ход монеты обрезан ±50%", big)
q = np.array([(L.YEAR == y) & (np.array([d.month for d in L.DATES]) - 1 >= 3 * k) & (np.array([d.month for d in L.DATES]) - 1 < 3 * k + 3) for y in range(2020, 2027) for k in range(4)]); g = np.array([np.log1p(np.nan_to_num(s))[k].sum() for k in q]); lg("кварталы 2020–26:", " ".join(f"{x:+.2f}" for x in g), f"| в плюсе {np.sum(g > 0)}/{np.sum(g != 0)}")
d = s[i0:]; lg(f"худшие дни {np.sort(d)[:5].round(3)}, лучшие {np.sort(d)[-5:].round(3)}; без 10 лучших дней в год {np.exp((np.log1p(d).sum() - np.sort(np.log1p(d))[-10:].sum()) * 365.25 / len(d)) - 1:+.1%}")
b = np.random.default_rng(3); lr = np.log1p(d); n = len(lr); B = [np.concatenate([lr[(st := b.integers(0, n - 30)):st + 30] for _ in range(n // 30)]).sum() * 365.25 / n for _ in range(4000)]; lg(f"бутстрэп месячными блоками: доход в год 5–95% {np.exp(np.quantile(B, .05)) - 1:+.0%}…{np.exp(np.quantile(B, .95)) - 1:+.0%}, P(≤ векселей) {np.mean(np.array(B) <= np.log1p(L.own(s)['tb'])):.1%}")
h = lr[L.didx('2024-01-01') - i0:]; n = len(h); B = [np.concatenate([h[(st := b.integers(0, n - 30)):st + 30] for _ in range(n // 30)]).sum() * 365.25 / n for _ in range(4000)]; lg(f"   то же с 2024: {np.exp(np.quantile(B, .05)) - 1:+.0%}…{np.exp(np.quantile(B, .95)) - 1:+.0%}, P(≤ векселей) {np.mean(np.array(B) <= np.log1p(.043)):.1%}")
