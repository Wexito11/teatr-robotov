#!/usr/bin/env python3
"""Экран на лице AgiBot X2: эмоции для спектакля. Двигает только картинку на экране, моторы не трогает.

  python3 lico.py                       # список эмоций, робот не нужен
  python3 lico.py radost                # показать эмоцию один раз
  python3 lico.py radost --povtor       # показывать по кругу
  python3 lico.py vse                   # показать все по очереди, по 4 секунды
  python3 lico.py plan.json --robot x2_1            # лицо по расписанию «Теремка»
  python3 lico.py plan.json --robot x2_1 --bez      # то же без робота, только текстом

План делает директор: python3 director.py --cast x2_1,g1_1,t800 --json plan.json

Нужны X2 Ultra и ROS 2 с пакетом aimdk_msgs из AimDK (на роботе или на компьютере в его сети).
Номера эмоций: https://x2-aimdk.agibot.com/en/latest/Interface/interactor/screen.html
"""
import argparse
import json
import sys
import time

EMOCII = {  # имя: (номер AimDK, по-русски)
    "morgaet": (1, "моргает"), "spokoen": (10, "спокойствие"), "zakryl_glaza": (40, "закрыл глаза"),
    "otkryl_glaza": (50, "открыл глаза"), "skuchno": (60, "скука"), "spit": (80, "спит"), "radost": (90, "радость"),
    "vostorg": (100, "восторг"), "grust": (110, "грусть"), "sochuvstvie": (120, "сочувствие"), "udivlenie": (130, "недоумение"),
    "ispug": (140, "испуг"), "smuschenie": (150, "милое смущение"), "seryozen": (160, "серьёзность"), "dumaet": (170, "думает"),
    "zlost": (180, "злость"), "yarost": (190, "ярость"), "obozhanie": (200, "обожание"), "zaryadka": (220, "зарядка"),
}
# движение из спектакля: эмоция. Чего здесь нет, играется со спокойным лицом
DVIZHENIYA = {
    "powered_off": "spit", "wake_up": "otkryl_glaza", "idle": "morgaet", "scared": "ispug", "jump_back": "ispug",
    "look_around": "udivlenie", "listen": "dumaet", "sorry": "grust", "defeated": "grust", "fall_defeated": "grust",
    "low_battery": "zaryadka", "menacing_entry": "zlost", "chest_beat": "zlost", "air_punches": "yarost", "throw_slipper": "zlost",
    "laugh": "vostorg", "joy_jump": "vostorg", "victory": "vostorg", "fist_up": "vostorg", "final_pose": "vostorg",
    "super_jump": "vostorg", "star_jump": "vostorg", "jump_turn": "vostorg", "side_jumps": "vostorg", "squat_dance": "vostorg",
    "high_kick": "yarost",
    "peek_left": "udivlenie", "peek_right": "udivlenie", "wave_kids": "radost", "pose_star": "obozhanie", "proud": "seryozen",
    "nervous": "ispug", "walk_tiny": "radost", "walk_proud": "seryozen", "walk_nervous": "udivlenie", "trot": "radost",
    "flee": "ispug", "freeze": "ispug", "scold": "zlost", "dance_oops": "smuschenie", "alone": "grust", "shy_big": "smuschenie",
    "carry": "seryozen",
    "trepak_arms": "vostorg", "trepak_kicks": "vostorg", "cheer": "radost", "clap": "radost", "horovod": "radost",
    "present_gift": "radost", "final_bow": "radost", "dance_step": "radost", "dance_robot": "radost", "dance_wave": "radost",
    "dance_spin": "radost", "dance_fairy": "obozhanie", "waltz": "obozhanie", "offer_hand": "obozhanie", "shy": "smuschenie",
    "toy_march": "seryozen", "sabre_up": "seryozen", "on_guard": "seryozen", "fencing": "seryozen", "build": "seryozen",
    "climb": "seryozen", "conduct": "seryozen", "magic": "seryozen", "cape_bow": "seryozen", "stomp": "seryozen",
}
# выше 10 нельзя: тогда лицо закроет сообщения робота о падении и перегреве
PRIORITET = 5


def dlya(dvizhenie):
    return DVIZHENIYA.get(dvizhenie, "spokoen")


def raspisanie(plan, robot):
    """[(секунда, эмоция)] без повторов подряд."""
    roles = plan.get("roles", {})
    if robot not in roles:
        raise SystemExit(f"Робота {robot} нет в плане. Есть: {', '.join(roles)}")
    if "events" not in plan:
        raise SystemExit("Точное время есть только в плане «Теремка». В плане «Щелкунчика» смотрите лица в печати director.py")
    out = []
    for t, kind, kto, chto in plan["events"]:
        if kind == "move" and kto == roles[robot] and (not out or out[-1][1] != dlya(chto)):
            out.append((t, dlya(chto)))
    return out


class Lico:
    def __init__(self):
        try:
            import rclpy
            from aimdk_msgs.srv import PlayEmoji
        except ImportError as e:
            raise SystemExit(f"Нет {e.name}. Подключите ROS 2 и AimDK: source <папка AimDK>/install/setup.bash")
        self.rclpy, self.Emoji = rclpy, PlayEmoji
        rclpy.init()
        self.node = rclpy.create_node("teatr_lico")
        self.cl = self.node.create_client(PlayEmoji, "/aimdk_5Fmsgs/srv/PlayEmoji")
        if not self.cl.wait_for_service(timeout_sec=8.0):
            raise SystemExit("Экран робота не отвечает. Проверьте сеть с роботом и что это X2 Ultra: у обычного X2 и EDU такой команды нет")

    def pokazat(self, imya, povtor=True):
        q = self.Emoji.Request()
        q.emotion_id, q.mode, q.priority = EMOCII[imya][0], 2 if povtor else 1, PRIORITET
        for _ in range(8):  # как в примере AimDK: робот иногда отвечает не с первого раза
            q.header.header.stamp = self.node.get_clock().now().to_msg()
            f = self.cl.call_async(q)
            self.rclpy.spin_until_future_complete(self.node, f, timeout_sec=0.25)
            if f.done():
                r = f.result()
                if not r.success:
                    print("  робот отказал:", r.message)
                return r.success
        print("  робот не ответил")
        return False


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("chto", nargs="?")
    ap.add_argument("--povtor", action="store_true")
    ap.add_argument("--robot", default="x2_1")
    ap.add_argument("--bez", action="store_true", help="без робота, только показать текстом")
    ap.add_argument("--speed", type=float, default=1.0)
    a = ap.parse_args()
    if not a.chto:
        for k, (n, ru) in EMOCII.items():
            print(f"  {k:<14}{n:>4}  {ru}")
        return
    if a.chto.endswith(".json"):
        with open(a.chto, encoding="utf-8") as f:
            r = raspisanie(json.load(f), a.robot)
        lico, t0 = None if a.bez else Lico(), time.monotonic()
        for t, e in r:
            time.sleep(max(0, t / a.speed - (time.monotonic() - t0)))
            print(f"{int(t) // 60:02d}:{t % 60:04.1f}  {EMOCII[e][1]}", flush=True)
            if lico:
                lico.pokazat(e)
        return
    if a.chto != "vse" and a.chto not in EMOCII:
        sys.exit(f"Нет эмоции {a.chto}. Список: python3 lico.py")
    lico = None if a.bez else Lico()
    for k in EMOCII if a.chto == "vse" else [a.chto]:
        print(f"{k}: {EMOCII[k][1]}", flush=True)
        if lico:
            lico.pokazat(k, a.povtor or a.chto == "vse")
        if a.chto == "vse":
            time.sleep(4 / a.speed)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
