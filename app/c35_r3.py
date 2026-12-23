"""c35 круг 3: откуда деньги М — монеты, месяцы, режимы BTC, вид монет (памп, свежий листинг, волатильность), концентрация фандинга. Запуск: python3 c35_r3.py"""
import numpy as np

import c35_lib as E

if __name__ == "__main__":
    lg = E.Log("r3"); TG, has = E.targets(); b = E.sim(TG, has); d, con, r = b["dec"], b["con"], b["r"]; T = np.arange(E.ND)
    # точные позиции на утро дня: восстановить из весов (без ликвидаций) — для разложения по монетам и сторонам
    H = 7; pos = np.zeros((H, E.K)); nav = 1.0; W = np.zeros((E.ND, E.K))
    for i in range(E.START, E.ND):
        W[i] = pos.sum(0); pos = pos * (1 + E.R[i]) / (1 + np.nan_to_num(r[i])); pos[:, ~E.LIVE[i]] = 0; k = i - 1
        if has[k]: pos[k % H] = TG[k] / H
    PF = -W * E.FE; PP = W * E.R; a, t, z = E.A_, E.T_, E.ND
    lg(f"сверка: цена {np.abs(PP.sum(1) - d[:, 0] - d[:, 1])[a:].max():.1e}, фандинг {np.abs(PF.sum(1) - d[:, 2] - d[:, 3])[a:].max():.1e}")
    for nm, x, y in (("подбор", a, t), ("проверка", t, z), ("всё", a, z)):
        c = con[x:y].sum(0); o = np.argsort(-c); f = PF[x:y].sum(0); of = np.argsort(-f); n = (np.abs(W[x:y]).sum(0) > 0).sum()
        lg(f"\n{nm}: монет {n}, сумма вклада {c.sum():+.2f}; лучшие: " + ", ".join(f"{E.SY[j][:-4]} {c[j]:+.2f} (фандинг {f[j]:+.2f})" for j in o[:10])); lg("  худшие: " + ", ".join(f"{E.SY[j][:-4]} {c[j]:+.2f}" for j in o[::-1][:8]))
        lg(f"  пять лучших {c[o[:5]].sum():+.2f}; фандинг всего {f.sum():+.2f}, из него пять монет {f[of[:5]].sum():+.2f} ({', '.join(E.SY[j][:-4] for j in of[:5])}), десять {f[of[:10]].sum():+.2f}; фандинг пяти дней {np.sort(PF[x:y].sum(1))[::-1][:5].sum():+.2f}")
    # уровень фандинга
    lg("\nфандинг лонга по размеру суточной ставки (лонг получает): сумма за подбор / проверку и доля позиции-дней; рядом — цена тех же позиций в тот же день")
    for lo, hi in ((-9, -.03), (-.03, -.01), (-.01, -.003), (-.003, 0), (0, .001), (.001, .003), (.003, 9)):
        m = (E.FE >= lo) & (E.FE < hi) & (W > 0); lg(f"  ставка {lo:+.3f}…{hi:+.3f}: фандинг {(PF * m)[a:t].sum():+.2f} / {(PF * m)[t:].sum():+.2f}, цена {(PP * m)[a:t].sum():+.2f} / {(PP * m)[t:].sum():+.2f}, доля {(W * m)[a:t].sum() / np.maximum(W, 0)[a:t].sum():.1%} / {(W * m)[t:].sum() / np.maximum(W, 0)[t:].sum():.1%}")
    lg("то же для шорта (шорт получает при плюсовой ставке)")
    for lo, hi in ((-9, -.01), (-.01, -.003), (-.003, 0), (0, .001), (.001, .003), (.003, 9)):
        m = (E.FE >= lo) & (E.FE < hi) & (W < 0); lg(f"  ставка {lo:+.3f}…{hi:+.3f}: фандинг {(PF * m)[a:t].sum():+.2f} / {(PF * m)[t:].sum():+.2f}, цена {(PP * m)[a:t].sum():+.2f} / {(PP * m)[t:].sum():+.2f}")
    # виды монет
    S = E.score(); V = E.vol(); Y = np.vstack([np.zeros((1, E.K)), S[:-1]]); G = E.AGE; tot = PP + PF
    for ttl, cl in (("возраст перпа", ((90, 180), (180, 365), (365, 1e9))), ("рост за 28 дн, лог", ((-99, -.7), (-.7, -.3), (-.3, 0), (0, .3), (.3, .7), (.7, 1.4), (1.4, 99)))):
        X = G if ttl.startswith("воз") else Y; lg(f"\n{ttl}: лонг цена+фандинг / шорт цена+фандинг, подбор | проверка")
        for lo, hi in cl: m = (X >= lo) & (X < hi); q = lambda s, u, v: f"{(PP * m * s)[u:v].sum():+.2f}{(PF * m * s)[u:v].sum():+.2f}"; lg(f"  {lo:g}…{hi:g}: {q(W > 0, a, t)} / {q(W < 0, a, t)} | {q(W > 0, t, z)} / {q(W < 0, t, z)}")
    # режимы BTC
    c = E.CF[:, E.BT]; r60 = np.r_[np.full(60, np.nan), c[60:] / c[:-60] - 1]; reg = np.where(np.r_[0, r60[:-1]] > .15, 2, np.where(np.r_[0, r60[:-1]] < -.15, 0, 1)); lg("\nрежим BTC (60 дней до вчера: ≤ −15% / бок / ≥ +15%): дней, доход в год простой, лонг цена / шорт цена / фандинг")
    for k, nm in enumerate(("падение", "бок", "рост")):
        for ttl, u, v in (("подбор", a, t), ("проверка", t, z)): m = (reg == k) & (T >= u) & (T < v); lg(f"  {nm} {ttl}: {m.sum()} дн, {r[m].mean() * 365:+.2f} = {d[m, 0].mean() * 365:+.2f} / {d[m, 1].mean() * 365:+.2f} / {d[m, 2:4].sum(1).mean() * 365:+.2f}")
    lb = E.R[:, E.BT]; lg(f"бета к BTC: {np.cov(r[a:], lb[a:])[0, 1] / lb[a:].var():+.2f} (подбор {np.cov(r[a:t], lb[a:t])[0, 1] / lb[a:t].var():+.2f}, проверка {np.cov(r[t:], lb[t:])[0, 1] / lb[t:].var():+.2f})")
    ym = np.array([x[:7] for x in E.DS]); lx = np.log1p(np.nan_to_num(r)); mon = sorted(set(ym[a:])); v = np.array([lx[ym == m].sum() for m in mon]); lg(f"месяцев {len(v)}, в плюсе {np.mean(v > 0):.0%}; лучшие " + ", ".join(f"{mon[k]} {v[k]:+.2f}" for k in np.argsort(-v)[:5]) + "; худшие " + ", ".join(f"{mon[k]} {v[k]:+.2f}" for k in np.argsort(v)[:5]))
