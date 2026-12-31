# Запуск на роботе

[← На главную](../README.md)

> [!WARNING]
> Только после видео из симуляции, на подвесе и с кнопкой остановки в руках. Людей рядом с роботом быть не должно.

## Репетиция X2 и G1 без робота

Команды идут так же, как настоящему роботу: у X2 через топики ROS 2, у G1 через Unitree SDK. Отвечает на них MuJoCo.
К настоящим роботам скрипт не подключается. Нужен архив `rezultat_x2_*.tar.gz` или `rezultat_g1_*.tar.gz`, для X2 ещё ROS 2.

```bash
bash repetitsiya.sh talk bow cheer       # X2: движения подряд, в окне MuJoCo
bash repetitsiya.sh g1 talk bow cheer    # то же для G1
bash repetitsiya.sh vse                  # все движения без окна, отчёт в rezultat_repetitsiya.txt
bash repetitsiya.sh ruchnaya talk bow    # всё с клавиатуры, как с настоящим роботом
```

Программа X2 та же, что для робота. У G1 официальная `deploy_g1.py` играет одно движение и отключает моторы, поэтому
для репетиции написана `x2/g1_podryad.py`: она играет движения подряд и работает только в симуляции.
Сообщения для X2 здесь учебные, `x2/soobshcheniya`. На самом роботе нужен полный пакет `aimdk_msgs` из AimDK.

## Порядок

1. Посмотреть в `proverka.txt` и на видео, что робот выдержал движение до конца.
2. Повесить робота на подвес и запустить политику.
3. Поставить на пол со страховкой. Начинать с движений без шагов: `talk`, `bow`, `knock`, `build`, `laugh`.
4. Движения с шагами брать потом, прыжки последними. Какие где, показывает `motions/report.csv`.

## Программы запуска

| Робот | Чем запускать | Что нужно |
| --- | --- | --- |
| Unitree G1 | [unitree_rl_mjlab](https://github.com/unitreerobotics/unitree_rl_mjlab), раздел Real Deployment. Политика из `odno` | Версия G1 EDU |
| Unitree G1 | [loco-mujoco-real](https://github.com/robfiras/loco-mujoco-real/tree/main/deployment/g1). Папка `politika/` из `g1` | Версия G1 EDU с 29 суставами, unitree_sdk2_python |
| AgiBot X2 Ultra | [loco-mujoco-real](https://github.com/robfiras/loco-mujoco-real/tree/main/deployment/x2). Папка `politika/` из `x2` | X2 Ultra, ROS 2 Humble, AimDK |

Политики из `vse`, `r1`, `h2`, `t800`, `t1` и `bumi` нужны для проверки в симуляции, на настоящих роботов их не ставить.

## Какой у вас X2

Посмотрите табличку сзади на шее.

| Надпись | Подходит ли политика |
| --- | --- |
| X2 Ultra -N | Да, на этой модели она учится |
| X2 Ultra | Суставы стоят так же, разница до 3 мм, но робот легче: 42 кг против 44,8. Перед запуском доучить с его массами |
| X2 EDU | Модель та же, что у «-N», но на этой версии не проверялось. Эмоций на экране нет |
| X2 | Нет, у него другие суставы |

## Остальные роботы

`bash get_robots.sh` скачивает в `~/robots` официальные модели, SDK и код обучения, около 6 ГБ. Он понадобится для Bumi,
Booster, T800, H2 и R1.
