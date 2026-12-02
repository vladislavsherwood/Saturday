"""c10d круг 1: базовые частоты «смерти» по снимкам CMC: из первых 100 (без стейблов) на дату — где монета через 1/2/3 года, и сколько из них есть в стенде (вселенная выживших c9n)."""
import json, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import c10d_fetch as F
ids, S = F.universe(120)
prices = {}
for k, rows in S["d"].items():
    for r in rows: prices.setdefault(str(r[0]), []).append(r[2])
stab = {i: F.is_stable(S["meta"][i], prices.get(i, [])) for i in S["meta"]}
D = sorted(k for k in S["d"] if len(S["d"][k]) > 100)
rk = {k: {r[0]: r[1] for r in S["d"][k]} for k in D}
pr = {k: {r[0]: r[2] for r in S["d"][k]} for k in D}
def top(k, n=100):
    o = []
    for r in S["d"][k]:
        if stab.get(str(r[0])): continue
        o.append(r[0])
        if len(o) >= n: break
    return o
def near(k, days):
    from datetime import date, timedelta
    d = date.fromisoformat(k) + timedelta(days=days)
    c = [x for x in D if x <= d.isoformat()]
    return c[-1] if c and (date.fromisoformat(d.isoformat()) - date.fromisoformat(c[-1])).days < 10 else None
# символы вселенной выживших (стенд c9n: sel+ex+rnd+n100+mine) — по именам файлов не восстановить надёжно; берём из c9n через node заранее
surv = set(json.load(open(sys.argv[1]))) if len(sys.argv) > 1 else set()
print("дата | из 100: через 1 г. вне 200 / вне 500 | через 2 г. вне 200 / вне 500 | через 3 г. вне 500 | к BTC за 2 г. ≤ −75% | есть в стенде выживших")
for k in [x for x in D if x[5:7] == "01" and int(x[8:]) <= 7 and "2017" <= x[:4] <= "2025"]:
    T = top(k); out = []
    for yrs in (1, 2, 3):
        k2 = near(k, 365 * yrs)
        if not k2: out.append(None); continue
        r2 = rk[k2]; out.append((sum(1 for i in T if r2.get(i, 999) > 200), sum(1 for i in T if r2.get(i, 999) > 500)))
    k2 = near(k, 730); dl = None
    if k2:
        b0, b2 = pr[k][1], pr[k2][1]; dl = sum(1 for i in T if (pr[k2].get(i) or 0) / b2 <= 0.25 * pr[k][i] / b0)
    sv = sum(1 for i in T if S["meta"][str(i)][0] in surv)
    f = lambda x, j: "—" if x is None else str(x[j])
    print(f"{k} | {f(out[0],0)} / {f(out[0],1)} | {f(out[1],0)} / {f(out[1],1)} | {f(out[2],1)} | {dl if dl is not None else '—'} | {sv}")
