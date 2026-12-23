"""c29 круг 2: смеси идей Т и М с combo8 (5/10/20%), против векселей, К, Э1; связь в обвалах; нужный доход. Запуск: python3 c29_r2.py"""
import c29_ideas as I
import c29_judge as J
import c29_lib as L

if __name__ == "__main__":
    lg = L.Log("r2"); S = {"Т тренд BTC": I.worst(I.T), "М тренды вне крипты": I.worst(I.M)}
    for nm, s in S.items():
        J.judge(lg, nm, s)
        for b in ("K", "E1"): J.judge(lg, nm, s, b, modes=("hold",))
        lg("нужный доход в год, чтобы не проиграть базе (10%): " + ", ".join(f"{b} {J.need(b, s, .1):+.0%}" for b in ("combo8", "K", "E1", "DCA")))
    lg("\nСвязь в обвалах"); [J.link(lg, nm, s) for nm, s in S.items()]
