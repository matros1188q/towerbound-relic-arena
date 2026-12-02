# Заглушки карт

Все карты из `cards-expansion.js` (462 штуки, `expansion: true`) пока используют SVG-заглушки отсюда: `<класс>-<тип>.svg`.

Как заменить заглушку настоящим артом:
1. Положить PNG в `assets/cards/<id карты>.png` (id вида `bleed_x_atk1`, список в `cards-expansion.js`).
2. Выполнить `node tools/generate-card-expansion.cjs` — карты с найденным PNG автоматически переключатся на него.
3. Поднять версии в `index.html` / `service-worker.js` и выложить.
