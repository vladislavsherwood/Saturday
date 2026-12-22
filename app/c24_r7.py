"""c24 круг 7: чем ложные дни счёта ≥ 0,55 (12.2014, 11.2018, 12.2019, 02–05.2026) отличались от настоящих (01.2015, 12.2018, 03.2020, 11.2022): все 210 рядов, ранговая разница внутри дней счёта, проверка без каждого падения; плацебо — перестановка меток эпизодов."""
from c24_ev import *
import itertools
P = Log("r7"); Y = pctpanel(); b = np.nan_to_num(S.values, nan=-1) >= .55; on = b & zv & ~uv
seg = {"Л 12.2014": ("2014-11-30", "2014-12-10"), "Л 11.2018": ("2018-11-02", "2018-11-18"), "Л 12.2019": ("2019-12-08", "2019-12-16"), "Л 02–05.2026": ("2026-02-16", "2026-05-04"), "Н 01.2015": ("2015-01-15", "2015-06-27"), "Н 12.2018": ("2018-11-20", "2019-02-28"), "Н 03.2020": ("2020-03-12", "2020-04-20"), "Н 10–12.2022": ("2022-10-01", "2023-01-10")}
ms = {k: on & (IDX >= a) & (IDX <= z) for k, (a, z) in seg.items()}; md = pd.DataFrame({k: X[m].median() for k, m in ms.items()}); mp = pd.DataFrame({k: Y[m].median() for k, m in ms.items()})
P("дней:", {k: int(m.sum()) for k, m in ms.items()})
fl, tr = [k for k in seg if k[0] == "Л"], [k for k in seg if k[0] == "Н"]; Rk = []
for k in X.columns:
    f, t = md.loc[k, fl].dropna().values, md.loc[k, tr].dropna().values
    if len(f) < 3 or len(t) < 3: continue
    au = np.mean([[(x > y) + .5 * (x == y) for x in t] for y in f]); gap = (min(t) - max(f)) if au > .5 else (min(f) - max(t)); Rk.append((abs(au - .5), au, k, gap / (np.nanstd(X[k].values.astype(float)) + 1e-12), len(f), len(t)))
Rk.sort(reverse=True); n1 = sum(r[0] == .5 for r in Rk); P(f"признаков с полным разделением ложных и настоящих: {n1} из {len(Rk)}")
# перестановки меток 4 из 8 (35 различных делений): сколько признаков разделяют полностью
al = fl + tr; cnt = []
for cb in itertools.combinations(al[1:], 3):
    f1 = [al[0], *cb]; t1 = [k for k in al if k not in f1]; q = 0
    for k in X.columns:
        f, t = md.loc[k, f1].dropna().values, md.loc[k, t1].dropna().values
        if len(f) >= 3 and len(t) >= 3 and (min(t) > max(f) or min(f) > max(t)): q += 1
    cnt.append(q)
P(f"при случайных делениях тех же 8 эпизодов: медиана {np.median(cnt):.0f}, максимум {max(cnt)}, не меньше настоящего — {np.mean(np.array(cnt) >= n1)*100:.0f}% из {len(cnt)}")
P(f"{'признак':24s} разрыв/σ | " + " | ".join(f"{k:>12s}" for k in al))
for r in [r for r in Rk if r[0] == .5][:40]: P(f"{r[2]:24s} {r[3]:7.2f}  | " + " | ".join(f"{md.loc[r[2], k]:12.3g}" for k in al))
P("\nестественные кандидаты:"); 
for k in ["days_since_ath", "mvrv", "btc_sma200w", "since_low365", "btc_ret90", "btc_sma200", "rv10_peak60", "fng30", "fear20_90", "rloss_exh", "rcap30", "vol_on_low"]:
    if k in X: P(f"{k:24s}          | " + " | ".join(f"{md.loc[k, q]:12.3g}" for q in al), "| сейчас", f"{X[k].dropna().iloc[-1]:.3g}")
