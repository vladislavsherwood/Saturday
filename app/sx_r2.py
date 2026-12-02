"""SX круг 2: лимитный лонг на фитиль (WL) — защитные стопы пошире и агрессивные варианты (мельче уровень, короче выход, лесенка из двух уровней).
Подбор DEV2, устойчивость OLD. Запуск: python3 sx_r2.py"""
import numpy as np

import st5_lib as S
import sx_lib as X
import sx_r1 as R


def WLs(D, tpr, H, slx, fixed=None):
    """стоп = slx·D·σ ниже входа (или fixed доля)"""
    def mk(d):
        sg, B = R.sig_(d); L = d["c"] * np.exp(-D * sg); s = np.where(np.isfinite(sg), 1.0, 0.0)
        sl = fixed if fixed else (slx * D * sg if slx else 0.0)
        return s, {"limit": L, "tp": tpr * D * sg, "sl": sl, "hold": H}
    return mk


if __name__ == "__main__":
    print("=== защитные стопы (D 14 / 21, тейк ½, 4ч) ===")
    for D in (14, 21):
        for slx, fx in ((0, None), (1.5, None), (2, None), (3, None), (0, 0.08), (0, 0.15)):
            R.go(f"WL −{D}σ стоп {f'{slx}·Dσ' if slx else (f'{fx:.0%}' if fx else 'нет')}", WLs(D, 0.5, 48, slx, fx))
    print("\n=== агрессивнее: быстрый выход и полный тейк ===")
    for D in (12, 14, 17):
        for tpr, H in ((0.5, 12), (0.5, 24), (1.0, 24), (1.0, 48), (0.3, 24)):
            R.go(f"WL −{D}σ тейк {tpr} выход {H * 5}мин", WLs(D, tpr, H, 0))
    print("\n=== 15 мин ===")
    for D in (8, 10, 14):
        for H in (8, 16):
            R.go(f"WL15 −{D}σ тейк ½ выход {H * 15 // 60}ч", WLs(D, 0.5, H, 0), 15)
