# History notes

## Сессия 63 (B.3)

- Headless Chromium 159 через `channel: "chromium"` рисует WebGL на настоящей видеокарте даже без флагов; SwiftShader — только с `--use-angle=swiftshader --enable-unsafe-swiftshader`. Обычный e2e (headless shell) рисует через SwiftShader.
- Headless без vsync: rAF ≈ 72 Гц в простое и до ≈ 144 Гц при непрерывной отрисовке, поэтому «fps» в headless не равен частоте телефона.
- GPU-время сцены мерилось `EXT_disjoint_timer_query_webgl2`: запрос открывается на первом draw-вызове кадра и закрывается в микрозадаче после цикла fiber; запрос «от тика до тика» включает простой видеокарты и бесполезен.
- Сомнение: SwiftShader как модель слабого телефона груб (≈ 1 fps на ступени 0) — годится только для относительной цены ступеней.
