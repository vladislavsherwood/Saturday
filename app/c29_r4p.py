"""c29: плацебо (а) для LV-1 — те же монеты, число сделок, длина удержания и размер, вход по рынку в случайное время ±30 дней (для LC1 — только дни, когда план combo7 разрешает), 200 раз.
Вопрос: сигнал даёт больше, чем просто «быть в лонге столько же времени»? Запуск: python3 c29_r4p.py"""
import numpy as np

import c29_lib as L
import c29_lv as LV

S, V = LV.S, LV.V


def shifted(R, rng, wide=30):
    n = len(R["r"]); out = {k: R[k].copy() for k in ("sym", "side", "why", "ln", "leg", "i_sig")}; out["tf"] = R["tf"]; tin, tout, r, fu = (np.zeros(n, np.int64), np.zeros(n, np.int64), np.zeros(n), np.zeros(n)); PO, PH, PL, PC, off = [], [], [], [], []; o = 0
    for i in range(n):
        s = R["sym"][i]; d, F, pl = D[s]; j0 = int(np.searchsorted(d["t"], R["t_in"][i])); m = int(R["ln"][i]); j = j0
        for _ in range(60):
            q = j0 + int(rng.integers(-wide * 288, wide * 288 + 1))
            if 1 <= q < len(d["t"]) - m - 1 and (R["leg"][i] == 1 or pl[q - 1] >= 1): j = q; break
        k = j + m - 1; sl = S.slip(s); px = d["o"][j] * (1 + sl); tin[i], tout[i] = d["t"][j], d["t"][k]; r[i] = d["c"][k] * (1 - sl) / px - 1 - 2 * S.TAKER; fu[i] = F[k + 1] - F[j]; out["i_sig"][i] = j - 1
        for P, x in ((PO, "o"), (PH, "h"), (PL, "l"), (PC, "c")): P.append(d[x][j:k + 1] / px)
        off.append(o); o += m
    out.update(t_in=tin, t_out=tout, r=r, fund=fu, off=np.array(off, np.int64), O=np.concatenate(PO), H=np.concatenate(PH), Lo=np.concatenate(PL), C=np.concatenate(PC)); z = np.argsort(tin, kind="stable")
    for k in ("sym", "side", "why", "ln", "leg", "i_sig", "t_in", "t_out", "r", "fund", "off"): out[k] = out[k][z]
    return out, z


if __name__ == "__main__":
    lg = L.Log("r4p"); R = LV.trades(); w = LV.R18.weights(R, 1.25); k = w > 0; R = V.sub(R, k); w = w[k]; D = {s: (S.load(s), V.fund_cum(S.load(s)), S.plan_day(S.load(s))) for s in set(R["sym"])}; real = LV.daily(LV.account(R, w=w), L); r0 = R["r"] - R["fund"]
    rng = np.random.default_rng(29); P = []; SR = []
    for t in range(200):
        Q, z = shifted(R, rng); o = LV.account(Q, w=w[z]); s = LV.daily(o, L); x = Q["r"] - Q["fund"]; SR.append(s)
        P.append([L.own(s)["cagr"], L.own(s, "2020-01-01", "2024-01-01")["cagr"], L.own(s, "2024-01-01", "2026-06-01")["cagr"], L.own(s, "2026-06-01")["tot"], o["mdd"], x[Q["leg"] == 0].mean() * 1e4, x[Q["leg"] == 1].mean() * 1e4])
    P = np.array(P); a = [L.own(real)["cagr"], L.own(real, "2020-01-01", "2024-01-01")["cagr"], L.own(real, "2024-01-01", "2026-06-01")["cagr"], L.own(real, "2026-06-01")["tot"], LV.account(R, w=w)["mdd"], r0[R["leg"] == 0].mean() * 1e4, r0[R["leg"] == 1].mean() * 1e4]
    for i, nm in enumerate(("в год, весь срок", "2020–23", "2024–05.26", "06.26–21.12.26", "просадка", "LC1 б.п./сделка", "WL б.п./сделка")):
        f = (lambda x: f"{x:+.1f}") if i > 4 else (lambda x: f"{x:+.1%}"); lg(f"{nm:18s} настоящее {f(a[i])} | случайное время: середина {f(np.median(P[:, i]))}, 5–95% {f(np.quantile(P[:, i], .05))}…{f(np.quantile(P[:, i], .95))} | настоящее выше в {np.mean(P[:, i] < a[i]):.0%}")
    np.savez(L.SP + "lv_plc.npz", s=np.array(SR))
