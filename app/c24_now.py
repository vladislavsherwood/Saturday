"""c24: что говорит уточнённый счёт сейчас (данные по 21.12.2026) и аналоги."""
from c24_ev import *
P = Log("now"); Y = pctpanel(); sc = S.values; ok = np.nan_to_num(sc, nan=-1) >= .55; mv = X.mvrv.values.astype(float); GT = {"исходный": ok, "П1": ok & (Y.resid_ndx10.values < .1), "П2 (MVRV < 20% прошлого)": ok & (Y.mvrv.values < .2), "П3д (MVRV < 1 сегодня)": ok & (mv < 1)}
P("ещё вниз до дна падения от дней сигнала (без М26 после 05.12): медиана / 90% / худший; дни > 25%")
for n, g in GT.items(): e = np.r_[False, g[:-1]] & zv & ~uv; r = Rv[e]; P(f"{n:28s} дней {e.sum():4d}: −{100*np.nanmedian(r):.0f}% / −{100*np.nanquantile(r,.9):.0f}% / −{100*np.nanmax(r):.0f}%; > 25%: {100*np.mean(r>.25):.0f}% | первые дни эпизодов: " + "; ".join(f"{str(q[0])[:10]} −{100*R[q[0]]:.0f}%" for q in episodes(IDX[np.r_[False, g[:-1]] & zv])))
low = c.rolling(365, min_periods=200).min(); sl = X.since_low365; up = c / low - 1; END = IDX[-1]
hold = pd.Series([c.iloc[i + 1:i + 181].min() >= low.iloc[i] * .99 for i in range(len(c))], index=IDX); full = pd.Series(IDX <= END - pd.Timedelta(days=180), index=IDX) | (pd.Series([c.iloc[i + 1:].min() < low.iloc[i] * .99 if i < len(c) - 1 else False for i in range(len(c))], index=IDX))
P("\n«минимум года 10–60 дн назад, цена ≤ +25% к нему, BTC ≥ 40% ниже максимума» — удержался ли ещё 180 дн")
for n, g in {**GT, "П1 хотя бы раз за 14 дн": pd.Series(GT["П1"]).rolling(14, min_periods=1).max().values > 0, "все дни": np.ones(len(sc), bool)}.items():
    m = (sl >= 10) & (sl <= 60) & (up <= .25) & (dd >= .4) & full & fold.notna() & g & (IDX >= "2013-12-05"); d = IDX[m]; lows = {}
    for t in d: lows.setdefault(str((t - pd.Timedelta(days=int(sl[t]))))[:10], []).append(bool(hold[t]))
    P(f"{n:28s} дней {int(m.sum())}, удержался {100*hold[m].mean() if m.sum() else np.nan:.0f}% дней; минимумы: " + "; ".join(f"{k} {'✔' if np.mean(v) > .5 else '✗'}({len(v)})" for k, v in lows.items()))
i = -1; P(f"\nсейчас {IDX[i].date()} BTC {c.iloc[i]:.0f}, минимум {int(sl.iloc[i])} дн назад, цена +{100*up.iloc[i]:.0f}% к нему, просадка {100*dd.iloc[i]:.0f}%"); P("признаки:", {n: (None if v != v else int(v)) for n, v in zip(NM, A.iloc[i])}, "счёт", round(sc[i], 2))
rp = c.iloc[i] / mv[i]; P(f"MVRV {mv[i]:.3f} (место {Y.mvrv.iloc[i]:.2f}); средняя цена покупки (MVRV = 1) ≈ {rp:.0f}; место 0,2 = MVRV {np.nanquantile(mv[:len(mv)], .2):.2f}")
for t in ("2014-12-02", "2015-01-16", "2018-11-05", "2018-12-16", "2019-12-10", "2020-03-16", "2022-06-20", "2022-11-22", "2026-02-20", "2026-04-15", "2026-06-06", "2026-11-22", "2026-12-06", "2026-12-21"): P(t, f"BTC {c[t]:.0f} счёт {S[t]:.2f} MVRV {X.mvrv[t]:.2f} (место {Y.mvrv[t]:.2f}) пик убытков {100*X.rloss_peak180[t]:.1f}% к Nasdaq 10 дн место {Y.resid_ndx10[t]:.2f}")
P("\nрастёт ли надёжность со счётом (дни зоны, без неизвестного исхода): дней / эпизодов ложных / ложных дней / у дна")
for g, gn in ((np.ones(len(sc), bool), "счёт"), (mv < 1, "счёт и MVRV < 1")):
    for lo, hi in ((.0, .35), (.35, .45), (.45, .55), (.55, .62), (.62, .70), (.70, .78), (.78, 1.01)): s_ = (np.nan_to_num(sc, nan=-1) >= lo) & (np.nan_to_num(sc, nan=-1) < hi) & g; P(f"{gn:16s} {lo:.2f}–{hi:.2f}: {line(ev2(s_))}")
