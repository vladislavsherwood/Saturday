"""c29 круг 3: LV-1 сама по себе — непрерывный счёт 2020 … 21.12.2026, по годам, июнь–ноябрь, ДЕКАБРЬ 2026 (новые данные), издержки, пропуск исполнения, позже на 2 свечи, без монеты. → lv_s.npz
Запуск: python3 c29_r3.py"""
import numpy as np

import c29_lib as L
import c29_lv as LV

lg = L.Log("r3"); sh = lambda y: " ".join(f"{x:+.2f}" for x in y)


def line(nm, o):
    s = LV.daily(o, L); a, b, h, j, d = L.own(s, "2020-01-01", "2024-01-01"), L.own(s, "2024-01-01", "2026-06-01"), L.own(s, "2026-06-01"), L.own(s, "2026-06-01", "2026-12-01"), L.own(s, "2026-12-01")
    lg(f"{nm:34s} весь срок {L.own(s)['cagr']:+6.1%} проср −{o['mdd']:.0%} ликв {o['nliq']}{' РАЗОР' if o['ruined'] else ''} | 20–23 {a['cagr']:+5.0%} −{a['mdd']:.0%} | 24–05.26 {b['cagr']:+5.0%} −{b['mdd']:.0%} | 06.26–21.12 {h['tot']:+.1%} (в год {h['cagr']:+.1%}, векс. {h['tb']:+.1%}) | 06–11 {j['tot']:+.1%} | ДЕКАБРЬ {d['tot']:+.2%} | годы {sh(L.syears(s))}")
    return s


if __name__ == "__main__":
    R = LV.trades(); out = {}; w = LV.R18.weights(R, 1.25); r = R["r"] - R["fund"]; k = w > 0
    out["LV1"] = line("LV-1", LV.account(R)); out["LV2"] = line("LV-2", LV.account(R, 2.0)); out["LV15"] = line("LC1 ×1,5", LV.account(R, 1.5)); out["LV10"] = line("LC1 ×1,0", LV.account(R, 1.0))
    out["LC1"] = line("только LC1", LV.account(R, w=np.where(R["leg"] == 0, w, 0))); out["WL"] = line("только WL", LV.account(R, w=np.where(R["leg"] == 1, w, 0)))
    Rx = LV.trades(xs=.001); out["x10"] = line("+10 б.п. на сторону", LV.account(Rx)); out["x30"] = line("+30 б.п. на сторону", LV.account(LV.trades(xs=.003)))
    out["d2"] = line("на 2 свечи позже", LV.account(LV.trades(delays=(2,))))
    rng = np.random.default_rng(7); P = []
    for i in range(40): s = LV.daily(LV.account(R, w=w * (rng.random(len(w)) > .25)), L); P.append((L.own(s)["cagr"], L.own(s, "2026-06-01")["tot"], s))
    c = np.array([x[0] for x in P]); lg(f"пропуск 25% сделок (40 раз): в год середина {np.median(c):+.1%}, худший {c.min():+.1%}; 06.26–21.12 середина {np.median([x[1] for x in P]):+.1%}"); out["miss"] = P[int(np.argsort(c)[20])][2]
    q = np.quantile(r[k], .9); out["miss10"] = line("не исполнились 10% лучших", LV.account(R, w=np.where(r > q, 0, w)))
    for s in sorted(set(R["sym"][k])): o = LV.daily(LV.account(R, w=np.where(R["sym"] == s, 0, w)), L); a, b = L.own(o), L.own(o, "2026-06-01"); lg(f"  без {s:13s} {a['cagr']:+.1%} | 06.26–21.12 {b['tot']:+.1%}"); out["no_" + s] = o
    t0 = 1796083200000; z = np.where(k & (R["t_in"] >= t0))[0]; import datetime as dt; f = lambda x: dt.datetime.fromtimestamp(x / 1000, dt.timezone.utc).strftime("%d.%m %H:%M")
    lg("декабрьские сделки (все сигналы, до лимита K):"); [lg(f"   {f(R['t_in'][i])} {R['sym'][i]} {'LC1' if R['leg'][i] == 0 else 'WL'} {r[i] * 1e4:+.0f} б.п. размер {w[i]:.2f}") for i in z]
    d = R["t_in"][k] // 86400000; lg(f"сделок с размером: {k.sum()}, дней со сделкой {len(set(d))} из {L.N - L.didx('2020-01-01')}; в 06–12.2026: {(R['t_in'][k] >= 1780272000000).sum()}")
    np.savez(L.SP + "lv_s.npz", **out)
