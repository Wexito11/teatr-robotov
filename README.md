<div align="center">

# Театр роботов

**Два детских спектакля для настоящих роботов**

[![Проверка](https://github.com/Wexito11/teatr-robotov/actions/workflows/proverka.yml/badge.svg)](https://github.com/Wexito11/teatr-robotov/actions/workflows/proverka.yml)

![Шесть роботов прыгают звёздочкой в финале «Щелкунчика»](docs/img/pryzhki.gif)

</div>

**[Открыть 3D-спектакль в браузере](https://wexito11.github.io/teatr-robotov/spektakl3d/)**

Здесь всё для постановки: 3D-спектакль в браузере, движения для каждого робота, обучение в облаке и план по секундам.
Выбираешь от 3 до 6 роботов, гуманоидов и собак, а роли распределяются сами.

| «Теремок» | «Щелкунчик» |
| :---: | :---: |
| ![Медведь выглядывает из-за шторы, а остальные его не видят](docs/img/teremok.jpg) | ![Мышиный король стоит за спиной у Маши, Щелкунчик ещё спит](docs/img/shchelkunchik.jpg) |
| Сказка о том, что большой не обижает, а кто сломал, тот чинит | Зал кричит «Сзади!», хлопками заряжает Щелкунчика, а Король под конец просится на праздник |

## Попробовать

Нужны Ubuntu и Python 3.10 или новее. Мощная видеокарта не нужна.

```bash
git clone https://github.com/Wexito11/teatr-robotov
cd teatr-robotov

xdg-open spektakl3d/index.html        # весь спектакль в браузере
bash posmotret.sh x2 all              # движения AgiBot X2 в MuJoCo
python3 director.py                   # выбрать роботов и получить план
```

## Роботы

| | Робот | Движений | Обучение | Запуск на роботе |
| :---: | --- | :---: | --- | --- |
| <img src="docs/img/robot_x2.jpg" width="70" alt="AgiBot X2"> | **AgiBot X2 Ultra** ×2 | 71 | В симуляции выдержал все движения, средняя ошибка 2,4 см | Есть программа и [репетиция без робота](docs/na_robote.md), на роботе ещё не пробовали |
| <img src="docs/img/robot_g1.jpg" width="70" alt="Unitree G1"> | **Unitree G1** ×2 | 71 | В симуляции выдержал все движения, средняя ошибка 2,2 см | Есть программа и [репетиция без робота](docs/na_robote.md), на роботе ещё не пробовали |
| <img src="docs/img/robot_h2.jpg" width="70" alt="Unitree H2"> | **Unitree H2** | 71 | В симуляции выдержал все движения, точность 98 из 100 | |
| <img src="docs/img/robot_r1.jpg" width="70" alt="Unitree R1"> | **Unitree R1** | 71 | В симуляции выдержал все движения, точность 99 из 100 | |
| <img src="docs/img/robot_t800.jpg" width="70" alt="EngineAI T800"> | **EngineAI T800** | 71 | В симуляции выдержал все движения, точность 97 из 100 | |
| <img src="docs/img/robot_bumi.jpg" width="70" alt="Noetix Bumi"> | **Noetix Bumi** | 71 | В симуляции выдержал все движения, точность 97 из 100 | |
| <img src="docs/img/robot_booster.jpg" width="70" alt="Booster T1"> | **Booster** (показан T1) | 71 | В симуляции выдержал все движения, точность 99 из 100 | |
| <img src="docs/img/robot_go2.jpg" width="70" alt="Unitree Go2"> | **Unitree Go2** ×3 | 53 | Не начато | |

## Инструкции

| О чём | Где |
| --- | --- |
| Состав, роли, план по секундам, эмоции на экране X2 | [docs/spektakl.md](docs/spektakl.md) |
| Обучение роботов на сервере с видеокартой | [docs/obuchenie.md](docs/obuchenie.md) |
| Запуск на настоящем роботе | [docs/na_robote.md](docs/na_robote.md) |
| Камера над сценой и метки на роботах | [docs/kamera.md](docs/kamera.md) |
| Движения: просмотр и формат файлов | [docs/dvizheniya.md](docs/dvizheniya.md) |

Обучить X2 одной командой, когда сервер уже создан:

```bash
CHASOV=4 VYKL=1 bash yandex.sh pusk x2      # учить четыре часа, потом выключить сервер
```

## Что где лежит

```text
spektakl3d/      3D-постановка: index.html для показа, src/ и build.py для правок
director.py      роли, метки, сигналы; teremok.json и shchelkunchik.json: расписания
lico.py          эмоции на экране AgiBot X2
repliki.csv      реплики для озвучки
motions/         движения в суставах каждого робота
models/          упрощённые модели для просмотра
posmotret.sh     просмотр в MuJoCo
repetitsiya.sh   репетиция запуска X2 и G1, без робота
kamera.sh        камера над сценой: где стоят роботы, предупреждение о сближении
yandex.sh        сервер в Yandex Cloud: создать, учить, скачать, удалить
oblako.sh        само обучение, работает на сервере; x2/ и blink/: его части для разных роботов
get_robots.sh    официальные модели и SDK всех роботов, около 6 ГБ
tests/           проверка, которая запускается при каждом изменении
```

## Безопасность

- Файлы из `motions/` нельзя отправлять прямо в моторы: это позы, а не управление.
- Первый запуск политики всегда на подвесе и с кнопкой остановки в руках.
- Успех в симуляции не означает, что робот сделает то же на полу.

## Лицензии

Модели роботов упрощены из официальных файлов производителей, их лицензии лежат в
[models/LICENSES.txt](models/LICENSES.txt). Код обучения скачивается из репозиториев авторов и сюда не входит.
Лицензия на сам проект пока не выбрана: код можно смотреть, а использовать с разрешения автора.
