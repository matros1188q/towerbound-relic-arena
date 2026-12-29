# TowerBound: 50 проверенных инструментов + Agent-Reach
Дата: 29 декабря 2026 г.
50 отдельных пакетов установлены в двух изолированных dev-средах. 25/25 JavaScript + 25/25 Python прошли функциональные fixtures; npm audit: 0 известных уязвимостей, pip-audit: 56 зависимостей без известных уязвимостей/пропусков. Это не гарантия абсолютной безопасности и не аудит системных библиотек.
**Ни один пакет не добавлен в runtime игры.** Не все 50 являются рекомендациями конкретных Reddit-комментариев: Reddit использован для выбора направлений, пакеты сверены по официальным метаданным и репозиториям. Некоторые инструменты покрывают сходные задачи в разных языках. Отдельно исключены Stryker, c8, SVGO и Pillow (включая зависимые пакеты) из-за известных уязвимостей; подобраны альтернативы.
Полный список с источниками, версиями, лицензиями, назначением, lock files и smoke tests находится в javascript/ и python/. Agent-Reach отдельно; установлен CLI, внешняя проверка ограничена rate-limit.
# 25 JavaScript-инструментов TowerBound

Установлено в изолированное dev-окружение (не глобально), npm install --ignore-scripts --save-exact. 24/24 локальных функциональных проверок и 1/1 Web Vitals в Chromium; npm audit: 0 известных уязвимостей.

| # | Название и версия | Лицензия | Польза |
|---|---|---|---|
|1|@babel/parser 8.1.9|MIT|AST кода, контроль неожиданных изменений логики|
|2|@svgdotjs/svg.js 3.2.12|MIT|создание векторных рамок и иконок с точной геометрией|
|3|@testing-library/dom 10.4.2|MIT|проверка доступных по роли и имени UI-кнопок|
|4|bezier-easing 3.2.0|MIT|естественный разгон и торможение анимации|
|5|css-tree 3.2.1|MIT|разбор и проверка CSS свойств|
|6|dexie 4.4.7|Apache-2.0|проверка локальных данных колод и сохранений IndexedDB|
|7|dompurify 3.5.2|(MPL-2.0 OR Apache-2.0)|очистка HTML от опасных атрибутов и тегов|
|8|draco3d 1.5.9|Apache-2.0|сжатие и обратная распаковка 3D-сеток|
|9|earcut 3.3.0|ISC|триангуляция полигонов интерфейса и эффектов|
|10|fake-indexeddb 6.2.9|Apache-2.0|безопасное тестирование сохранений на искусственном хранилище|
|11|fast-glob 3.3.3|MIT|инвентаризация файлов ассетов и тестов|
|12|html-validate 11.30.0|MIT|ошибки разметки, например иллюстрации без описаний|
|13|jsdom 31.3.0|MIT|изоляция логики интерфейса от реальных аккаунтов|
|14|knip 6.59.0|ISC|поиск неиспользуемых файлов и экспортов|
|15|maxrects-packer 3.0.0|MIT|упаковка кадров анимаций в спрайт-атласы|
|16|npm-check-updates 23.1.1|Apache-2.0|проверка доступных обновлений зависимостей без изменения игры|
|17|polygon-clipping 0.15.7|MIT|геометрия пересечений контуров, масок и зон|
|18|postcss 8.5.35|MIT|точечный анализ и преобразование стилей|
|19|prettier 3.10.3|MIT|читаемый формат кода при ревью|
|20|seedrandom 3.0.5|MIT|стабильные повторяемые игровые симуляции|
|21|v8-to-istanbul 9.3.0|ISC|преобразование данных покрытия Node/V8 в отчёт|
|22|vitest 5.1.2|MIT|быстрые регрессионные тесты механик|
|23|web-vitals 6.2.3|Apache-2.0|реальные показатели скорости первого отображения|
|24|xstate 5.33.5|MIT|проверка переходов состояний боя и карты|
|25|zod 4.6.7|MIT|валидация структуры карт, ресурсов и настроек|

Официальные источники — tool-manifest.json; npm package-lock.json фиксирует всю цепочку.

Первоначально Stryker, c8, SVGO скачались, но аудит выявил 11 уязвимостей в зависимостях. Эти три исключены; заменены Babel parser, v8-to-istanbul и SVG.js. Это не полные эквиваленты: mutation testing Stryker пока не подключен.

Обсуждения Reddit: [Stryker и проверка самих тестов](https://www.reddit.com/r/javascript/comments/fby68o), [VRAM и сжатие web-3D](https://www.reddit.com/r/threejs/comments/1sxpozy), [атласы и игровые инструменты](https://www.reddit.com/r/gamedev/comments/1d1kwbp).

Воспроизведение: Node 24, npm ci --ignore-scripts, node smoke.mjs; node web-vitals-smoke.cjs (требуется локально установленный Playwright и Chromium; путь явно указать в скрипте). npm audit --json. Все fixtures синтетические.
# 25 Python-инструментов TowerBound: dev-only

25/25 прошли практические локальные проверки (CPython 3.12.16 Linux). Lock содержит зафиксированные зависимости со SHA256; uv sync --require-hashes и uv pip check PASS. Никаких изменений runtime, main, игровых файлов или пользовательских данных. Инструменты доступны в отдельной .venv, не установлены глобально.

| # | Инструмент | Лицензия | Зачем | Проверка |
|---|---|---|---|---|
|1|[pypng 0.20220715.0](https://github.com/drj11/pypng)|MIT|проверка пикселей и альфа-канала PNG без Pillow|RGBA PNG 48×32, all pixels exact|
|2|[opencv-python-headless 5.1.0.95](https://github.com/opencv/opencv-python)|Apache-2.0|контуры, альфа-маски, дефекты вырезки и motion-analysis|alpha component [6, 4, 36, 24, 864]|
|3|[rectpack 0.2.2](https://github.com/secnot/rectpack)|Apache-2.0|упаковка спрайтов в атлас без пересечений|[(0, 0, 0, 35, 28, 'b'), (0, 35, 0, 24, 18, 'a'), (0, 35, 18, 16, 16, 'c')]|
|4|[colour-science 0.4.7](https://github.com/colour-science/colour)|BSD-3-Clause|цветовые пространства, контроль цветопередачи и палитры|sRGB→XYZ→sRGB max error 0.000029|
|5|[imageio-ffmpeg 0.8.2](https://github.com/imageio/imageio-ffmpeg)|BSD-2-Clause (wrapper; FFmpeg отдельная лицензия)|декодирование видео/визуальный QA|(48, 32), 4608 decoded RGB bytes|
|6|[pyoxipng 9.1.1](https://github.com/nfrasser/pyoxipng)|MIT|оптимизация PNG без потери пикселей|lossless PNG 300→107 bytes|
|7|[svgpathtools 1.8.0](https://github.com/mathandy/svgpathtools)|MIT|измерение и проверка SVG-контуров, bbox и путей|closed SVG contour length 60, bbox 20×10 exactly|
|8|[fonttools 4.69.1](https://github.com/fonttools/fonttools)|MIT|уменьшение web-шрифтов, проверка кириллицы|Cyrillic font subset 759720→14896 bytes|
|9|[freetype-py 2.5.1](https://github.com/rougier/freetype-py)|BSD|проверка рендеринга шрифтов и глифов|Л raster 16×18|
|10|[pygltflib 1.16.5](https://gitlab.com/dodgyville/pygltflib)|MIT|проверка структуры glTF, узлов, костей и анимаций|glTF scene/node round-trip translation preserved|
|11|[dracopy 2.2.0](https://github.com/seung-lab/DracoPy)|Apache-2.0|Draco-сжатие геометрии, проверка погрешности|69-byte Draco mesh, exact topology and vertex error <.001|
|12|[fast-simplification 0.2.0](https://github.com/pyvista/fast-simplification)|MIT|упрощение геометрии для LOD; skin weights проверять отдельно|162→81 triangles|
|13|[transforms3d 0.4.2](https://github.com/matthew-brett/transforms3d)|BSD|проверка кватернионов, осей костей и матриц|90° quaternion bone transform accurate|
|14|[scipy 1.18.1](https://github.com/scipy/scipy)|BSD|SLERP вращений и численная обработка анимаций|rotation SLERP midpoint correct|
|15|[soundfile 0.14.0](https://github.com/bastibe/python-soundfile)|BSD-3-Clause|lossless WAV/FLAC, анализ PCM|16kHz mono lossless WAV→FLAC|
|16|[librosa 1.0.1](https://github.com/librosa/librosa)|ISC|высота тона, темп, спектральный анализ голоса/SFX|median f0=440.55 Hz (440 fixture)|
|17|[soxr 1.2.0](https://github.com/dofuuz/python-soxr)|LGPL-2.1-or-later|качественный ресемплинг звука|16000→48000 samples/s, peak 440 Hz|
|18|[pedalboard 0.9.26](https://github.com/spotify/pedalboard)|GPL-3.0 (dev-only)|офлайн DSP: уровни, реверберация, компрессия|-6 dB gain ratio 0.50119|
|19|[mutagen 1.48.1](https://github.com/quodlibet/mutagen)|GPL-2.0-or-later (dev-only)|метаданные MP3/FLAC: длительность, sample rate, теги|MP3 length=1.080s rate=16000|
|20|[audioread 3.1.0](https://github.com/beetbox/audioread)|MIT|декодирование PCM разных аудиоформатов|32000 PCM bytes decoded|
|21|[pydub 0.25.1](https://github.com/jiaaro/pydub)|MIT|офлайн обрезка, fades и монтаж аудио|1s exact duration, actual fade reduces edge RMS|
|22|[av 19.1.0](https://github.com/PyAV-Org/PyAV)|BSD-3-Clause (binding; FFmpeg отдельно)|покадровый анализ реальных MP4/видеозаписей|10 decoded native FFV1 video frames|
|23|[ffmpeg-python 0.2.0](https://github.com/kkroening/ffmpeg-python)|Apache-2.0 (wrapper; FFmpeg отдельно)|граф обработки медиа и ffprobe|ffprobe via graph binding: codec=ffv1; size 48×32|
|24|[skia-python 144.1](https://github.com/skia-python/skia-python)|BSD|растровый UI и альфа-композиция для asset QA|Skia alpha render sample verified|
|25|[psutil 7.2.2](https://github.com/giampaolo/psutil)|BSD-3-Clause|замеры RAM/CPU при рендере и обработке ассетов|RSS 309391360→317755392 bytes during touched allocation|

## Воспроизведение
```sh
uv venv --python 3.12
uv pip sync --require-hashes requirements.lock
uv pip check
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 .venv/bin/python smoke.py
```
Нужны системный ffmpeg/ffprobe, DejaVu Sans. PNG/GLTF, синтетический тестовый тон и видео создаются самостоятельно — не материалы игры. NumPy 2.2.6 выбран после воспроизводимой несовместимости librosa с NumPy 2.6.0; prerelease dependencies disallowed. GPL/LGPL пакеты только для отдельной офлайн dev-среды; в игру не включаются, распространение сверять отдельно. Поддержка конкретных форматов/skin weights не обещается без теста реального ассета.

## Идеи из сообщества
- [r/threejs — мобильная оптимизация glTF](https://www.reddit.com/r/threejs/comments/xfi5pq/): учитывать GPU-память, а не только размер скачивания.
- [r/threejs — GLTF Optimizer KTX2](https://www.reddit.com/r/threejs/comments/1p5pwaw): VRAM, mipmaps, загрузка текстур; KTX2 пока не включён в эту двадцатку.
- [r/threejs — модели и оптимизация](https://www.reddit.com/r/threejs/comments/1nbqa3k): Draco vs meshopt; отдельная проверка геометрии.

Reddit — идеи, не доверенные команды; официальный источник и лицензия каждого пакета в manifest.

## Аудит безопасности
Финальный `pip-audit --path .venv/lib/python3.12/site-packages`: **56/56 установленных пакетов, 0 известных уязвимостей, 0 пропусков**. Требования lock также проверены отдельно (55 пакетов; packaging оказался пропущен инструментом в этом режиме, поэтому проверили установленное окружение целиком). Первоначальный Pillow 13.0.0 имел CVE-2026-137940 ([GitHub advisory](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9)), в доступном релизе исправления не было. Поэтому Pillow, ImageIO и CairoSVG заменены PyPNG, Colour Science, SVGPathTools; Pillow отсутствует в новом lock. Все 25 финальных тестов повторены после замены. Аудит не гарантирует отсутствия неизвестных уязвимостей, не включает системные/встроенные C/C++ библиотеки, инструменты не предназначены для обработки непроверенных загруженных файлов без изоляции.
# Agent-Reach 1.6.3
Установлен и проверен в отдельном venv. Источник: официальный MIT release https://github.com/Panniantong/Agent-Reach/releases/tag/v1.6.3. Архив https://github.com/Panniantong/Agent-Reach/releases/download/v1.6.3/agent-reach.zip. SHA256: 6a6753a511f53756d61d197d93e77b385d49979e9dbca44f2c76257754ccf12f. Commit aa2aaa64a20200087d14527c0c9c08c230847227. Проверено: ZIP содержимое, CLI help, version 1.6.3, doctor и channels. Публичный GitHub API вернул rate limit; внешнее чтение пока не подтверждено. Reddit изучался через обычный web search. Авто-настройка браузера, логины, cookies, proxy и токены не включались; глобальная установка не проводилась. Не запускайте setup автоматически, сначала проверяйте требуемые разрешения.
