"""c35 круг 9 (просьба владельца): кривая «просадка → рост» — плечо 0,5–3 × концентрация 2–6 монет на сторону; общая маржа, часовые крайности, поддерживающая маржа 5%. Запуск: python3 c35_r9.py"""
import numpy as np

import c29_lib as L
import c35_lib as E


def ruin(r, a, b, yrs, n=4000, seed=5, blk=30):
    """шанс, что счёт хоть раз опустится на 50/70/90% ниже начального за yrs лет"""
    x = np.nan_to_num(r[a:b]); k = np.where(x <= -1)[0]; x = x[:k[0] + 1] if len(k) else x; x = np.log1p(np.maximum(x, -.999999)); m = int(np.ceil(yrs * 365 / blk)); rng = np.random.default_rng(seed); s = rng.integers(0, len(x), (n, m)); ix = (s[:, :, None] + np.arange(blk)) % len(x)
    p = np.cumsum(x[ix].reshape(n, -1), 1).min(1); return [float(np.mean(p <= np.log(1 - q))) for q in (.5, .7, .9)]


def cell(r, low, a, b): s = E.st(r, a, b, low); return s["g"], s["dd"], s["g"] / max(s["dd"], 1e-9)


if __name__ == "__main__":
    lg = E.Log("r9"); S = E.score(); T = {m: E.targets(S=S, m=m) for m in (6, 4, 3, 2)}; LV = (.5, 1, 1.5, 2, 2.5, 3); R = {}
    for m in T:
        lg(f"\nпо {m} на сторону | рост / просадка внутри дня / рост на единицу просадки: подбор | проверка | весь срок; худший день, неделя; шанс потерять 50/70/90% за 1 год и за 3 года (блоки всего срока)")
        for lv in LV:
            o = E.sim(*T[m], lev=lv); R[m, lv] = o; c = [cell(o["r"], o["low"], a, b) for a, b in ((E.A_, E.T_), (E.T_, E.ND), (E.A_, E.ND))]; s = E.st(o["r"]); p1, p3 = ruin(o["r"], E.A_, E.ND, 1), ruin(o["r"], E.A_, E.ND, 3)
            lg(f"  {lv:3.1f}× | " + " | ".join(f"{g:+.0%} −{d:.0%} {q:+.2f}" for g, d, q in c) + f" | {s['wd']:+.0%} {s['ww']:+.0%} | " + "/".join(f"{x:.0%}" for x in p1) + "  " + "/".join(f"{x:.0%}" for x in p3) + (f"  РАЗОРЕНИЕ {E.DS[o['ruin']]}" if o["ruin"] >= 0 else ""))
    # выбор точки — только подбор
    ok = {}
    for (m, lv), o in R.items():
        g, d, q = cell(o["r"], o["low"], E.A_, E.T_); q1 = cell(R[m, 1]["r"], R[m, 1]["low"], E.A_, E.T_)[2]; p = ruin(o["r"], E.A_, E.T_, 3)[1]
        if q >= q1 - 1e-9 and p <= .05 and not 0 <= o["ruin"] < E.T_: ok[m, lv] = g
    b = max(ok, key=ok.get); lg(f"\nгодные на подборе: {', '.join(f'{m} мон. {lv}×: {g:+.0%}' for (m, lv), g in sorted(ok.items(), key=lambda x: -x[1]))}; выбрана {b}")
    for nm, lv in (("выбранная", b[1]), ("половина плеча", b[1] / 2)): o = E.sim(*T[b[0]], lev=lv); lg(f"{nm} {lv}×:", E.line(o), f"| P(−50/70/90%) 3 года {ruin(o['r'], E.A_, E.ND, 3)}")
    # combo8 на тех же днях: пай без плеча и приблизительно ×1,45 (заём 8% в год)
    n = np.full(L.N, np.nan); u = L.unit("combo8", n, 0.0, 0); off = (E.D0 - L.DATES[0]).days; c = np.r_[0, u[1:] / u[:-1] - 1][off:off + E.ND]; v = 1.45 * c - .45 * .08 / 365; lg("\ncombo8 (пай, закрытия дня; история завышена): рост / просадка / отношение")
    for nm, x in (("×1", c), ("≈×1,45", v)): lg(f"  {nm}: " + " | ".join("{:+.0%} −{:.0%} {:+.2f}".format(*cell(x, None, a, z)) for a, z in ((E.A_, E.T_), (E.T_, E.ND), (E.A_, E.ND))))
    u = L.unit("E1", n, 0.0, 0); c = np.r_[0, u[1:] / u[:-1] - 1][off:off + E.ND]; lg("  честная Э1 ×1 | ≈×1,45: " + " || ".join(" | ".join("{:+.0%} −{:.0%} {:+.2f}".format(*cell(x, None, a, z)) for a, z in ((E.A_, E.T_), (E.T_, E.ND), (E.A_, E.ND))) for x in (c, 1.45 * c - .45 * .08 / 365)))
