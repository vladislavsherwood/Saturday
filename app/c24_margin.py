"""c24: маржа ×1,45 (c11_margin.py без изменений: combo8 + F75p, 5 портфелей спот-маржи + 4 перпа, сдвиги −1/0/+1, стресс −20/−30%) для списков правил c24.
Чтение app/cache/<файл> подменяется на scratchpad/c24/dcache (копия c22/dcache). Нужна numba: scratchpad/c24/venv. Запуск: C10B_RULES=<файл {"combo8": [правила]}> C11_OUT=<json> python c24_margin.py "F s0.75" """
import builtins, os, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__)); S = "/tmp/claude-0/s/340590105700/scratchpad/c24/dcache/"; os.environ["DCA_CACHE"] = S.rstrip("/"); _o = builtins.open
def op(p, *a, **k):
    if isinstance(p, str):
        q = os.path.abspath(p)
        if q.startswith(HERE + "/cache/") and os.path.exists(S + os.path.basename(q)): p = S + os.path.basename(q)
        if q == HERE + "/found/market_extra.json" or q == HERE + "/found/liq_extra.json": p = S + os.path.basename(q)
    return _o(p, *a, **k)
builtins.open = op; sys.path.insert(0, HERE); sys.argv[0] = HERE + "/c11_margin.py"
runpy.run_path(HERE + "/c11_margin.py", run_name="__main__")
