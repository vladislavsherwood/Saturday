"""c24 круг 9: проверка точек — П1 (выбор по J: обязательное «BTC за 10 дн упал сильнее, чем объясняет Nasdaq», нижние 10%), П2 «сдача была» (MVRV в нижних 20% прошлого), П3 естественный порог: MVRV < 1 в последние 60 дн, П4 пик убытков за 180 дн > 2,5%, П5 сумма П1 и П2.
Соседние пороги, без каждого из 11 признаков, другие определения ложного / пойманного / зоны, 2011 год, сейчас."""
from c24_ev import *
import c24_ev as E
P = Log("r9"); Y = pctpanel(); a = A.values; sc = np.nan_to_num(S.values, nan=-1); G = lambda v, f: (f | ~np.isfinite(v)); y = lambda k: Y[k].values; x = lambda k: X[k].values.astype(float)
mv60 = X.mvrv.rolling(60, min_periods=1).min().values; GT = {"исходный": np.ones(len(sc), bool), "П1 обвал к Nasdaq < 10%": G(y("resid_ndx10"), y("resid_ndx10") < .1), "П2 MVRV < 20% прошлого": G(y("mvrv"), y("mvrv") < .2), "П3 MVRV < 1 за 60 дн": G(mv60, mv60 < 1), "П4 пик убытков 180 дн > 2,5%": G(x("rloss_peak180"), x("rloss_peak180") > .025)}
P("== точки (исправленная оценка)"); 
for n, g in GT.items():
    for t in (.5, .55, .6): P(f"{n:30s} ≥{t}: {line(ev2((sc >= t - 1e-9) & g))}")
P("\n== соседние пороги (счёт ≥ 0,55)")
for q in (.05, .1, .15, .2, .25, .33, .5): P(f"П1 < {q}: {line(ev2((sc >= .55) & G(y('resid_ndx10'), y('resid_ndx10') < q)))}")
for k in ("resid_ndx40", "btc_ret30", "rcap30", "sell_exh", "wick7"): P(f"П1-родня {k}: {line(ev2((sc >= .55) & G(y(k), (y(k) < .1) if k != 'sell_exh' else (y(k) > .9))))}")
for q in (.1, .15, .25, .33): P(f"П2 < {q}: {line(ev2((sc >= .55) & G(y('mvrv'), y('mvrv') < q)))}")
for q in (.9, .95, 1.05, 1.1, 1.2): P(f"П3 MVRV < {q}: {line(ev2((sc >= .55) & G(mv60, mv60 < q)))}")
for w in (1, 30, 90, 120, 180): m = X.mvrv.rolling(w, min_periods=1).min().values; P(f"П3 MVRV < 1 за {w} дн: {line(ev2((sc >= .55) & G(m, m < 1)))}")
for q in (.02, .0225, .03, .035): P(f"П4 > {q}: {line(ev2((sc >= .55) & G(x('rloss_peak180'), x('rloss_peak180') > q)))}")
P("\n== без каждого из 11 признаков (≥ 0,55): ложных / поймано")
for n, g in GT.items(): P(f"{n:30s} " + " ".join(f"{int(o[1])}/{int(o[0])}" for o in (ev2((np.nan_to_num(score(np.delete(a, i, 1), 5), nan=-1) >= .55) & g).sum(0) for i in range(11))))
P("\n== другие определения: ложный при ещё > 20 / 30%, разрыв 15 / 60 дн (ложных / эпизодов)")
def alt(sig, th=.25, gap=30, nr=1.15, z0=.3):
    e = np.zeros(len(sig), bool); e[1:] = sig[:-1]; e &= (dd.values >= z0) & (fv >= 0); i = np.where(e)[0]; st = np.r_[True, np.diff(i) > gap] | np.r_[True, np.diff(fv[i]) != 0]; s = i[st]; fl = Rv[s] > th; nn = (c.values <= nr * lowp.values) & (fv < 5); return f"{sum((nn[i] & (fv[i] == k)).any() for k in range(5))}/5 л {fl.sum()}/{(fl | ~uv[s]).sum()}"
for n, g in GT.items(): s_ = (sc >= .55) & g; P(f"{n:30s} >20%: {alt(s_, .2)} | >30%: {alt(s_, .3)} | разрыв 15: {alt(s_, gap=15)} | 60: {alt(s_, gap=60)} | у дна +10%: {alt(s_, nr=1.1)} | +20%: {alt(s_, nr=1.2)} | зона 20%: {alt(s_, z0=.2)} | 45%: {alt(s_, z0=.45)}")
P("\n== 2011 (вне подбора; дно 2011-11), счёт ≥ 0,45 / 0,55"); m11 = ((fold == "М11") & (dd >= .3)).values; v = c["2011-06-10":"2012-12-31"]; R11 = (1 - v[::-1].cummin()[::-1] / v).reindex(IDX).values
for n, g in GT.items():
    r = []
    for t in (.4, .45, .55):
        e = np.zeros(len(sc), bool); e[1:] = ((sc >= t) & g)[:-1]; j = np.where(e & m11)[0]; r.append(f"≥{t}: дней {len(j)}, ложных {int((R11[j] > .25).sum())}, у дна {int((c.values[j] <= 1.15 * v.min()).sum())}")
    P(f"{n:30s} " + " | ".join(r))
P("\n== эпизоды и сейчас")
for n, g in GT.items():
    e = pd.Series((sc >= .55) & g).shift(1).fillna(False).values.astype(bool) & zv; P(f"{n}: " + "; ".join(f"{str(q[0])[:10]} ({len(q)} дн, −{100*R[q[0]]:.0f}%)" for q in episodes(IDX[e])))
    P("   декабрь 2026: " + " ".join(f"{d.day}:{'+' if (sc[i] >= .55 and g[i]) else '·'}" for i, d in enumerate(IDX) if d >= pd.Timestamp("2026-12-01")))
P("сейчас: resid_ndx10", f"{x('resid_ndx10')[-1]:.3f} (место {y('resid_ndx10')[-1]:.2f})", "MVRV", f"{x('mvrv')[-1]:.3f} (место {y('mvrv')[-1]:.2f}), минимум 60 дн {mv60[-1]:.3f}", "пик убытков", f"{x('rloss_peak180')[-1]:.4f}", "счёт", round(sc[-1], 2))
