"""c23 круг 6: на чём держится счёт — только возраст/дешевизна, без каждого признака, соседние пороги, плацебо; перенос на альты."""
from c23_ev import *
P = Log("r6"); Z5 = pd.read_pickle(W + "r5.pkl"); A, S = Z5["A"], Z5["S"]; x = X; k = list(A.columns)
q = lambda n, s: (n, quality(s)); R = [q("полный счёт ≥ 0,55", S >= .55), q("только возраст > 300 и цена < 1,3×200нед", (A[k[0]] == 1) & (A[k[1]] == 1)), q("возраст, дёшево, майнеры (все 3)", A[[k[0], k[1], k[4]]].sum(axis=1) == 3)]
sub = lambda d: A.drop(columns=d).mean(axis=1)
for i in range(len(k)): R.append(q(f"без «{k[i].split(':')[0].split(' (')[0][:30]}» ≥ 0,55", sub([k[i]]) >= .55))
R.append(q("без возраста и дешевизны ≥ 0,55", sub(k[:2]) >= .55)); R.append(q("без возраста и дешевизны ≥ 0,45", sub(k[:2]) >= .45)); R.append(q("без возраста/дешевизны/майнеров ≥ 0,5", sub([k[0], k[1], k[4]]) >= .5))
# в чистой форме: внутри «возраст и дёшево» остальные 9 признаков отличают дно?
g = (A[k[0]] == 1) & (A[k[1]] == 1); r9 = sub(k[:2])
for lo, hi in ((0, .3), (.3, .45), (.45, .6), (.6, 1.01)): R.append(q(f"  возраст+дёшево, остальные 9: {lo}–{hi}", g & (r9 >= lo) & (r9 < hi)))
show(R, P)
# соседние пороги признаков
def score(age=300, ch=1.3, y=0, rs=10, hp=.1, bd=.67, fu=.005, ex=0, nd=45, vo=-.6, rv=.4):
    B = pd.DataFrame({"a": x.days_since_ath > age, "b": x.btc_sma200w < ch, "c": x.y2_d60 < y, "d": x.rsi_div > rs, "e": x.hashprice_pct2y < hp, "f": x.btcd_rng180 > bd, "g": (x.fund30 < fu).where(x.fund30.notna(), x.fusd_pct1y < .25), "h": x.exch_btc30 < ex, "i": x.ndx_since_low <= nd, "j": x.vol_on_low > vo, "k": x.rv10_peak60 < rv}).astype(float)
    for a, s in zip(B.columns, A.columns): B[a] = B[a].where(A[s].notna())
    return B.mean(axis=1).where(B.notna().sum(axis=1) >= 6)
N = [("возраст 200", dict(age=200)), ("возраст 250", dict(age=250)), ("возраст 350", dict(age=350)), ("дёшево 1,15", dict(ch=1.15)), ("дёшево 1,5", dict(ch=1.5)), ("ставка −0,15", dict(y=-.15)), ("ставка +0,1", dict(y=.1)), ("RSI 5", dict(rs=5)), ("RSI 15", dict(rs=15)), ("майнеры 5%", dict(hp=.05)), ("майнеры 20%", dict(hp=.2)), ("доля BTC 0,5", dict(bd=.5)), ("доля BTC 0,8", dict(bd=.8)), ("фандинг 0,003", dict(fu=.003)), ("фандинг 0,008", dict(fu=.008)), ("биржи −1%", dict(ex=-.01)), ("Nasdaq 30", dict(nd=30)), ("Nasdaq 70", dict(nd=70)), ("объём −0,3", dict(vo=-.3)), ("вола 0,3", dict(rv=.3)), ("вола 0,5", dict(rv=.5))]
P("\nсоседние пороги (счёт ≥ 0,55)"); show([(n, quality(score(**d) >= .55)) for n, d in N], P)
# плацебо: каждый признак сдвинут по времени на свой случайный сдвиг
rg = np.random.default_rng(3); C0 = []
for _ in range(200):
    B = np.stack([np.roll(A[a].fillna(A[a].mean()).values, int(rg.integers(500, 4500))) for a in A]); s = pd.Series(B.mean(0), index=IDX); r = quality(s >= .55); C0.append((r["Д180"] - r["случ.Д180"], r["у дна"] - r["случ.у дна"]))
C0 = np.array(C0); r = quality(S >= .55); P(f"плацебо 200 (сдвиг признаков): Д180 к случайному дню той же просадки — мой {r['Д180']-r['случ.Д180']:.1f}, плацебо медиана {np.nanmedian(C0[:,0]):.1f}, 5% лучших {np.nanquantile(C0[:,0], .05):.1f}; у дна +{r['у дна']-r['случ.у дна']:.0f} п.п., плацебо 95% {np.nanquantile(C0[:,1], .95):+.0f}")
# перенос на альты: медиана по монетам стенда Д180 и роста за 180 дн
C1 = COINS.shift(0); fw = C1[::-1].rolling(181, min_periods=60).min()[::-1]; dA = (1 - fw / C1).clip(0, 1); up = np.log(C1.shift(-180) / C1); e = S.shift(1)
for n, m in (("счёт ≥ 0,55", (e >= .55) & zone), ("счёт 0,4–0,55", (e >= .4) & (e < .55) & zone), ("счёт < 0,4", (e < .4) & zone)):
    d = IDX[m & (IDX >= "2018-01-01") & (IDX <= "2026-06-20")]; P(f"альты (~180 монет), {n}: дней {len(d)}, медиана ещё −{100*np.nanmedian(dA.loc[d].median(axis=1)):.0f}% за 180 дн, рост через 180 дн {100*(np.exp(np.nanmedian(up.loc[d].median(axis=1)))-1):+.0f}%; ETH ещё −{100*dA.loc[d,'ETH'].median():.0f}%, рост {100*(np.exp(up.loc[d,'ETH'].median())-1):+.0f}%; BTC рост {100*(np.exp(np.log(c.shift(-180)/c)[d].median())-1):+.0f}%")
# честнее: одинаковое число дней (верхние 18% дней зоны по счёту в каждом падении не выравниваю — общий порог), мера — средний лог дальнейшего падения против той же просадки
m0 = zone & ~unk; lf = -np.log(1 - D180.clip(0, .95)); bz = pd.Series(np.nan, index=IDX)
for f, _, _ in FOLDS:
    i = IDX[m0 & (fold == f)]; dv, tv = dd[i].values, lf[i].values; bz[i] = [tv[np.abs(dv - z) < .05].mean() for z in dv]
gn = (bz - lf); K = 640
def stat(s):
    v = s.shift(1)[m0].dropna(); v = v + rg.normal(0, 1e-6, len(v)); d = v.nlargest(K).index; pf = gn[d].groupby(fold[d]).mean(); return gn[d].mean(), int((pf > 0).sum()), len(pf)
me = stat(S); pl = []
for _ in range(500):
    B = np.stack([np.roll(A[a].fillna(A[a].mean()).values, int(rg.integers(400, 5000))) for a in A]); pl.append(stat(pd.Series(B.mean(0), index=IDX))[0])
s9 = stat(A.drop(columns=k[:2]).mean(axis=1)); s2 = stat(A[k[:2]].mean(axis=1) + 0)
P(f"верхние {K} дней зоны: выигрыш к той же просадке (лог) счёт {me}, без возраста/дешевизны {s9}, только возраст+дёшево {s2}; плацебо 95% {np.quantile(pl, .95):.3f}, доля плацебо не хуже счёта {np.mean(np.array(pl) >= me[0]):.3f}, не хуже 9 признаков {np.mean(np.array(pl) >= s9[0]):.3f}")
