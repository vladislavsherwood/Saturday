"""c25 круг 2: форма дна у акций, подбор 1926–1969: связь признаков с тем, что дальше (125 дн), внутри эпизодов рынка."""
import sys; sys.path.insert(0, "/home/user/Saturday/app")
from c25_eqlib import *
R, m = load(); P, M, sy, f = feats(R, m); H = 125; rem, fw = target(P, H); PART = sys.argv[1] if len(sys.argv) > 1 else "tune"
zone = (f["ddv"] >= 1.25) & (f["dd"] >= .25) & fw.notna(); ep = episodes(zone); T = pd.Timestamp("1970-01-01"); keep = (ep.index < T) if PART == "tune" else (ep.index >= T)
E = [k for k in sorted(set(ep[keep])) if k >= 0 and zone[(ep == k) & keep].values.sum() > 300]
print("эпизоды:", [(str(ep.index[(ep == k) & keep][0])[:7], str(ep.index[(ep == k) & keep][-1])[:7], int(zone[(ep == k) & keep].values.sum()), round(float(np.nanmedian(rem[zone][(ep == k) & keep].values)), 2)) for k in E])
rows = {}
for nm, F in f.items():
    c = []
    for k in E:
        q = ((ep == k) & keep).values; z = zone.values[q]; x = pd.Series(F.values[q][z]); a = pd.Series(fw.values[q][z]); r = pd.Series(rem.values[q][z]); ok = x.notna()
        if ok.sum() > 200 and x[ok].nunique() > 1: c.append((x[ok].rank().corr(a[ok].rank()), x[ok].rank().corr(r[ok].rank())))
    c = np.array(c); rows[nm] = [len(c), np.nanmean(c[:, 0]), np.mean(c[:, 0] > 0), np.nanmean(c[:, 1]), np.mean(c[:, 1] > 0)] if len(c) else [0] + [np.nan] * 4
O = pd.DataFrame(rows, index=["эп", "к росту 125", "доля +", "к остатку падения", "доля +"]).T; print(O.reindex(O.iloc[:, 1].abs().sort_values(ascending=False).index).round(2).to_string())
