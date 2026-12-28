# Каталог TowerBound: все предложенные веб-навыки

Актуальность проверки: 28.12.2026. Архив содержит локальные справочные файлы, не активированные плагины. Штатный глобальный каталог Codex уже проверен: доступ только для чтения (EROFS). Никаких внешних MCP, npm-установок, скриптов, генераций, API-ключей или изменений игры не выполнялось. Бесплатная лицензия исходников не означает бесплатность облачных услуг/моделей, а инструкция не предоставляет инструменты или разрешения.

Текущий TowerBound — HTML/CSS/JavaScript, GitHub Pages, Service Worker/PWA, Supabase; новый движок, новый фреймворк, Vercel и перенос сохранений не нужны. Ссылки ниже ведут к оригинальным источникам, если их удалось установить; общие каталоги недостаточны как доказательство авторства/лицензии.

## 1. JavaScript/архитектура
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| frontend-developer | Название не уникально; исходная ссылка на каталог без пути. Лицензия именно указанной версии не подтверждена. | Не найден точный источник. Основные React-хуки не применимы; нужен реальный JS, не миграция. |
| frontend-agent-skills | [makshc2/vue-3-AI-skills](https://github.com/makshc2/vue-3-AI-skills), официальные метаданные npm 3.2.0, MIT | Сохранён javascript-core; Vue/React/TS не ставить. Асинхронность и обработка ошибок важны для боя/сохранений. |
| ai-development-skills | [VelimirMueller](https://github.com/VelimirMueller/ai-development-skills), MIT | Проверен; React/Vue/Vite/Rust-Bevy не наш стек. Практика аудита покрыта выборочными Addy skills. |
| frontend-specialist | [совпадающая карточка MTNT](https://clawhub.ai/mtsatryan/skills/ah-frontend-specialist), точное авторство исходной ссылки не доказано | Для других фреймворков/дубликат. CSS, адаптацию и браузерные тесты покрывают более точные материалы. |
| agents-playbooks | [alexandrebenkendorf](https://github.com/alexandrebenkendorf/agents-playbooks), MIT | Проверен; React/TypeScript рецепты в основном не подходят. Clean Architecture перекрыта review/security; массово не добавлялся. |
| code-assistant | Общий URL raw.githubusercontent.com без репозитория и файла | Не найден точный источник. React/Next/pnpm-правила не применимы; маленькие диффы и review уже есть. |

## 2. UI/UX и визуал
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| frontend-design (Anthropic) | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design), собственная лицензия skill Apache-2.0 (проверен LICENSE.txt) | Сохранён. Выстроить дизайн-иерархию карт, кнопок, лора, гильдии; сохранить готическую идентичность и мобильный интерфейс. Не использовать чужие изображения без права. |
| design-taste-frontend | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill), MIT | Сохранена только пассивная документация. Upstream frontmatter включает Stop hook, выполняющий Node; не активировать. Визуальная композиция, адаптив, визуальная проверка. Полный набор ассетов/скриптов не в ZIP. |
| taste-copywriting | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill), MIT | В текущей версии общие writing.md/copy-voice.md, отдельный навык с этим именем не подтверждён. Сохранены пассивные материалы для коротких понятных подписей, окон и CTA; не перезаписывать Лиру. |
| Open Design | [nexu-io/open-design](https://github.com/nexu-io/open-design), локальный open-source workspace; BYOK, лицензии отдельных шаблонов/брендов различаются | Нужен отдельный runtime и/или модель, не SKILL.md одного назначения. Не активирован. Может использоваться для отдельного прототипа, не переносить чужую айдентику. |
| baoyu-design | [JimLiu/baoyu-design](https://github.com/JimLiu/baoyu-design), указанная jacobbubu ссылка разрешается; смешанные MIT/Apache/third-party (см. NOTICE) | Не включён из-за сложного набора источников и отдельного workflow локального редактора. Самодостаточные HTML-макеты пригодны, но уже есть штатные инструменты визуальных референсов. |
| threejs-game-ui-designer | [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Сохранён. Прямо полезно: размеры HUD, safe area, доступность, состояния кнопок, текст, адаптив для инвентаря/боевой арены. Только HTML/CSS принципы; Three.js API не внедрять. |

## 3. QA, отладка, качество
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| playwright-skill | [lackeyjb/playwright-skill](https://github.com/lackeyjb/playwright-skill), MIT | Сохранён. Реальные touch/click, скриншоты, Chromium/WebKit, ошибки консоли, регрессии. Использовать имеющиеся браузерные зависимости, не устанавливать автоматически и не считать эмуляцию физическим iPhone. |
| web-quality-audit | [PracticalSwan/agent-skills](https://github.com/PracticalSwan/agent-skills/tree/main/web-quality-audit), MIT | Скачан, дубликат Addy Osmani web-quality-audit. В ZIP одна выбранная версия Addy, чтобы не конфликтовали правила. |
| addyosmani/web-quality-skills | [оригинал](https://github.com/addyosmani/web-quality-skills), MIT | Сохранены accessibility, best-practices, core-web-vitals, performance, web-quality-audit. Диагностика тяжёлых экранов, лагов, стабильности, контраста и клавиатуры. Лабораторный INP не приравнивать к полевой статистике. |
| production-code-audit | [вариант sickn33](https://github.com/sickn33/agentic-awesome-skills), много одноимённых копий; конкретный исходник каталога не доказан | Дубликат проверенных code-review-and-quality/security-and-hardening. Не запускать «переписать всё», аудировать ограниченную область и фиксировать доказанные проблемы. |
| refactor | [каталог 360](https://skillhub.360.com/), название не уникально; лицензия конкретного файла не подтверждена | Не найден точный исходник; безопасный малый рефакторинг покрывают Addy review и host-навыки. |
| Chrome DevTools для агентов | [официальный](https://developer.chrome.com/docs/devtools/agents), [MCP repo](https://github.com/ChromeDevTools/chrome-devtools-mcp) (BSD-подобная лицензия Chromium, проверен LICENSE) | MCP не подключён. Нужен новый runtime/разрешения и контроль профиля/телеметрии. Сохранён Addy browser-testing-with-devtools как руководство; реальный Playwright уже работает. |

## 4. Игровая логика и Canvas
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| game-builder-mcp | [wuisabel-gif/game-builder](https://github.com/wuisabel-gif/game-builder), PyPI 0.4.1, MIT | Нужен запуск нового Python MCP, без ключа, но не требуется: текущее покрытие реальных браузерных сражений лучше шаблона. Не запускать/не регистрировать. |
| claude-creative-stack | [barmoshe](https://github.com/barmoshe/claude-creative-stack), MIT | Для Claude Artifacts/однофайловых мини-игр, не текущего PWA, отдельные MCP/API. Игровые паттерны уже есть в карточном/roguelike/game-feel наборе. |
| building-games | [byron-public/grok-build-skills](https://github.com/byron-public/grok-build-skills/blob/main/skills/building-games/SKILL.md) — найдено соответствие текста, первоначальный автор/лицензия не доказаны | TanStack Start/React, жанровые справочники. Дубликат существующих card-game/game-loop; не менять движок. |
| threejs-gameplay-systems | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Сохранён. Модули, детерминированные таймеры, удар/impact, game feel и уровни; Three.js scaffold не нужен. |
| threejs-qa-release | [majidmanzarpour](https://github.com/majidmanzarpour/threejs-game-skills), MIT | Сохранён. Реальный playtest, desktop/mobile, проверка визуальных изменений, релизный риск. Canvas-метрики полезны только для Canvas-слоёв, не всей игры. |
| controls | [соответствующий Grok-набор](https://github.com/byron-public/grok-build-skills), точная исходная версия не подтверждена | WASD, полёт, транспорт — другой жанр, текущий тач и drag cards покрыты PWA/Playwright/UX. |

## 5. PWA и мобильный Web
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| pwa-development | [croakingtoad](https://github.com/croakingtoad/pwa-development), MIT | Сохранён; приоритет. SW, кэширование, manifest, офлайн, установленные iOS/Android, обновления. Сохранять текущие пользовательские данные и не удалять кэши вслепую. |
| offline-first-pwa | [mattiasgeniar](https://github.com/mattiasgeniar/offline-first-pwa); проверено дерево: LICENSE отсутствует | Не перераспространяю без подтверждённых прав; полезный официальный источник правил iOS/safe area, SW precache/upgrades. Уже применяем PWA-навык и свою проверку релиза. |
| mobile-pwa | [aimcp.info](https://aimcp.info/), без конкретного репозитория | Не найден точный источник; дубликат pwa-development/QA. |
| Claude-magic (web-platform) | [указанный repo](https://github.com/karansandhu700-chairman/Claude-magic) не разрешился при прямой проверке Git | Недоступен/не подтверждён. React/IndexedDB рекомендации не заменяют текущую Supabase CAS/синхронизацию. |

## 6. CI/CD и деплой
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| github-actions-ai-cicd | [JSONbored/awesome-claude](https://github.com/JSONbored/awesome-claude/tree/main/content/skills/github-actions-ai-cicd), MIT | Скачан, дубликат ci-cd-and-automation (не включён в архив). Применима проверка статуса Actions и Pages, но не авто-деплой на Vercel/внешние сервисы. Совпадает с ci-cd-and-automation, использовать без пересмотра существующих 2 обязательных проверок. |
| github-actions-templates | [skillhub.cstcloud.cn](https://skillhub.cstcloud.cn/), нет точного источника | Не найден точный исходник. Registry/docker не нужны статической игре; CI рекомендации покрыты. |
| fluentci-ci-cd | [fluentci-io/skills](https://github.com/fluentci-io/skills/tree/main/skills/fluentci-ci-cd), MIT | Проверен; отдельная pipeline-as-code система, не нужна GitHub Actions + Pages. |
| projectops | [Cassiiopeia/projectops](https://github.com/Cassiiopeia/projectops), npm 4.218.1 MIT | Автоизменения GitHub workflow, релизов/PR, может сам мерджить. Не запускать. Нынешний процесс версии/публикации сохраняем. |
| vercel-deployment | Общий skillhub.cstcloud.cn без источника | Не найден конкретный исходник; другой сервис, игра уже опубликована на GitHub Pages. |

## 7. Тексты и продвижение
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| claude-blog | [AgriciDaniel](https://github.com/AgriciDaniel/claude-blog), MIT + сторонние NOTICE; генерация Gemini может быть платной | Справочное для блога/патчноутов, не механика игры; полную установку не запускал. |
| openclaudia-skills | [OpenClaudia](https://github.com/OpenClaudia/openclaudia-skills), MIT; отдельные внешние API опциональны | Проверен, не подключён. Может помочь описаниями игры и страницей релиза; не запускать автоматическую публикацию/рассылку. |
| marketingskills | [coreyhaines31](https://github.com/coreyhaines31/marketingskills), MIT | Сохранён copywriting для Poki/страницы игры, без аналитики и платной рекламы. |
| landing-page-writer (LaunchDarkly) | [launchdarkly.com](https://launchdarkly.com/), точный официальный публичный SKILL.md с лицензией не подтверждён | Не найден точный исходник. Покрывается copywriting и frontend-design. |

## 8. Коллекции
| Предложение | Источник и условия | Статус / польза TowerBound |
|---|---|---|
| Full Stack Skills | [partme-ai/full-stack-skills](https://github.com/partme-ai/full-stack-skills) и [организация](https://github.com/full-stack-skills), 51 repo, 788 записей в авторском снимке; лицензия зависит от пакета (см. PROVENANCE) | Каталог. Весь набор не нужен, дублирует выбранные знания; по мере конкретной задачи проверять индивидуальный skill. |
| antigravity-awesome-skills | [sickn33](https://github.com/sickn33/antigravity-awesome-skills), npm 13.13.0 MIT, отдельные источники/лицензии могут различаться | Каталог тысяч навыков; не устанавливать вслепую. Дубликаты уже выбранных источников. |
| JackyST0/awesome-agent-skills | [репозиторий](https://github.com/JackyST0/awesome-agent-skills), CC0 | Каталог ссылок, сам по себе не даёт инструментов; выбирать оригинальные источники. |
| oh-my-agent | [first-fluke](https://github.com/first-fluke/oh-my-agent), фактическая лицензия MIT + NO CLAUDE (MITNC-1.0), не стандартный MIT | Не подключён. Массовое управление агентами/симлинками и ограничительные условия, дублирует доступные collaboration-инструменты. |
| addyosmani/agent-skills | [оригинал](https://github.com/addyosmani/agent-skills), MIT | Сохранены 5: code-review-and-quality, security-and-hardening, browser-testing-with-devtools, ci-cd-and-automation, frontend-ui-engineering. Не меняют полномочия; применимы для проверки Supabase/save, DOM, релиза, безопасности. |


## Дополнительный полезный выбор
| Навык | Источник и условия | Статус / польза |
|---|---|---|
| ui-visual-composition | [hueyexe/frontend-agent-skills](https://github.com/hueyexe/frontend-agent-skills), MIT (это другой репозиторий с таким же названием, не npm Vue-набор) | Сохранён. Композиция, читаемая иерархия, расстояния, типографика, состояние интерфейса. |
| ux-writing-content-design | [hueyexe/frontend-agent-skills](https://github.com/hueyexe/frontend-agent-skills), MIT | Сохранён. Микротексты интерфейса: понятные ошибки загрузки сохранения, пустые состояния, кнопки, помощь. |
