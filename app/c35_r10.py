"""c35 круг 10: М рядом с combo8 (историческая база и честная Э1) и против векселей; связь в обвалах; цена исполнения по стакану HL сейчас. Запуск: python3 c35_r10.py"""
import json
import warnings

import numpy as np

import c29_judge as J
import c29_lib as L
import c35_hlmap as HM
import c35_lib as E

warnings.filterwarnings("ignore")


def ser(o): s = np.full(L.N, np.nan); off = (E.D0 - L.DATES[0]).days; k = min(E.ND, L.N - off); s[off + E.A_:off + k] = np.nan_to_num(o["r"])[E.A_:k]; return s


if __name__ == "__main__":
    lg = E.Log("r10"); S = E.score(); TG, has = E.targets(S=S); M = ser(E.sim(TG, has, mode=2)); H = ser(E.sim(*E.targets(S=S, listed=HM.LIST), mode=2)); H[:L.didx("2023-07-01")] = np.nan
    for b in ("combo8", "E1"): J.judge(lg, "М (Binance)", M, b, modes=("hold",))
    J.judge(lg, "М на HL-листинге (с 07.2023)", H, "combo8", fs=(.1,), modes=("hold",)); J.link(lg, "М", M); lg("нужный доход в год, 10%: " + ", ".join(f"{b} {J.need(b, M, .1):+.0%}" for b in ("combo8", "K", "E1")))
    B = json.load(open(E.SP + "hl_book.json"))["b"]; i = E.ND - 1; W = np.unique(np.where((TG[i - 60:i] != 0).any(0))[0])
    def slip(lv, usd):
        """средняя цена покупки/продажи на usd к середине, б.п. (худшая сторона); inf — не хватает 20 уровней"""
        mid = (float(lv[0][0]["px"]) + float(lv[1][0]["px"])) / 2; w = 0
        for sd in lv:
            left, q = usd, 0
            for x in sd: p, z = float(x["px"]), float(x["sz"]); a = min(left, p * z); q += a / p; left -= a
            w = max(w, np.inf if left > 0 else abs(usd / q / mid - 1) * 1e4)
        return w
    A = E.uni(i, 30, listed=HM.LIST); lg("\nстакан HL сейчас, 30 монет отбора HL: сделка $ → проскальзывание, б.п., середина / 75% / худшая")
    for u in (25, 120, 600, 3000): v = np.array([slip(B[HM.NM[k]], u) for k in A if HM.NM[k] in B]); lg(f"  {u:5d}: {np.median(v):.1f} / {np.quantile(v, .75):.1f} / {v.max():.1f}  (монет {len(v)})")
    a = E.T_; n = np.abs(np.diff(TG[a:], axis=0)); lg(f"сделок в день: до {np.mean((TG[a:] != 0).sum(1)) * 2:.0f} (закрыть и открыть 12 позиций одной седьмой счёта); размер одной при счёте 2 / 10 / 50 тыс. $: {2000 / 84:.0f} / {10000 / 84:.0f} / {50000 / 84:.0f} $")
