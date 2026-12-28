# TowerBound: два новых списка (77 упоминаний)

Проверка 28.12.2026. Список 1: 55 строк; список 2: 22 пункта. Повторную загрузку уже имеющихся навыков исключил. Статус «справочник» означает реально сохранённые Markdown-инструкции и лицензию, **не запущенный инструмент**. Внешние программы/MCP/кредиты не подключены. Публичный исходник без LICENSE не даёт разрешения перераспространять. Любая лицензия на код отличается от прав на внешние артовые/аудиофайлы. Указана применимость к нативной HTML/CSS/JS TowerBound, с существующим Supabase, браузерными проверками и готическим полуреалистичным стилем.

## Список 1: спрайты, анимация и 2D
| № / название | Источник и условия | Статус и польза для TowerBound |
|---|---|---|
| 1 Agent Sprite Forge | [0x0funky](https://github.com/0x0funky/agent-sprite-forge), MIT; генерация требует модели/квот/API, codeart локальный | Справочник: generate2dsprite, video2dsprite, codeart2d. Фиксированный силуэт, кадры, единый anchor, chroma-key/QC. Не запускаю модели, не меняю героев и не подменяю арт пиксельным. |
| 2 Pixelbolt | [skulitom](https://github.com/skulitom/Pixelbolt), MIT; локальный Node, без API | Справочник pixelbolt-pixel-art. Рецепты и точное редактирование кадров, атлас VFX/иконок. Для пиксельных прототипов, не для стилистической замены полуреалистичных портретов. CLI/MCP не запущен. |
| 3 sprite-atlas-builder | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник: упаковка кадров, единая геометрия, снижение texture/загрузки. |
| 4 animation-composer | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник: тайминг удара, hold/loop, easing, плавная анимация без перестройки механики. |
| 5 palette-generator | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник: согласовать тёмное золото, красный свет, классовые акценты/статусы, не перерисовывать одобренные арты. |

## Звук
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 6 Lumina SFX | [LuminaBench](https://github.com/LuminaBench/lumina-sfx), split license: runtime MIT, библиотека разрешает звуки в коммерческих играх, запрещает перепаковку конкурирующим набором/skill | Ссылка, не архив библиотека. Локальный CPU/Node; пригодится для ударов, шагов, UI и атмосфер, без новой платы за модель. Не скачивал/не генерировал. |
| 7 SFXMint | [подлинный sfxmint](https://github.com/sfxmint/sfxmint-mcp), свободный каталог SFX CC0, по текущим условиям 3 скачивания/день с бесплатным аккаунтом/API key; без ключа поиск, не скачивание; генерация платная | Нужен сервис. MIT/CC0 не делает генерацию бесплатной; отдельные звуки только с проверенной лицензией, при необходимости. Без OAuth/ключей. |
| 8 Agent Beeps | [ehartye](https://github.com/ehartye/agent-beeps), MIT | Справочник beeps-craft/audition/ship. Синтез, раздельные звуковые слои, громкость и проверка; CLI/музыка не запускались. Не имитировать защищённые треки. |
| 9 SFX Brew | [2365836149-sketch/sfxbrew](https://github.com/2365836149-sketch/sfxbrew), npm 0.5.0 MIT | Локальный синтез для несложных UI/SFX без ключа; пригоден для коротких звуков а не замены озвучки. Справочник sfxbrew сохранён из закреплённой ревизии без CLI. |
| 10 sfx-skill | [owoevan-dev](https://github.com/owoevan-dev/sfx-skill), MIT skill, записи отдельного CC0 набора | Справочник sound-effects. Оригинальные слоёные SFX, громкость, экспорт, петли; записи/движок не скачаны и не запускались. |
| 11 Tone.js procedural music | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT коллекция, отдельного SKILL.md с таким именем в дереве нет | Не отдельный навык. Для оригинального аудио используем актуально доступные разрешённые инструменты; не воссоздаём чужую музыку. |

## Баланс, уровни, прогрессия
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 12 Game-Dev-Skills (Mai0203) | [Mai0203](https://github.com/Mai0203/Game-Dev-Skills), проверено дерево SHA 10354db…, LICENSE отсутствует | Не перераспространяю без разрешённой лицензии. Найдены game-modeling, develop-games, game-dev-code-guardrails; знания перекрывают дебафф QA, game-detail-bar, card-game и существующие проверки. |
| 13 level-lab | [KrushnaChaudhary/level-lab-skill](https://github.com/KrushnaChaudhary/level-lab-skill), npm @krackzzz/level-lab 1.1.0 MIT | Другой дизайн: single-file генератор 30 уровней, отдельный редактор. Наша Живая башня 250 этажей и маршруты уже работают; не внедрять. |
| 14 Game Development Plugin (fcsouza) | [fcsouza/agent-skills](https://github.com/fcsouza/agent-skills), MIT | Справочники game-economy-design, skill-progression-trees, quest-mission-design, game-localization, ui-ux-game, game-state-sync, game-save-load. Для предметов, талантов, локализации, конфликтов сохранений и UI; не менять баланс автоматически. Existing level-design уже в пакете. |
| 15 game-balance / balance-bot | [Xyloforge](https://github.com/Xyloforge/claude-game-skills), MIT; имя отдельного SKILL.md не найдено, balance-bot описан как шаблон в asset-pipeline/detail-bar | Дубликат 12/22/53: справочники сохранены. Реальный боевой resolver и seed, сравнение билдов, разные стратегии; результаты бота не равны навыку игрока. |

## Мультиплеер и сеть
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 16 Server-Side Game Dev Plugin | [pluginagentmarketplace](https://github.com/pluginagentmarketplace/custom-plugin-server-side-game-dev), собственная отзывная лицензия, условия/ответственность; подтверждены 17 SKILL.md | Не включён. Подходы к authoritative state и matchmaking полезны, но не нужен отдельный сетевой стек; существующий Supabase защищаем. |
| 17 edgegap/llm-agent-skills | [edgegap](https://github.com/edgegap/llm-agent-skills), Apache-2.0; deployment требует Edgegap сервис/учётные данные | Нужен внешний сервис, не подключён. Не переносить PvP и GitHub Pages на него. |
| 18 small-text-mmo-engine | [killerboyyy777/Machine-Learning-mmo](https://github.com/killerboyyy777/Machine-Learning-mmo), PyPI 0.50.0; исходный repo Apache-2.0, лицензия артефакта не указана в метаданных | Другой движок/сервер, не нужен. Асинхронный мультиплеер уже есть, отдельный прототип пользователя не запрошен. |

## Производительность
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 19 Web AAA Game Development | [khushahalgroup](https://github.com/khushahalgroup/web-aaa-game-development), LICENSE отсутствует | Не перераспространяю. 90 FPS/WebGPU 3D не гарантия и не цель нашего PWA; важнее измерять стабильность DOM/CSS/WebAudio на mobile. |
| 20 optimize-threejs-games | [MengTo/Skills](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/optimize-threejs-games), MIT | Справочник. Пулы, лимиты частиц, измерение frame time/GC; API Three.js только если есть такой слой, не внедрять движок. |
| 21 web-game-shipping-loop | [EternalNight996/web-game-shipping-loop](https://github.com/EternalNight996/web-game-shipping-loop), npm 0.1.1 MIT | Справочник сохранён из закреплённой ревизии: проверка релизного цикла и веса; single-file ограничения не переносить буквально. |
| 22 threejs-performance (из threejs-game-skills) | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT; в этой коллекции точное имя не подтверждено, есть debug-profiler; другой одноимённый скилл у Mergestorm (см. второй список) | Дубликат предыдущих performance/Web Vitals/QA. Не включаю случайный форк под неверным названием. |
| 23 game-detail-bar (mobile) | [Xyloforge](https://github.com/Xyloforge/claude-game-skills), MIT | Справочник. Один движок, реальная проверка телефонов, пулы, limits/GC, эффекты, долгие игровые сессии. |

## UI/HUD
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 24 game-detail-bar (UI) | [Xyloforge](https://github.com/Xyloforge/claude-game-skills), MIT | Дубликат 23, включён один файл с разделами UI и mobile. Проверка читаемости, иерархии, кликабельности, мобильных кнопок. |
| 25 threejs-game-ui-designer | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Дубликат: уже в предыдущем Unified 46. Без переноса Three.js. |
| 26 ui-design-kit | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник. UI композиция, адаптив, доступность; принципы, не Claude Artefact runtime. |
| 27 glass-dark-mode-ui | [MengTo](https://github.com/MengTo/Skills), MIT, точное имя не обнаружено; glass-dark-ui/dark-glass-clean-layout существуют | Ссылка; не менять готический стиль на стеклянный без запроса. Для редких прозрачных слоёв измерять blur/нагрузку iOS. |

## QA и плейтест
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 28 game-playtest | Общий SkillHub без ID; одноимённый [WhiteTowerAI](https://github.com/WhiteTowerAI/ohmygame-plugins) и OpenAI game studio | Не подтверждён конкретный исходник. Сценарии покрыты web-game-playtest, Playwright, test-playable-web-games. |
| 29 playwright-testing | [Mai0203](https://github.com/Mai0203/Game-Dev-Skills), файл есть, LICENSE нет | Не перераспространяю. Existing Playwright уже работает и сохранён. |
| 30 game-qa-external | [Mai0203](https://github.com/Mai0203/Game-Dev-Skills), файл есть, LICENSE нет | Не перераспространяю. Доказательная QA-методика покрыта debuffjp, game-detail-bar и фактическими браузерными тестами. |
| 31 game-prevent-contract | [Mai0203](https://github.com/Mai0203/Game-Dev-Skills), файл есть, LICENSE нет | Не перераспространяю. Приёмочные сценарии — вход, сохранение, бой, награда, viewport, аудио; без шаблонных ложных PASS. |
| 32 threejs-qa-release | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Дубликат, уже сохранён в Unified 46. |

## Управление и Game Feel
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 33 game-control-mechanisms | SkillHub без репозитория и ID | Точный источник не найден. Тач, drag-карт, keyboard focus уже покрыты вводом Phaser-reference, Playwright и PWA; не внедрять джойстик. |
| 34 AFK | [LilMGenius/AFK](https://github.com/LilMGenius/AFK), MIT | Отдельный инструмент глаза/руки для веб-игр, не запускался. Имеем реальный Playwright и браузерные тесты, не нужен дополнительный внешний оператор. |
| 35 Gameplay Agent Toolkit | [zhuowei/gameplayer](https://github.com/zhuowei/gameplayer), точный skill есть, LICENSE нет | Не перераспространяю. Имитация gamepad для непрозрачного canvas не нужна DOM-картам TowerBound. |
| 36 web-and-touch-input | [SummerEngine docs](https://docs.summerengine.com/mcp/skills) / [SummerEngine/summer](https://github.com/SummerEngine/summer), MIT; отдельный Summer MCP | Другой движок, MCP не запускался. Первый жест для звука, управление фокусом и touch важны — уже покрыты. |
| 37 phaser-physics | [ehartye/agent-phaser](https://github.com/ehartye/agent-phaser), MIT | Другой движок Phaser, пошаговые карты не требуют arcade physics или Matter. |
| 38 guizang-game-skill | [op7418](https://github.com/op7418/guizang-game-skill), AGPL-3.0 | Экшен в реальном времени/3D, не включил; переносимые hit-stop/слои эффекта уже в game-feel, action timing не ломать. |

## Шейдеры и VFX
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 39 webgl (threejs-gamedev-kit) | [lumen160/threejs-gamedev-kit](https://github.com/lumen160/threejs-gamedev-kit), Git не разрешился | Точный исходник недоступен. Не добавлять FBO/рендерер без профилирования. |
| 40 shader-smith | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник: шейдерные эффекты и ограничения, только там, где они работают в текущем браузере; избегать лишнего GPU. |
| 41 threejs-shaders | Указан общий Three.js Skills без repo; официальные/сторонние коллекции похожи | Точный исходник не найден. Для текущих CSS/Canvas VFX достаточно отдельных безопасных паттернов. |
| 42 threejs-animation | Общая карточка SkillHub без источника | Не найден точный исходник. ThreeJS-specific API не использовать без движка; frame timing покрывает animation-composer. |
| 43 shader-cursor-trail | [MengTo](https://github.com/MengTo/Skills/tree/main/agent-skills/web-design/add-shader-cursor-trail), MIT | Ссылка. Desktop-полировка возможна, но курсорный WebGL-трейл не нужен мобильной версии и добавляет нагрузку. |
| 44 procgen-toolkit | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Справочник для детерминированных генераторов и fairness. Не переписывать Живую башню/генерацию без просьбы. |
| 45 artifact-game-builder | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT, однофайловый Claude Artefact | Дубликат/другой runtime, текущая PWA многофайловая. Не включаю. |
| 46 Build Isometric ARPG | [MengTo](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/build-isometric-arpg), MIT | Другой жанр/движок, изометрический ARPG не нужна миграция. |
| 47 Design Action Combat | [MengTo](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/design-action-combat), MIT | Реальный-time бой не пошаговый. Переносимые импакт/предупреждение угроз уже в game-feel/game-detail-bar. |
| 48 Test Playable Web Games | [MengTo](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/test-playable-web-games), MIT | Справочник. Проверка реальных состояний и флоу, скриншоты до/после, кликабельность экранов и мобильных действий. |

## Сохранения и коллекции
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 49 game-save-load | [fcsouza](https://github.com/fcsouza/agent-skills/tree/main/skills/game-save-load), MIT, есть на main | Справочник. Квоты, сохранения, версия, конфликт устройств; не очищать/перетирать пользовательский прогресс и не отменять CAS. |
| 50 summoned-games | Общий SkillHub без исходного repo/ID | Точный источник не подтверждён. define_storage относится к особому runtime; наша Supabase схема уже задана. |
| 51 hnjm/Skills | [hnjm/Skills](https://github.com/hnjm/Skills), MIT, дерево повторяет MengTo | Дубликат; сохраняю оригинал MengTo, не весь архив. |
| 52 MengTo/Skills | [MengTo](https://github.com/MengTo/Skills), MIT | Выбраны create-game-vfx, optimize-threejs-games, test-playable-web-games, ship-web-games, optimize-web-animations. performance-profiling исключён: Apple Instruments/Xcode, не браузерный DOM. Не скачивать 228 MB несвязанных медиа/шаблонов; только текст. |
| 53 claude-game-skills (Xyloforge) | [Xyloforge](https://github.com/Xyloforge/claude-game-skills), MIT | Дубликат 15/23/24; сохранены оба основных SKILL.md. |
| 54 Game-Dev-Skills (Mai0203) | [Mai0203](https://github.com/Mai0203/Game-Dev-Skills), LICENSE отсутствует | Дубликат 12, не включён по лицензии. |
| 55 threejs-game-skills | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Дубликат предыдущего ZIP, 3 соответствующих навыка уже включены. |

# Список 2 (22 позиции)
| № / название | Источник и условия | Статус и польза |
|---|---|---|
| 1 Agent Sprite Forge (ASF) | [0x0funky](https://github.com/0x0funky/agent-sprite-forge), MIT | Дубликат 1 первого списка, справочные процедуры и экспорт уже включены. Генератор/платные API не запущены. |
| 2 Pixelbolt | [skulitom](https://github.com/skulitom/Pixelbolt), MIT | Дубликат 2 первого списка, справочник уже сохранён. JSON-рецепты VFX/иконок, локальный runtime не запущен. |
| 3 opengamekit (ogk) | [официальная организация](https://github.com/opengamekit/), CLI/skill MIT, модель требует BYOK, hosted credits | Нужен отдельный runtime и провайдер изображений/звука. Полезные QA-идеи проверки halo/crop уже зафиксированы, не подключал. |
| 4 Pixgen | [Ali-hagha/Pixgen](https://github.com/Ali-hagha/Pixgen), MIT, indexed pixel-art MCP | Не запущен. 9-slice, indexed sprites, экспорт; для TowerBound пока дублирует Pixelbolt и другой арт-стиль. |
| 5 LPC Character MCP | [kyuza1](https://github.com/kyuza1/lpc-character-mcp), код MIT, ассеты CC-BY-SA/OGA-BY/GPL и др. | Не подключён. Совмещение лицензированных частей требует атрибуции/проверки условий; пиксельные герои не наш стиль. |
| 6 Pixel Asset Master | [424431185](https://github.com/424431185/pixel-asset-master-skills), MIT; AI провайдер может стоить денег | Пайплайн spec_lock/проверка палитры и кадров полезен, но обязательные пиксельные шаблоны/генерация не наша цель. Не запускать Python/модели. |
| 7 pixijs-claude-plugin | [Jay-webmob/claude-plugins](https://github.com/Jay-webmob/claude-plugins/tree/main/plugins/pixijs), npm 0.1.0 MIT | Другой рендерер и plugin host. Не устанавливать PixiJS/Claude plugin вместо нативных DOM/CSS. |
| 8 PixiJS 2D Rendering Skill | [PixiJS официальные](https://github.com/pixijs/pixijs-skills), MIT; также есть pixijs-rendering в первичной gamedev коллекции | Справочная технология для возможного будущего sprite canvas; не подключена в TowerBound, не менять текущий рендерер. |
| 9 PixiJS Scene Sprite | [PixiJS официальные](https://github.com/pixijs/pixijs-skills), MIT; классы Sprite/AnimatedSprite/NineSliceSprite | Другой API. Nine-slice CSS/DOM можно реализовать уже существующими средствами; в игру не внедрял. |
| 10 LeaferJS Skill | [официальный LeaferJS](https://github.com/leaferjs/leafer-ui) — точный исходник указанного SKILL.md не подтверждён | Другой Canvas-движок. Не переносить маркетинговые «миллион объектов» как факт производительности TowerBound. |
| 11 2D Web Game Best Practices (debuffjp) | [debuffjp/2d-web-game-skills](https://github.com/debuffjp/2d-web-game-skills), MIT | Справочник 2d-web-game-best-practices. Frame budget, first gesture sound, touch input, GC, скрытые вкладки, DPR. Не обещать 86/90 без воспроизведения теста на нашей игре. |
| 12 Optimize Three.js Games | [MengTo](https://github.com/MengTo/Skills/tree/main/agent-skills/game-development/optimize-threejs-games), MIT | Дубликат первого списка 20. Сохранён один справочник. |
| 13 web-performance (MRCalderon3D) | [MRCalderon3D/everything-game-dev-code](https://github.com/MRCalderon3D/everything-game-dev-code), исходник skills/web/web-performance | MIT, справочник web-performance сохранён. Дополнительно сохранены 2d-animation-pipeline и vfx-pipeline того же автора (MIT) для кадров и эффекта удара. Frame budget, GC и измерение на mobile. |
| 14 Web Game Shipping Loop | [EternalNight996](https://github.com/EternalNight996/web-game-shipping-loop), npm MIT | Дубликат 21 первого списка, не заставлять существующий проект стать single-file. |
| 15 Three.js Performance (Mergestorm) | [marginsystems/threejs-game-rendering](https://github.com/marginsystems/threejs-game-rendering), MIT, точная лицензия проверена | Справочник threejs-performance сохранён; только для возможного WebGL слоя: GPU draw calls и проходы. Для нативного DOM ограниченная применимость; не ставить другой рендерер. |
| 16 2D Web Game Skills (debuffjp) | [debuffjp/2d-web-game-skills](https://github.com/debuffjp/2d-web-game-skills), MIT | Сохранены 2d-web-game-best-practices и 2d-web-game-review. Повтор 11; вторая часть именно evidence-led review игровых диффов. |
| 17 Agent Game Forge (AGF) | [0x0funky/agent-game-forge](https://github.com/0x0funky/agent-game-forge), Apache-2.0; отдельная IDE и генерация BYOK/локальные квоты | Не подключена. Vanilla Canvas подходит новому проекту, но нельзя заменять TowerBound новым scaffold. |
| 18 web-game-studio (WhiteTowerAI) | [WhiteTowerAI/ohmygame-plugins](https://github.com/WhiteTowerAI/ohmygame-plugins), npm @ohmygame/web-game-studio 0.1.2 Apache-2.0 | Отдельный OhMyGame runtime; исходное актуальное Git дерево не содержит SKILL.md, не устанавливаю пакет. Подход feature/bugfix/polish не переписывает игру; покрыт существующим workflow. |
| 19 build-game-plus | [карточка paradoxfuzzle](https://clawhub.ai/paradoxfuzzle/skills/build-game-plus), авторская лицензия/однозначный Git source не подтверждены | Дубликат QA. Single-file/SwiftShader не обязательны, существующий browser QA проверяет UI/состояние. |
| 20 Praxinoscope | [DozenTwelve/Praxinoscope](https://github.com/DozenTwelve/Praxinoscope), MIT; отдельная модель/квота Codex | Не подключён. Art consistency через фиксированный manifest ценна; используем одобренные образы. Никаких скрытых генераций. |
| 21 Pixling | [trinity-works/pixling](https://github.com/trinity-works/pixling), MIT; локальные конвейеры, дополнительные Blender/ffmpeg/Scenario | Не подключён. В первую очередь pixel-art, модели/зависимости потребуют отдельной проверки. Польза — preview атласов и нормализация кадров, не менять стилистику. |
| 22 Atelier | [basementuniverse/atelier](https://github.com/basementuniverse/atelier), MIT; локальный MCP с платными провайдерами и бюджетами, не путать с одноимённым Rust pixel editor | Нужен сервис/API. Не подключён; идеи canvas/pivot/baseline покрыты Sprite Forge и asset-pipeline. |
