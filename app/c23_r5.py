"""c23 круг 5: «зрелость дна» — счёт независимых признаков с естественными порогами (ноль, «ниже нормы»), не подобранными. Проверка: зона, дни трат, случайные подмножества, 2011 год (в подборе не участвовал)."""
from c23_ev import *
import c23_ev as ev
P = Log("r5"); x = X
A = pd.DataFrame({
 "возраст: >300 дн от максимума": x.days_since_ath > 300, "дёшево: цена < 1,3 средней 200 нед": x.btc_sma200w < 1.3, "ставка США 2 г за 60 дн вниз": x.y2_d60 < 0, "RSI оторвался от дна (>10), цена у дна": x.rsi_div > 10,
 "майнеры: выручка на хеш в нижних 10% за 2 г": x.hashprice_pct2y < .10, "альты уже выбиты: доля BTC в верхней трети за 180 дн": x.btcd_rng180 > .67, "плечо вымыто": (x.fund30 < .005).where(x.fund30.notna(), x.fusd_pct1y < .25),
 "монеты уходят с бирж 30 дн": x.exch_btc30 < 0, "акции у своего дна (Nasdaq: минимум года ≤ 45 дн назад)": x.ndx_since_low <= 45, "минимум был на пиковом объёме": x.vol_on_low > -.6, "вола сдулась после пика": x.rv10_peak60 < .4})
src = {"возраст: >300 дн от максимума": x.days_since_ath, "альты уже выбиты: доля BTC в верхней трети за 180 дн": x.btcd_rng180, "минимум был на пиковом объёме": x.vol_on_low, "плечо вымыто": x.fund30.fillna(x.fusd_pct1y)}
A = A.astype(float)
for k, s in src.items(): A[k] = A[k].where(s.notna())
show([(k, quality(A[k] > .5)) for k in A], P)
S = A.mean(axis=1).where(A.notna().sum(axis=1) >= 6); pd.to_pickle({"A": A, "S": S}, W + "r5.pkl")
P(""); show([(f"счёт ≥ {t:.2f}", quality(S >= t)) for t in (.4, .45, .5, .55, .6, .65, .7)], P)
for t in (.5, .55, .6): P(f"эпизоды счёта ≥ {t}:", [(str(e[0])[:10], len(e), f"−{100*D180[e[0]]:.0f}%", f"к дну +{100*(c[e[0]]/lowp[e[0]]-1):.0f}%") for e in episodes(IDX[(S.shift(1) >= t) & zone])])
F = [f for f, _, _ in FOLDS]; ok = lab_ok(); P("связь счёта с «дальше не падает» по падениям (ранговая | с поправкой на просадку):", {f: (round(-spear(S.shift(1).values[i], D180.values[i]), 2), round(-partial(S.shift(1).values[i], D180.values[i], dd.values[i]), 2)) for f in F for i in [np.where((ok & (fold == f)).values)[0]]})
# случайные подмножества 6 из 11
rg = np.random.default_rng(0); R = []
for _ in range(200):
    s = A[rg.choice(A.columns, 6, replace=False)].mean(axis=1); r = quality(s >= .5); R.append((r["Д180"], r["случ.Д180"], r["у дна"], r["случ.у дна"], r["поймано"]))
R = np.array(R); P(f"200 случайных шестёрок, счёт ≥ 0,5: Д180 {np.nanmedian(R[:,0]):.0f} (случайный день той же просадки {np.nanmedian(R[:,1]):.0f}), лучше в {100*np.mean(R[:,0]<R[:,1]):.0f}%; у дна {np.nanmedian(R[:,2]):.0f}% (сл. {np.nanmedian(R[:,3]):.0f}%), лучше в {100*np.mean(R[:,2]>R[:,3]):.0f}%")
# 2011
z11 = (fold == "М11") & (dd >= .3); s = S.shift(1)[z11]; P("2011–12 (не в подборе): дно", str(lowd["М11"])[:10], "| счёт по месяцам:", s.resample("MS").mean().round(2).to_dict().__str__().replace("Timestamp", "").replace(" 00:00:00", ""))
for t in (.45, .55): m = s >= t; P(f"  ≥{t}: дней {int(m.sum())}, медиана Д180 {100*D180[s.index[m]].median():.0f}% против зоны {100*D180[z11].median():.0f}%, у дна {100*near[s.index[m]].mean():.0f}% против {100*near[z11].mean():.0f}%")
D = pd.read_pickle(W + "ev.pkl"); D["S"] = [S.shift(1)[t] for t in D.d]; D["n"] = D.lab
P("счёт на днях трат: рано", sorted(D[D.lab == "рано"].S.round(2).tolist()), "| вовремя", sorted(D[D.lab == "вовремя"].S.round(2).tolist()), "AUC", round(auc(np.r_[D[D.lab == "рано"].S, D[D.lab == "вовремя"].S], np.r_[np.zeros((D.lab == "рано").sum()), np.ones((D.lab == "вовремя").sum())]), 2))
for t in ["2015-01-14", "2018-11-26", "2018-12-16", "2020-03-13", "2021-07-20", "2022-05-12", "2022-06-18", "2022-11-10", "2022-11-22", "2025-11-07", "2026-02-07", "2026-06-06", "2026-11-22", "2026-12-06", "2026-12-21"]: P(t, f"BTC {c[t]:.0f} счёт {S[t]:.2f} :", ", ".join(k.split(":")[0].split(" (")[0][:28] for k in A if A.loc[t, k] == 1))
