"""c29 круг 4: LV-1 в смеси (5/10/20%) против combo8, векселей, К, Э1; нужный доход; связь в обвалах; без лучшего квартала; стрессы. Запуск: python3 c29_r4.py"""
import numpy as np

import c29_judge as J
import c29_lib as L

if __name__ == "__main__":
    lg = L.Log("r4"); Z = dict(np.load(L.SP + "lv_s.npz")); s = Z["LV1"]
    J.judge(lg, "LV-1", s)
    for b in ("K", "E1"): J.judge(lg, "LV-1", s, b, modes=("hold",))
    J.judge(lg, "LV-2 (для показа)", Z["LV2"], modes=("hold",))
    lg("\nнужный доход в год, чтобы не проиграть (10%), старты с 2020: " + ", ".join(f"{b} {J.need(b, s, .1):+.0%}" for b in ("combo8", "K", "E1", "DCA")) + f"; сама LV-1 на том же сроке {L.own(s)['cagr']:+.0%}")
    lg("\nустойчивость, доля 10%, к базе и к векселям (Δмед / Δp10 / Σ одного счёта):"); b0 = L.evalmix("combo8", s, 0.0); t0 = L.evalmix("combo8", J.tb_like(s), .1)
    def row(nm, z):
        m = L.evalmix("combo8", z, .1); a, b = J.cmp_(m, b0), J.cmp_(m, t0); lg(f"  {nm:30s} к базе {a['dm']:+.3f} {a['dp']:+.3f} {J.yr_delta('combo8', z, .1, None).sum():+.3f} | к векселям {b['dm']:+.3f} {b['dp']:+.3f} {J.yr_delta('combo8', z, .1, J.tb_like(z)).sum():+.3f} лучше {b['up']}/{b['n']}")
        return a, b
    row("LV-1", s)
    for k, nm in {"x10": "+10 б.п.", "x30": "+30 б.п.", "d2": "на 2 свечи позже", "miss": "пропуск 25% (середина)", "miss10": "не исполнились 10% лучших", "LV10": "LC1 ×1,0", "LV15": "LC1 ×1,5", "LV2": "LV-2", "LC1": "только LC1", "WL": "только WL"}.items(): row(nm, Z[k])
    for k in sorted(Z):
        if k.startswith("no_"): row("без " + k[3:], Z[k])
    qs = [(y, q) for y in range(2020, 2027) for q in range(4)]; mon = np.array([d.month for d in L.DATES]); lgs = np.log1p(np.nan_to_num(s)); g = [lgs[(L.YEAR == y) & ((mon - 1) // 3 == q)].sum() for y, q in qs]; b = int(np.argmax(g)); y, q = qs[b]
    z = s.copy(); k = (L.YEAR == y) & ((mon - 1) // 3 == q); z[k] = L.TB[k]; lg(f"  лучший квартал {y} Q{q + 1}: {np.exp(g[b]) - 1:+.0%}; из 28 кварталов в плюсе {sum(x > 0 for x in g)}"); row("без лучшего квартала", z)
    lg("\nСвязь в обвалах"); J.link(lg, "LV-1", s); J.link(lg, "LV-1", s, "E1")
    P = {}; lg("\nплацебо (б): ряд второй стратегии сдвинут по кругу относительно combo8, 200 раз, доля 10%"); real, p = J.shift_placebo(s, .1)
    lg(f"  Δ медианы: настоящее {real[0]:+.3f}, середина {np.median(p[:, 0]):+.3f}, 5–95% {np.quantile(p[:, 0], .05):+.3f}…{np.quantile(p[:, 0], .95):+.3f}, лучше {np.mean(p[:, 0] < real[0]):.0%}; Σ счёта {real[1]:+.3f} против {np.median(p[:, 1]):+.3f}, лучше {np.mean(p[:, 1] < real[1]):.0%}; просадка {real[2]:+.1%} против {np.median(p[:, 2]):+.1%}, лучше {np.mean(p[:, 2] > real[2]):.0%}")
