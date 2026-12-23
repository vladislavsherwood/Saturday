"""c25: маржа ×1,45 для П14 (c24_margin.py + ряды c25_mo, c25_oiv монеты из scratchpad/c25/feat.json, mkt.json). Запуск (venv c24): C10B_RULES=<mr_*.json> C11_OUT=<json> python c25_margin.py "F s0.75" """
import builtins, json, os, sys
import numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__)); SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; S = SP + "c24/dcache/"; os.environ["DCA_CACHE"] = S.rstrip("/"); _o = builtins.open
def op(p, *a, **k):
    if isinstance(p, str):
        q = os.path.abspath(p)
        if q.startswith(HERE + "/cache/") and os.path.exists(S + os.path.basename(q)): p = S + os.path.basename(q)
        if q in (HERE + "/found/market_extra.json", HERE + "/found/liq_extra.json"): p = S + os.path.basename(q)
    return _o(p, *a, **k)
builtins.open = op; sys.path.insert(0, HERE); src = _o(HERE + "/c11_margin.py").read(); i = src.index('if __name__ == "__main__":'); g = {"__file__": HERE + "/c11_margin.py", "__name__": "c11m"}; exec(compile(src[:i], "c11_margin", "exec"), g)
F, M = json.load(_o(SP + "c25/feat.json")), json.load(_o(SP + "c25/mkt.json")); A4D = g["NS"]["A4D"]; prev = A4D.Book.ind; D0 = pd.Timestamp("1970-01-01"); ser = lambda v, t0: pd.Series(np.array(v, float), index=D0 + pd.to_timedelta(np.arange(len(v)) + t0, unit="D")); mo = ser(M["f"]["p_a_oc7"], M["t0"]); seen = {}
def ind(self, k):
    I = prev(self, k)
    if "c25_mo" not in I:
        s = self.coins[k][0].replace("-USD", ""); n = s if s in F["f"]["p_oivol"] else s.rstrip("0123456789"); v = F["f"]["p_oivol"].get(n); ix = I["fng"].index; I["c25_mo"] = mo.reindex(ix); I["c25_oiv"] = ser(v, F["t0"]).reindex(ix) if v else pd.Series(np.nan, index=ix)
        if s not in seen: seen[s] = 1; print(f"  {s}: ряд OI/оборот {'есть, дней ' + str(int(I['c25_oiv'].notna().sum())) if v else 'НЕТ'}", flush=True)
    return I
A4D.Book.ind = ind; g["__name__"] = "__main__"; exec(compile(src[i:], "c11_margin_main", "exec"), g)
