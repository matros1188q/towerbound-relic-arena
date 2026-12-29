# TowerBound — инструменты разработки (26)

Набор **dev-only**, проверен 29.12.2026 в отдельной Linux x86-64 среде. Не изменяет `index.html`, игровые механики, сохранения, Service Worker, оформление или production-зависимости. Не требует платных сервисов/API. Глобальная регистрация в системный каталог Codex не выполнялась: инструменты реально установлены в изолированной рабочей среде, а зафиксированные версии и инструкция позволяют восстановить их в новой сессии. Не добавлять `node_modules`, `.venv`, исполняемые модели, кэши и тестовый арт в Git.

| Инструмент | Практическая польза | Проверка |
|---|---|---|
| [ESLint](https://github.com/eslint/eslint) | Ошибки игрового JavaScript | Необъявленная функция обнаружена |
| [Stylelint](https://github.com/stylelint/stylelint) | CSS-регрессии | Неверный цвет обнаружен |
| [Parse5](https://github.com/inikulin/parse5) | Синтаксис и структура HTML | Дублирующийся атрибут обнаружен |
| [Fast-check](https://github.com/dubzzz/fast-check) | Генеративные проверки колод, баланса, сохранений | 1000 сценариев; намеренная ошибка поймана |
| [AJV](https://github.com/ajv-validator/ajv) | Схемы карточек, наград и сохранений | Недопустимое значение энергии отвергнуто |
| [Axe-core](https://github.com/dequelabs/axe-core) | Доступность мобильного интерфейса | Нативный Chromium: кнопка без имени обнаружена и исправление подтверждено |
| [Pixelmatch](https://github.com/mapbox/pixelmatch) | Пиксельная регрессия скриншотов | Один изменённый пиксель обнаружен |
| [SSIM](https://github.com/obartra/ssim) | Сравнение визуальной похожести | Идентичная и отличная картинки разделены |
| [Sharp](https://github.com/lovell/sharp) | Прозрачные WebP, размер и вес ассетов | WebP с альфа-каналом прочитан |
| [Resvg](https://github.com/yisibl/resvg-js) | Рендер SVG в качественный PNG | PNG с валидной сигнатурой |
| [glTF Transform Core](https://github.com/donmccurdy/glTF-Transform) | Чтение, запись и редактирование GLB | Треугольная модель экспортирована и прочитана |
| [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) | Контроль корректности GLB перед интеграцией | 0 ошибок; 3 вершины |
| [ImageHash](https://github.com/JohannesBuchner/imagehash) | Поиск повторов/почти одинаковых иллюстраций | Дубликат и отличная картинка разделены |
| [Trimesh](https://github.com/mikedh/trimesh) | Размеры, геометрия и топология 3D | Замкнутая модель, объём, GLB |
| [Scikit-image](https://github.com/scikit-image/scikit-image) | Маски персонажей, контуры, удаление мелкого мусора | Отделены главный объект и мусор |
| [Pyloudnorm](https://github.com/csteinmetz1/pyloudnorm) | Уровень LUFS речи и SFX | Тестовый сигнал нормализован до −20 LUFS |
| [WebRTC VAD](https://github.com/daanzu/py-webrtcvad-wheels) | Речь/тишина для анимации Лиры и озвучки | Тишина не признана речью |
| [PySubs2](https://github.com/tkarabela/pysubs2) | Тайминг SRT/ASS | Русские субтитры сдвинуты и сохранены |
| [Ruff](https://github.com/astral-sh/ruff) | Проверки Python-скриптов ассетов | Неиспользуемый импорт обнаружен |
| [SQLFluff](https://github.com/sqlfluff/sqlfluff) | Разбор PostgreSQL/Supabase SQL без запуска миграций | Локальный SELECT разобран |
| [Meshoptimizer](https://github.com/zeux/meshoptimizer) | Оптимизация буферов геометрии 3D | Треугольный буфер закодирован и точно декодирован |
| [glTF Transform Functions](https://github.com/donmccurdy/glTF-Transform) | Дедупликация материалов, удаление неиспользуемого | Избыточный материал удалён |
| [Dependency-cruiser](https://github.com/sverweij/dependency-cruiser) | Контроль зависимостей и циклических импортов | Цикл двух модулей обнаружен |
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) | Лабораторная диагностика производительности и доступности | Запущен на локальном стенде; не измерение TowerBound или физического iPhone |
| [Sparticuz Chromium](https://github.com/Sparticuz/chromium) | Воспроизводимый headless браузер при недоступном системном | Запущен и использован в Axe и Lighthouse |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Посекундные формы губ по голосу, phonetic recognizer | 16 mouth cues по исходной русской реплике разбойника |

## Восстановление

Из каталога этой подборки: `bash bootstrap.sh /absolute/writable/towerbound-toolkit` (Linux x86-64, Node 24, Python 3.12, uv, Playwright Python). Устанавливает в отдельный выбранный каталог: `npm ci --ignore-scripts`, Python wheels с хешами, Rhubarb официальный binary с локально зафиксированным SHA256. Требует сетевого доступа к обычным реестрам, не использует токены VK/Supabase и не меняет настройки Codex. При неизвестных ошибках остановиться, не ослаблять проверки. `npm audit` для основного и дополнительного набора на дату проверки: 0 известных уязвимостей; Python `uv pip check`: совместимость, **не полноценный security audit**. Stryker не включён из-за уязвимых зависимостей; Fast-check уже проверен на специально сломанном инварианте. Старые уязвимые версии HTMLHint/SVGO заменены Parse5/Resvg.

`smoke-node.mjs`, `smoke-python.py`, `smoke-extra-browser.sh` проверяют только локальные тестовые фикстуры. Для Rhubarb на оригинальной речи: конвертировать **существующий разрешённый речевой** клип в mono WAV 16kHz, запустить `rhubarb -r phonetic -f json -o mouth-cues.json voice.wav`; анимировать реальные формы рта по меткам, проверять произношение вручную. Не считать фонетические метки доказательством идеальной русской артикуляции. Для игровой боевой логики применять Fast-check к реальным экспортированным функциям и seed, сохранять контрпример; для iPhone использовать реальные мобильные размеры, Chromium/WebKit — только лабораторные, не физический телефон. Не запускать Lighthouse против серверов игрока, если можно использовать локальную копию. Все версии и источники — в `tool-catalog.json`.
