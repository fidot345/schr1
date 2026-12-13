# Анализ: картинки, написанные кодом, вместо фото + разведка по GSAP

Сессия 44 (A), 09.12.2026. Ветка `feature/css-visuals-analysis`. Только анализ: код сайта не менялся.
Основание: `docs/SUBBRIEF-visuals-motion.md` и решения Максона в задаче сессии 44:
- GSAP остаётся, Motion не ставим;
- заменяем все картинки сайта;
- правило 13 потом смягчают.

Что здесь:
1. Все картинки сайта: где стоят, какого размера, что на них.
2. CSS-аналог для каждой картинки и где CSS не передаст смысл.
3. Как заменять технически.
4. План замены по группам страниц и порядок сессий D1–D6.
5. Риски.
6. Разведка по GSAP, Lenis и сборке шкафа (для сессий B и C).
7. Вопросы Максону.

Размеры на экране посчитаны по классам Tailwind в компонентах при контейнере 1280 px (компьютер) и ширине 390 px (телефон). Это расчёт, а не замер в браузере.

---

## 1. Все картинки сайта

### 1.1. Фото из Payload (коллекция Media, 13 файлов)

Исходники лежат в `seed/images/`, всего около 14 МБ. Через `seed/content.ts` они попадают в Media, файлы хранятся в Vercel Blob. Отдаются через `/api/media/file/…` и `/_next/image`, разрешено правилом `images.localPatterns` в `next.config.ts`. Источники записаны в трёх местах: `seed/images/SOURCES.txt`, `seed/images/MANIFEST.md` (там же alt-тексты для seed) и `docs/credits.md`.

На странице все фото выводит один компонент `src/components/ui/CmsImage.tsx` (обёртка над `next/image` с `fill`, `object-cover` и фокусной точкой). Исключение — галерея `src/components/services/ServiceGallery.tsx`: она вызывает `next/image` напрямую и показывает фото в собственных пропорциях.

Где фото привязаны к содержимому (`seed/data.ts`):

| Файл | Поле Payload | Чьё |
|---|---|---|
| hero-1.jpg | `HomePage.hero.image` | главная, первый экран |
| about-werkstatt.jpg | `HomePage.about.image` | блок «Über uns» (главная + /ueber-uns) |
| karriere.jpg | `HomePage.careers.image` | блок «Karriere» (главная + /karriere) |
| service-kueche.jpg | `Services.cover` | Küchen |
| service-schrank.jpg | `Services.cover` | Schränke & Möbel |
| service-tueren.jpg | `Services.cover` | Türen |
| service-ausbau.jpg | `Services.cover` | Innenausbau |
| projekt-wohnkueche.jpg | `Projects.cover` + `Services.gallery` (Küchen) | Wohnküche in Eiche |
| projekt-dachschraege.jpg | `Projects.cover` + `Services.gallery` (Schränke) | Einbauschrank unter der Dachschräge |
| projekt-garderobe.jpg | `Projects.cover` + `Services.gallery` (Schränke) | Garderobe mit Sitzbank |
| projekt-altbau-tueren.jpg | `Projects.cover` + `Services.gallery` (Türen) | Innentüren für einen Altbau |
| projekt-buecherwand.jpg | `Projects.cover` + `Services.gallery` (Innenausbau) | Bücherwand im Wohnzimmer |
| projekt-badmoebel.jpg | `Projects.cover` + `Services.gallery` (Schränke) | Badmöbel aus Massivholz |

Галереи у работ в seed пустые (`gallery: []`). Избранные работы главной: Wohnküche, Dachschräge, Altbau-Türen. У команды (`Team`) фото нет и не было: `TeamList.tsx` выводит только имя, роль и год. Поэтому вопрос «лица команды» в этой волне не возникает.

### 1.2. Где каждое фото стоит на странице

| # | Файл | Страница → компонент | Размер на экране (компьютер / телефон) | Что на фото |
|---|---|---|---|---|
| 1 | hero-1.jpg | `/`, `/en` → `home/Hero.tsx` (LCP, `priority`) | ≈ 700 × 560 / 390 × 270, на телефоне от края до края без скругления | мастер пилит ножовкой заготовку в тисках, в свете летят опилки |
| 2 | service-kueche.jpg | `/` → `home/Services.tsx` (карточка 4:3); `/leistungen` → `services/ServiceList.tsx` (4:3); `/leistungen/kuechen` → `services/ServiceIntro.tsx` (3:2, на телефоне 4:5, `priority`) | карточка главной ≈ 280 × 210; карточка /leistungen ≈ 600 × 450; верх страницы услуги ≈ 700 × 467 / 350 × 438 | кухня: светлые деревянные фасады, открытые полки с подсветкой, серые нижние шкафы без ручек, остров с табуретами, каменный пол |
| 3 | service-schrank.jpg | то же для `schraenke-und-moebel` | то же | деревянный буфет с ящиками и коваными узорами на дверцах |
| 4 | service-tueren.jpg | то же для `tueren` | то же | деревянная дверь с горизонтальными филёнками и металлической ручкой в низком солнце |
| 5 | service-ausbau.jpg | то же для `innenausbau` | то же | комната со стенами из деревянных панелей, белый потолок с балками, диван, дверь |
| 6 | projekt-wohnkueche.jpg | `/` → `home/Projects.tsx` (большая карточка); `/referenzen` → `projects/ProjectList.tsx` → `ProjectCard.tsx` (4:3); `/referenzen/[slug]` → `projects/ProjectIntro.tsx` (3:2 / 4:5); `/leistungen/kuechen` → `ServiceProjects.tsx` (4:3) и `ServiceGallery.tsx` (портрет 3:4); соседние работы → `ProjectNeighbors.tsx` (4:3) | большая карточка ≈ 700 × 520 / 390 × 320; сетка ≈ 400 × 300; соседи ≈ 600 × 450; верх ≈ 700 × 467; галерея ≈ 600 × 800 | открытая кухня-гостиная: светлые деревянные фасады, обеденный стол с мягкими стульями, паркет «ёлочкой», солнце |
| 7 | projekt-dachschraege.jpg | `/` → малая карточка `Projects.tsx`; списки, верх работы, соседи, галерея «Schränke & Möbel» | малая карточка ≈ 500 × 210; остальное как у №6, галерея 3:2 ≈ 600 × 400 | гардеробная под скатом крыши: белые встроенные полки и ящики, туалетный столик, мансардное окно |
| 8 | projekt-garderobe.jpg | списки, верх работы, соседи, галерея «Schränke & Möbel» | как у №6 (без главной) | прихожая с тёмными стенами, светлые деревянные обрамления, реечная скамья |
| 9 | projekt-altbau-tueren.jpg | `/` → малая карточка; списки, верх работы, соседи, галерея «Türen» | как у №7; галерея почти квадратная ≈ 600 × 548 | длинный коридор старого дома, распахнутые двустворчатые двери из дерева и стекла, узорная плитка на полу |
| 10 | projekt-buecherwand.jpg | списки, верх работы, соседи, галерея «Innenausbau» | как у №8 | белая книжная стена до потолка вокруг дверного проёма |
| 11 | projekt-badmoebel.jpg | списки, верх работы, соседи, галерея «Schränke & Möbel» | как у №8 | подвесная тумба из светлого дерева с накладной раковиной и полотенцедержателем у кирпичной стены |
| 12 | about-werkstatt.jpg | `/` → `home/AboutTeaser.tsx`; `/ueber-uns` → `about/AboutIntro.tsx` (3:2 / 4:5, `priority`) | главная ≈ 640 × 440 / 390 × 288; /ueber-uns ≈ 700 × 467 | верстак у окна в мастерской, электроинструмент, обрезки, инструмент на стене |
| 13 | karriere.jpg | `/` → `home/Jobs.tsx`; `/karriere` → `careers/CareersIntro.tsx` (3:2 / 4:5) | главная ≈ 500 × 520 / 390 × 320; /karriere ≈ 700 × 467 | крупно: руки столяра в фартуке строгают брусок рубанком, рядом стружка |

Сколько фото на страницах (по seed): главная — 10 (так считает e2e, `PHOTOS = 10` в `tests/e2e/home.spec.ts`), `/leistungen` — 4, страница услуги — 1 + галерея 1–3 + карточки работ этой услуги, `/referenzen` — 6, страница работы — 1 + 1–2 соседа, `/ueber-uns` — 1, `/karriere` — 1.

### 1.3. Файлы в `public/` и картинки, нарисованные кодом

| # | Файл | Где используется | Размер на экране | Что это | Статус |
|---|---|---|---|---|---|
| 14 | `public/images/3d/schrank-fertig.avif` (29 КБ, 1211 × 1617) | `/` → `wardrobe/WardrobeSection.tsx`: заглушка в панели, пока сцена не готова или WebGL потерян; `wardrobe/WardrobeStill.tsx`: запасной вариант при reduced motion, без WebGL 2, без JS (`<noscript>`). `next/image` с `unoptimized` | панель: ячейка сцены, около 60 % ширины × высота окна; запасной вариант ≈ 720 × 640 / 390 × 288 | снимок последнего кадра 3D-сцены: готовый дубовый шкаф у стены цвета Moos | фото-снимок → **заменить** |
| 15 | `public/images/logo-mark.svg` | `/favicon.ico` (собирается из него через sharp, `src/app/favicon.ico/route.ts`); OG-картинки (`src/lib/preview-image.tsx`); логотип и иконка в админке Payload (`LogoMark` через `next/image`, `components/admin/AdminGraphics.tsx`) | 16–48 px; 60 × 68 в OG; админка | ёлка из четырёх прямоугольников, Tannengrün | уже код (SVG) → **оставить** |
| 16 | `src/app/icon.svg` | иконка вкладки (соглашение Next) | 16–32 px | копия знака | уже код → **оставить** |
| 17 | `/favicon.ico` (обработчик маршрута) | иконка вкладки для старых браузеров | 16/32/48 | собирается из №15 при сборке | уже код → **оставить** |
| 18 | `/[locale]/og/site.png`, `/og/home.png`, `/og/jobs/[slug]/image.png` | превью в мессенджерах (`next/og`, `src/lib/preview-image.tsx`) | 1200 × 630 | логотип, заголовок страницы, зелёная полоса; фото в превью нет | уже код → **оставить**, по желанию добавить «деревянную» полосу |
| 19 | `public/textures/oak/{color,roughness,normal}.webp`, `public/textures/birch/color.webp` (≈ 370 КБ) | только 3D-сцена: `wardrobe/materials.ts` через `useTexture`, ленивый чанк | на досках шкафа | текстуры дуба и клёна, CC0, Poly Haven | материал WebGL, не картинка страницы → **оставить в волне D** (см. 2.4) |
| — | Шапка и подвал: `LogoGlyph` в `ui/Logo.tsx` | все страницы | 30 × 34, 24 × 27, 26 × 30 | знак во встроенном SVG | уже код |
| — | Иконки `ui/icons.tsx` | кнопки, меню, ошибки | 16–24 px | встроенный SVG | уже код, не картинки |
| — | Фоны в CSS | — | — | в `globals.css` нет ни одного `url()` и ни одного `background-image` | нечего менять |

За пределами сайта (не трогаем): HTML-макеты в `design/`, скриншоты в `docs/screenshots/`. Превью файлов Media в админке исчезнут вместе с фото (см. 3.4).

---

## 2. CSS-аналоги

### 2.1. Общий стиль: «Werkzeichnung» — чертёж из мастерской

Набор случайных градиентов будет выглядеть как заглушки. Предлагаю один стиль на всё. Каждая картинка — фронтальный вид (Ansicht), как на эскизе столяра для заказчика:
- плоские заливки без перспективы и теней (в брифе: «Теней нет», «никаких стеклянных карточек»);
- волокна дерева только на деревянных деталях;
- стена — Moos, пол — Linie с линией Feldrand (у Innenausbau — дерево), свет — Weiß только на стене; рамка с линией Linie, чтобы край читался на странице цвета Papier (сессия D1.1);
- тонкие линии Graphit и Schiefer, только там, где они нужны;
- на крупных вставках по желанию тонкая размерная линия (Maßlinie) со стрелками, без чисел: числа выглядели бы как выдуманные факты.

Почему это подходит:
- столяр сначала рисует, и такая картинка честно показывает, «что мы строим»;
- для вымышленной фирмы это честнее стоковых фото, которые выдают себя за «нашу мастерскую»;
- почти вся мебель — прямоугольники, а их CSS рисует точно.

Как устроен один мотив:
- Фон (стена, пол, свет) заполняет рамку целиком, при любых пропорциях рамки.
- Сам предмет (шкаф, кухня, дверь) стоит по центру с собственными пропорциями. Это аналог `object-contain` для предмета и `object-cover` для фона.
- Поэтому один мотив работает в 4:3, 3:2, 4:5 и в рамках с фиксированной высотой.
- Мелкие детали (размерные линии, ручки, книги) прячутся в маленьких карточках через container queries (`@container`, есть в Tailwind 4 без плагинов).

### 2.2. Цвета: в токенах нет цвета дерева

В блоке `@theme` 10 цветов: Papier, Weiß, Graphit, Schiefer, Linie, Feldrand, Tannengrün, Tannengrün dunkel, Moos, Fehler. Ни одного тёплого цвета нет. Бриф прямо пишет: «Тепло на сайт приносят фотографии дерева, а не краска на фоне». Когда фото уйдут, тепло пропадёт вместе с ними.

Варианты (решает Максон):
- **A (рекомендую).** Добавить в `@theme` 4 цвета дерева. Значения взяты из заглушки `.ph` макета (`design/01-startseite-desktop.html`), то есть они уже были в дизайне. В редизайне они шли как разрешённое исключение (`docs/REDESIGN.md`, PhotoPlaceholder):

  | Токен (предложение) | HEX | Откуда в макете | Для чего |
  |---|---|---|---|
  | `--color-holz-hell` | `#D2BB92` | `.ph-birch` | светлое дерево, клён, берёза |
  | `--color-holz` | `#B98D60` | `.ph` (основной) | дуб |
  | `--color-holz-dunkel` | `#7C5A40` | `.ph-walnut` | тёмное дерево, волокна, торцы |
  | `--color-werkstatt` | `#8E8378` | `.ph-shop` | серо-коричневый: мастерская, инструмент |

  Цвета только декоративные: текст на них не ставим, поэтому тест контраста они не затрагивают. Но тест `tests/unit/tokens.test.ts` («exactly the 10 colors») придётся поправить, а в брифе (раздел 3, «Цвета») — дописать строки.
- **B.** Только 10 нынешних токенов. Дерево тогда получится серо-зелёным: Schiefer, Linie и Moos через `color-mix`. Правило 4 не нарушается, но картинки выйдут холодными и непохожими на дерево. Не рекомендую.

Полупрозрачные слои волокон в макете были `rgba(70,45,20,.10)`. В коде их задаёт `color-mix(in oklab, var(--color-holz-dunkel) 10%, transparent)` или модификатор Tailwind `holz-dunkel/10`: обе записи берут цвет из токенов.

Рисунки текстур — набор утилит в `globals.css` (`@utility`), на основе слоёв `.ph` из макета:

| Утилита | Как сделана | Где нужна |
|---|---|---|
| `wood` / `wood-across` | цвет `--wood-tone` (по умолчанию `holz`) + 2 слоя `repeating-linear-gradient` (тонкие волокна 1 px через 9 px под 96°, светлые широкие через 31 px под 92°) + `linear-gradient` блика под 165°; `-across` поворачивает волокна на 90° для горизонтальных деталей | фасады, двери, полки, столешницы |
| `panelling` | `repeating-linear-gradient(90deg, …)`: доски с тёмной щелью | вагонка, рейки скамьи |
| `tiles` | два `repeating-linear-gradient` (0° и 90°) тонкими линиями Linie | каменный пол кухни |
| `checker` | `repeating-conic-gradient` в два тона (Papier / Linie) | плитка в старом доме |
| `herringbone` | известный приём из 4 слоёв `linear-gradient` под ±45° | паркет «ёлочкой» |
| `bricks` | 2 слоя `linear-gradient` со сдвигом рядов | кирпичная стена в ванной |
| `books` | `repeating-linear-gradient(90deg, …)` с корешками разной ширины в токенах (Tannengrün, Schiefer, Linie, holz-hell, Moos, Graphit) | книжная стена |
| `pegboard` | `radial-gradient` точками по сетке | стена с инструментом в мастерской |
| `sunlight` | `linear-gradient` под углом: Weiß 0 → 25 % → 0 | солнце, свет из окна |

Произвольных значений `[#…]` нет. Углы, шаги и проценты — это геометрия рисунка, а не цвет и не отступ. Правило 4 говорит про цвета, шрифты и отступы, поэтому так можно. Сами утилиты стоит описать в брифе (раздел 3), чтобы следующие сессии их не дублировали.

### 2.3. Таблица «картинка → CSS-аналог»

Смысл: ✅ CSS передаёт его; ◐ частично (предмет есть, людей или настоящего места нет); ✖ не передаёт.

| # | Картинка | CSS-аналог (мотив) | Из чего собран | Смысл | Что теряем и что предлагаю |
|---|---|---|---|---|---|
| 1 | hero-1.jpg — мастер пилит | **`werkbank`**: верстак с зажатой в тиски доской, ножовка в пропиле, луч света, облачко опилок | столешница и ножки — `wood`; тиски — блоки Graphit; полотно пилы — SVG-силуэт (Schiefer, ручка holz-dunkel); свет — `sunlight`; опилки — несколько `radial-gradient` точек holz-hell; стена Moos, пол Papier | ◐ | Человека и «рук за работой» нет. Предлагаю инструмент в работе без человека. Рисовать руки или фигуру не советую: это выглядит детски и спорит с тоном брифа. |
| 2 | service-kueche.jpg — кухня | **`kueche`**: ряд нижних шкафов без ручек, столешница, открытые полки с полосой подсветки, высокий шкаф справа, пол плиткой | фасады — сетка `wood` holz-hell с щелями Linie; столешница — Schiefer; полки — `wood-across`; подсветка — тонкая полоса Weiß с `linear-gradient` вниз; пол — `tiles` | ✅ | Остров и табуреты убрать (в фронтальном виде они не читаются). |
| 3 | service-schrank.jpg — буфет с ковкой | **`schrank`**: встроенный шкаф на две-три двери с цоколем и тонкими ручками, над ним размерная линия | двери — `wood` (волокна вертикально); ручки — Graphit; цоколь — holz-dunkel; Maßlinie — SVG | ✅ | Ковка теряется, но она и не из брифа: стиль фирмы — прямые линии. Мотив перекликается с 3D-шкафом. |
| 4 | service-tueren.jpg — дверь в солнце | **`tuer`**: дверь в коробке, полотно с 4 горизонтальными филёнками, ручка-нажим, косой луч солнца | коробка — holz-dunkel; полотно — `wood`; филёнки — вложенные блоки с рамкой 1 px holz-dunkel; ручка — Graphit; свет — `sunlight` | ✅ | — |
| 5 | service-ausbau.jpg — стены в дереве | **`ausbau`**: стена из вертикальной вагонки, белый потолок с балками, проём двери | стена — `panelling` holz-hell; потолок — Weiß; балки — `wood-across`; проём — Moos с рамкой | ✅ | Диван убрать (не столярная работа). |
| 6 | projekt-wohnkueche.jpg — кухня-гостиная | **`wohnkueche`**: мотив `kueche` + обеденный стол со стульями, паркет «ёлочкой», солнечный свет | как №2 + стол `wood-across` на ножках; стулья — простые силуэты; пол — `herringbone`; свет — `sunlight` | ✅ | Отличается от №2 столом и паркетом, чтобы на /leistungen/kuechen «услуга» и «работа» не совпали. |
| 7 | projekt-dachschraege.jpg — шкаф под скатом | **`dachschraege`**: скошенный потолок, встроенные белые полки и ящики точно под скат, мансардное окно | скат — `clip-path: polygon()`; корпус — Weiß с щелями Linie; ящики — сетка; окно — Moos/Weiß с переплётом Linie; `sunlight` из окна | ✅ | Очень удачный мотив для CSS: подгонка под скат и есть суть работы. |
| 8 | projekt-garderobe.jpg — прихожая со скамьёй | **`garderobe`**: тёмная стена, светлое обрамление, реечная скамья, ряд крючков, полка | стена — Graphit/Schiefer; обрамление — holz-hell; скамья — `panelling` (горизонтально); крючки — маленькие блоки Graphit | ✅ | — |
| 9 | projekt-altbau-tueren.jpg — двери в старом доме | **`altbau`**: двустворчатая дверь с остеклением и переплётами, высокий профилированный наличник, плитка пола | створки — `wood` с «окнами» Moos и переплётом holz-dunkel; наличник — двойная рамка; пол — `checker` | ✅ | — |
| 10 | projekt-buecherwand.jpg — книжная стена | **`buecherwand`**: белые полки до потолка вокруг дверного проёма, книги | каркас — Weiß с полками Linie; книги — `books` (в маленьких карточках просто полосы); проём — Moos | ✅ | Корешки в цветах токенов — самый «цветной» мотив. |
| 11 | projekt-badmoebel.jpg — тумба в ванной | **`bad`**: подвесная деревянная тумба с ящиком, накладная раковина, кран, полотенцедержатель, кирпичная стена | тумба — `wood` holz-hell; раковина — Weiß с рамкой Linie (скругление больше 4 px: это форма предмета, а не элемент интерфейса); кран и держатель — Graphit; стена — `bricks` | ✅ | Заодно исчезает несоответствие из `MANIFEST.md` (светлое дерево на фото и «Massivholz» в тексте). |
| 12 | about-werkstatt.jpg — верстак у окна | **`werkstatt`**: окно с переплётом и светом, верстак, перфорированная стена с силуэтами инструмента (молоток, угольник, стамески), стопка обрезков | окно — Weiß + `sunlight`; стена — `pegboard` на `werkstatt`; инструмент — SVG-силуэты Graphit/Schiefer; верстак — `wood` holz-dunkel; обрезки — несколько `wood` разной длины | ◐ | «Настоящую мастерскую» CSS не покажет. Но фирма вымышленная, и рисунок честнее стокового фото. |
| 13 | karriere.jpg — руки с рубанком | **`hobel`**: рубанок на доске, завитки стружки | рубанок — SVG-силуэт (колодка holz-dunkel, нож Schiefer, рукоять); стружка — кольца из `border` holz-hell с `border-radius: 50%` (форма, не интерфейс); доска — `wood` | ◐ | Рук нет. Предлагаю инструмент без человека, как в №1. |
| 14 | schrank-fertig.avif — готовый шкаф | **`schrank-fertig`**: шкаф 1,20 × 2,00 м на две двери с ручками у стены Moos, полоса пола, плоская полоса тени под цоколем | пропорции из `parts.ts`; двери — `wood` (вертикально); ручки — Graphit; стена Moos (как стена комнаты в сцене) | ✅ | Риск «скачка» при смене рисунка на 3D-сцену: см. раздел 5, R7. |
| 15–17 | logo-mark.svg, icon.svg, favicon.ico | без изменений | — | ✅ | Это уже картинки, написанные кодом. Favicon должен оставаться файлом: браузер берёт его по адресу. |
| 18 | OG-картинки | без изменений; по желанию добавить полосу «дерева» над зелёной полосой | `next/og` (Satori) понимает `linear-gradient`; поддержку `repeating-linear-gradient` проверить в D6 | ✅ | Цвета превью скопированы в `PREVIEW_COLORS`, их держит тест `preview-image.test.tsx`; новые токены дописать и туда. |
| 19 | текстуры дуба и клёна | оставить | — | — | См. 2.4. |

### 2.4. Где CSS не передаст смысл: предложения

| Что | Почему CSS не справится | Предложение (решает Максон) |
|---|---|---|
| Люди за работой (№1, №13) | лица и руки в CSS выглядят по-детски, а бриф просит «руки за работой» | Инструмент в работе без человека: пила в пропиле, рубанок со стружкой. Действие видно по опилкам и стружке. |
| Настоящая мастерская (№12) | рисунок не докажет, что мастерская существует | Её и нет: фирма вымышленная. Рисунок мастерской честнее стока. Пометка «Konzeptprojekt» уже есть в подвале. |
| Команда | на сайте фото команды нет (Team без фото по брифу) | Ничего не делать. По желанию — инициалы в круге Moos у имени, но бриф хочет «имена и роли, а не стоковые лица», так что лучше без них. |
| Текстуры 3D-сцены | WebGL нужны пиксельные текстуры, CSS туда не попадает | В волне D оставить: это материал сцены, а не картинка страницы, и он в ленивом чанке. Можно сделать «кодом» в сессии B или позже: процедурная текстура дуба через `DataTexture`, как уже сделаны стена и пол (`wardrobe/Room.tsx`). Тогда уйдут 370 КБ и строки в credits. Риск — качество дерева. |
| Галереи услуг («Bilder», `ServiceGallery`) | 1–3 разных фото одной услуги. Нарисованные кодом картинки в галерее превратятся в повтор мотивов карточек и будут выглядеть заполнителем | **Рекомендую убрать раздел «Bilder»** вместе с полем `gallery`. Работы этой услуги и так показаны ниже карточками (`ServiceProjects`). Вариант Б: 1–2 мотива-детали (шип «ласточкин хвост», кромка, срез с волокнами). |

---

## 3. Как заменять технически

### 3.1. Общий компонент

`src/components/ui/CodeVisual.tsx` — серверный компонент без `"use client"`, без JS и без `next/image`.

```tsx
type CodeVisualProps = {
  motif: VisualMotif;            // ключ мотива: "kueche", "schrank", …
  /** Подпись для диктора. Нет — картинка декоративная (aria-hidden). */
  label?: string;
  /** Пропорции и размер рамки, как у CmsImage: "aspect-4/3", "h-80 md:h-130". */
  frameClassName: string;
};
```

- Рамка та же, что у `CmsImage`: `relative overflow-hidden rounded bg-moos @container` плюс `frameClassName`. Поэтому замена в каждом месте — одна строка, вёрстка не меняется.
- С подписью: `<div role="img" aria-label={label}>`. Всё внутри `role="img"` для диктора — оформление.
- Без подписи: `aria-hidden="true"`.
- Встроенные SVG (силуэты, размерные линии): `aria-hidden="true" focusable="false"`. Biome-правило `noSvgWithoutTitle` пропускает `aria-hidden`, как у `LogoGlyph` сейчас.
- Ключи мотивов — в отдельном файле без JSX, `src/lib/visuals.ts`: `export const VISUAL_MOTIFS = ["werkbank", "kueche", …] as const`. Его импортируют и компоненты, и коллекции Payload (поле select). Конфиг Payload при этом не тянет React-компоненты.
- Мотивы — `src/components/visuals/<motif>.tsx`, мелкие детали (`Panel`, `Front`, `Handle`, `Dimension`) — в `src/components/visuals/parts.tsx`. Координаты в процентах внутри «сцены», предмет центрируется с `aspect-ratio`.
- Утилиты рисунков (`wood`, `tiles`, …) — в `globals.css`, через `@utility`, только с `var(--color-…)`.
- В `SVG <pattern>` нет нужды: волокна рисуют CSS-фоны на `div`, а SVG нужен только для силуэтов с плоской заливкой. Поэтому id узоров на странице не столкнутся.
- Анимации внутри картинок нет, так что `prefers-reduced-motion` их не касается.
- Режим «принудительные цвета» Windows уберёт фоны, и рисунок станет пустой рамкой. Для декоративной картинки это допустимо, у смысловой остаётся `aria-label`.
- Показать все мотивы во всех пропорциях на `/dev/ui` (`DevUiShowcase.tsx`).

### 3.2. Alt-тексты: откуда подпись

Сейчас alt лежит в Payload (`Media.alt`, переводится) и описывает фото. У рисунка кодом описание привязано к мотиву, а не к документу: «Küche» всегда рисуется одинаково. Поэтому:
- Подписи — в `messages/de.json` и `messages/en.json`, ключ `Visuals.<motif>`. Пример: «Zeichnung einer Küche mit hellen Holzfronten, offenen Regalen und Fliesenboden». Это совпадает с суб-брифом (aria-label только через messages) и с правилом 3: подпись — текст интерфейса, потому что она описывает код.
- Свободное поле подписи в Payload не предлагаю. Владелец может поменять мотив, но не рисунок, а подпись свободным текстом может начать врать.
- Писать честно: «Zeichnung …», а не выдавать рисунок за фото. Слова «Platzhalter», «Foto:», «Placeholder» нельзя: их ловит `PLACEHOLDER` в e2e.
- **В карточках** (`Services`, `ServiceList`, `ProjectCard`, большая и малые карточки главной) картинка декоративная (`aria-hidden`). Вся карточка — одна ссылка с заголовком h3, и подпись внутри ссылки удлинит её имя для диктора («Zeichnung … Küchen Ihre Küche …»). Сейчас с `<img alt>` именно так и есть: замена это исправит.
- **Со смыслом** (`role="img"` + подпись) — там, где картинка стоит отдельно: Hero, верх услуги и работы, `/ueber-uns`, `/karriere`, блоки главной «Über uns» и «Karriere», запасная картинка шкафа (сейчас `HomePage.sceneImageAlt`).

### 3.3. Правило 5 (next/image)

Текст правила меняет D1 после согласия Максона. Предложение новой редакции:

> 5. Картинки на сайте рисуются кодом через `CodeVisual` (мотивы в `src/components/visuals/`), с цветами только из токенов. Смысловая — `role="img"` и `aria-label` из messages, декоративная (в карточке рядом с заголовком) — `aria-hidden="true"`. Растровые файлы — только знак логотипа, favicon, OG-картинки и текстуры 3D-сцены; если фото вернутся — только через `next/image` с alt.

Ещё поправить в брифе: раздел 3 («Фото» → «Картинки, нарисованные кодом»; «Цвета» — токены дерева; «Настроение» — «с большими фото дерева»), раздел 4 («Загрузка», «Запасной вариант», «Файлы» — `schrank-fertig.avif`), раздел 5 (Media, поля `cover`/`gallery`/`image`).

### 3.4. Payload

Рекомендую **поле-выбор мотива** вместо загрузки файла. Мотив остаётся содержимым из админки, как требует правило 3, а рисунок — кодом.

| Где | Сейчас | Станет |
|---|---|---|
| `Services` | `cover` (upload, обязательное), `gallery` (upload, много) | `visual` (select из `VISUAL_MOTIFS`, обязательное, не переводится); `gallery` — убрать (см. 2.4) |
| `Projects` | `cover`, `gallery` | `visual` (обязательное); `gallery` — убрать |
| `HomePage.hero` | `image` (upload, обязательное) | `visual` (обязательное) |
| `HomePage.about` | `image` | `visual` |
| `HomePage.careers` | `image` | `visual` |
| `Media` | коллекция фото | после замены не нужна. Вариант 1: убрать из конфига (миграция удаляет таблицы, хук `protect-used-media` и его тест уходят). Вариант 2: оставить пустой на случай настоящих фото. Решает Максон, я за вариант 1. |

Порядок, чтобы сайт работал после каждой сессии:
1. **Добавить** `visual` рядом со старыми полями, `cover` и `image` сделать необязательными. Миграция `payload migrate:create`, затем `npm run generate:types`. В этой же миграции шаг с данными: проставить мотивы существующим документам по slug. На production миграции применяет `vercel-build` (`payload migrate && next build`), seed туда не запускают — без этого шага прод останется без мотивов.
2. `src/lib/content.ts`: рядом с `photo` появляется `visual: { motif } | null`. Страницы переходят на `CodeVisual` по группам (раздел 4).
3. **Уборка** (последняя сессия): убрать `cover`, `gallery`, `image`, коллекцию `Media` (если так решено), хук `protect-used-media`, `images.localPatterns` в `next.config.ts`, функции `toPhoto` и `CmsImage`. Вторая миграция удаляет столбцы и таблицы.

Миграции проверять во временной базе (`CREATE DATABASE`, `DATABASE_URI=… npx payload migrate`, up/down, проверка поверх данных старого seed). Общую dev-базу push’ем из сессии не трогать: её синхронизирует Максон.

Что останется лишним после уборки:
- файлы в Vercel Blob — удаляет Максон в панели Vercel;
- пакет `@payloadcms/storage-vercel-blob`;
- переменная `BLOB_READ_WRITE_TOKEN` (она же в `.env.example`, в брифе и в тесте `project-rules.test.ts`).

Удалять пакет и переменную — решение Максона (правило 10). До решения пусть остаются: без коллекции Media они безвредны.

### 3.5. Seed

- `seed/data.ts`: тип `PhotoFile` и поля `cover`, `gallery`, `heroImage`, `aboutImage`, `careersImage` → ключи мотивов (`visual: "kueche"`).
- `seed/content.ts`: убрать загрузку фото. `seed/manifest.ts` и `seed/media-storage.ts` (с защитой `SEED_ALLOW_LOCAL_MEDIA`) — удалить в сессии уборки.
- `seed/images/` (13 JPG, около 14 МБ, + `MANIFEST.md` + `SOURCES.txt`) — удалить в сессии уборки, не раньше. До неё старые поля ещё есть, и seed должен работать.
- Seed на production не запускать (суб-бриф, README).

### 3.6. SOURCES.txt, docs/credits.md, README

- `seed/images/SOURCES.txt` и `MANIFEST.md` — удалить вместе с фото.
- `docs/credits.md`: убрать раздел «Фото» (13 строк Unsplash и Pexels). В «Свои файлы» заменить строку `schrank-fertig.avif` на «картинки, нарисованные кодом: `src/components/visuals/`, сделаны в проекте, MIT». Текстуры, шрифты и логотип не трогать. Вводный абзац про лицензии Unsplash и Pexels — убрать.
- `README.md`: строки про фото в Blob, seed с фото, «Where the texts and photos live», Lighthouse «pages with a photo on the first screen 90–94» — переписать в сессии уборки.

### 3.7. OG-картинки и favicon

Фото в них нет, поэтому менять ничего не нужно. По желанию (D6): полоса «дерева» в превью. Satori понимает `linear-gradient`, поддержку `repeating-linear-gradient` проверить. Новые цвета дописать в `PREVIEW_COLORS` и в его тест.

---

## 4. План замены по группам страниц и порядок сессий

По суб-брифу: A → B (шкаф) → C (прокрутка) → D. Сессии D начинаются после C.

| Сессия | Что делает | Файлы (основные) | Страницы меняются? |
|---|---|---|---|
| **D1. Основа** | Токены дерева (по решению 2.2), утилиты рисунков в `globals.css`, `CodeVisual`, `src/lib/visuals.ts`, детали и первые 7 мотивов (`werkbank`, `kueche`, `schrank`, `tuer`, `ausbau`, `werkstatt`, `hobel`), подписи `Visuals.*` в de/en, витрина на `/dev/ui`, unit-тесты (роль и подпись, aria-hidden, пропорции рамки). Новая редакция правила 5 в AGENTS.md и бриф раздел 3 | `globals.css`, `src/components/ui/CodeVisual.tsx`, `src/components/visuals/*`, `src/lib/visuals.ts`, `messages/*.json`, `DevUiShowcase.tsx`, `tests/unit/tokens.test.ts`, новый тест | нет |
| **D2. Payload и данные** | Поле `visual` в Services, Projects, HomePage (hero, about, careers), `cover`/`image` необязательные, миграция с данными по slug, `generate:types`, seed пишет мотивы, `content.ts` отдаёт `visual`. Остальные 6 мотивов работ (`wohnkueche`, `dachschraege`, `garderobe`, `altbau`, `buecherwand`, `bad`) | `src/collections/*`, `src/globals/HomePage.ts`, `src/migrations/*`, `payload-types.ts`, `seed/data.ts`, `seed/content.ts`, `src/lib/content.ts`, `src/components/visuals/*` | нет (фото ещё на месте) |
| **D3. Главная + Leistungen** | `Hero` (смысловая), `Services`, `ServiceList` (декоративные), `ServiceIntro` (смысловая), раздел «Bilder» убрать (`ServiceGallery`) или перевести на мотивы (по решению 2.4). Переписать e2e `home.spec.ts` («every photo is loaded through next/image», `PHOTOS = 10`, «no photo stand-ins» с `div[role="img"]` = 0) и `services.spec.ts`, unit `home-sections`, `service-sections` | `home/Hero.tsx`, `home/Services.tsx`, `services/*` | `/`, `/en`, `/leistungen`, `/leistungen/*` |
| **D4. Referenzen, Über uns, Karriere** | `ProjectCard` (одна правка закрывает `/referenzen`, соседей и `ServiceProjects`), большая и малые карточки `home/Projects.tsx`, `ProjectIntro`, `AboutTeaser` и `AboutIntro`, `Jobs` и `CareersIntro`. e2e `projects.spec.ts`, `about-careers.spec.ts` (сейчас ждут `main img` = 1 и alt «Werkbank…», «Nahaufnahme…»), unit `project-sections`, `about-careers-sections` | `projects/*`, `home/Projects.tsx`, `home/AboutTeaser.tsx`, `home/Jobs.tsx`, `about/AboutIntro.tsx`, `careers/CareersIntro.tsx` | `/referenzen*`, `/ueber-uns`, `/karriere`, блоки главной |
| **D5. Шкаф: запасная картинка** | Мотив `schrank-fertig` вместо `schrank-fertig.avif` в `WardrobeStill` и в панели `WardrobeSection`. Размеры шкафа брать из `parts.ts` нельзя: он тянет `three`, а секция должна оставаться лёгкой. Вынести числа в модуль без three, как `steps.ts`. e2e `wardrobe.spec.ts`: 5 мест с `/schrank-fertig\.avif/`, «without JavaScript» (`still.locator("img")`), `home.spec.ts` (фильтр `schrank-fertig`). Удалить `public/images/3d/` | `wardrobe/WardrobeStill.tsx`, `wardrobe/WardrobeSection.tsx`, `tests/e2e/wardrobe.spec.ts` | `/` (секция шкафа) |
| **D6. Уборка** | Убрать `cover`/`gallery`/`image`, Media (по решению), `protect-used-media`, `CmsImage`, `toPhoto`, `images.localPatterns`, `seed/images`, `manifest.ts`, `media-storage.ts` и их тесты (`seed.test.ts`, `seed-media-storage.test.ts`, `protect-used-media.test.ts`, `collections.test.ts`, `globals.test.ts`, `content-*.test.ts`, `security.spec.ts` «a photo from Payload answers with them»). Вторая миграция. `credits.md`, README, бриф (разделы 3–5). По желанию — полоса в OG | см. слева | нет (видимое не меняется) |

Почему D5 отдельно и после B: сессия B переделывает `WardrobeSection.tsx` и связанные файлы. Если D5 пойдёт раньше или вместе с B, правки столкнутся. Сессии B стоит не трогать `WardrobeStill.tsx` и картинку.

В каждой сессии D после правок: typecheck, lint, test, build, e2e на своём :3100 (с временной базой, если менялась схема), ручной просмотр на превью Vercel, Lighthouse главной на телефоне.

---

## 5. Риски

| # | Риск | Что делать |
|---|---|---|
| R1 | **Сайт выглядит недоделанным**: рисунки читаются как заглушки, как в макете до этапа 2 | Один стиль «Werkzeichnung» на всё, никаких подписей поверх картинки (заглушка `.ph-cap` в макете выдавала «временность»), мотивы с деталями. Максон смотрит D1 на `/dev/ui` до перевода страниц. |
| R2 | **Пропадает тепло**: бриф держит тепло на фото дерева, в токенах дерева нет | Токены дерева (2.2, вариант A). |
| R3 | **Тесты, которые прямо запрещают замену**: `home.spec.ts` ждёт 10 `<img>` через `/_next/image` и `div[role="img"]` = 0 («no photo stand-ins»); `about-careers.spec.ts` ждёт `main img` = 1 и alt из Payload; `wardrobe.spec.ts` ищет `schrank-fertig.avif`; `tokens.test.ts` — ровно 10 цветов | Переписывать в той же сессии D, где меняется место. Проверку `div[role="img"]` = 0 заменить на «у каждого `role="img"` есть `aria-label` из messages, без слов-заглушек». |
| R4 | **Миграция на production**: новые поля и удаление старых. Прод получает только миграции, seed туда нельзя | Шаг с данными в миграции D2. Проверка во временной базе поверх данных старого seed. Удаление полей — отдельной миграцией в D6, после того как прод живёт на `visual`. |
| R5 | **Превью Vercel и база**: по заметкам у превью своя база без подписей и имени | Перед проверкой D2–D4 на превью убедиться, что миграции прошли и мотивы стоят, иначе карточки будут пустыми (`bg-moos`). Как сейчас у `CmsImage` с `photo = null`. |
| R6 | **Вес HTML**: встроенная разметка мотива повторяется в каждой карточке | Держать мотив в пределах около 2–3 КБ разметки, мелкие детали прятать через container queries, без SVG-путей с сотнями точек. На `/referenzen` 6 карточек — терпимо. Замерить в D3. **Итог (сессии 58–59):** объёмные мотивы весят 26–88 КБ, встроенными они раздули HTML главной до 1843 КБ; с сессии 59 каждый мотив — отдельный кэшируемый SVG-файл (`src/lib/visual-files.ts`, BRIEF раздел 3). |
| R7 | **Скачок шкафа**: сейчас AVIF — точный последний кадр сцены, и смена картинки на холст почти незаметна. Рисунок кодом в панели совпадёт с кадром сцены неточно | Вариант 1: в панели до готовности сцены показывать рисунок, сдвинутый так, чтобы шкаф совпал по размеру и месту (`wardrobe-frame.test.ts` держит кадр). Вариант 2: показывать рисунок только в запасном варианте (`WardrobeStill`), а панель до готовности оставить пустой Papier. Сейчас при потере WebGL так и есть. Решить в D5 вместе с итогом сессии B. |
| R8 | **Взаимодействие с анимациями прокрутки (C)**: C появится раньше D и может цеплять анимации к `<img>` или обёрткам фото | Просьба к сессии C: цепляться к секциям и карточкам (`data-*` на обёртках), а не к картинкам. Тогда замена в D их не сломает. |
| R9 | **Доступность**: `role="img"` внутри ссылки удлиняет её имя; принудительные цвета Windows | В карточках `aria-hidden` (3.2). axe на всех страницах (`page-checks.ts`) после каждой D-сессии. |
| R10 | **Правило 3 против подписей в messages**: alt был содержимым из Payload | Подпись описывает рисунок, то есть код → messages. Мотив — содержимое → Payload. Записать в брифе, чтобы не спорить в каждой сессии. |
| R11 | **Seed во время перехода**: D2–D5 старые поля ещё живы, seed должен грузить и фото, и мотивы | Удалять `seed/images` только в D6. |
| R12 | **Perf и LCP**: сейчас LCP главной и страниц услуг — фото | Ожидаю лучше: LCP станет текст или рисунок без загрузки. В README записано «90–94 со фото, 96–99 без». Это ожидание, не замер; проверить Lighthouse в D3. |

---

## 6. Разведка по GSAP, Lenis и сборке шкафа (для сессий B и C)

### 6.1. Пакеты и где они подключены

| Пакет | Версия в `package.json` | Где импортируется |
|---|---|---|
| `gsap` | 3.15.1 | только `src/components/wardrobe/useWardrobeTimeline.ts` (+ тип в `storyboard.ts`) |
| `gsap/ScrollTrigger` | из gsap | там же |
| `@gsap/react` | 2.1.2 | там же (`useGSAP`) |
| `lenis` | 1.3.27 | `src/lib/smooth-scroll.ts` (экземпляр и часы), `src/components/layout/SmoothScroll.tsx` (тип, `lenis/dist/lenis.css`, контекст `useLenis`) |
| `three` / `@react-three/fiber` / `@react-three/drei` | 0.187.0 / 9.8.2 / 10.7.9 | только `src/components/wardrobe/*` (ленивый чанк) |

Главное для сессии C:
- **GSAP сейчас не входит в первую загрузку ни одной страницы.** Он приходит только с ленивым чанком сцены (`next/dynamic(() => import("./WardrobeScene"), { ssr: false })`).
- Это держит тест `tests/unit/wardrobe-lazy.test.ts`: он проходит граф импортов секции и запрещает three, fiber, drei и gsap вне ленивого импорта.
- В заметках проекта: бюджет первой загрузки около 150 КБ, а GSAP «только в ленивом чанке».
- Анимации прокрутки на всех страницах значит, что gsap + ScrollTrigger войдут в первую загрузку. Это несколько десятков КБ gzip; точную цифру замерить в C по выводу `next build`.
- Варианты для C:
  - грузить GSAP лениво после гидратации, через `import()` в клиентском провайдере;
  - принять рост бюджета и поправить `wardrobe-lazy.test.ts` так, чтобы он запрещал только three, fiber и drei.

  Решает Максон в C.

### 6.2. Как Lenis связан с ScrollTrigger

- Один Lenis на сайт: `watchSmoothScroll` в `smooth-scroll.ts`, его создаёт провайдер `SmoothScroll` в layout.
- При reduced motion Lenis не создаётся, переключение настройки применяется на лету.
- `new Lenis({ autoRaf: false })`, якоря остаются браузеру (`anchor-links.ts`).
- Своими часами Lenis крутится на `requestAnimationFrame` (`startClock`). `driveLenisWith(lenis, loop)` временно отдаёт часы другому циклу и сбрасывает `lenis.time`, чтобы не было рывка.
- Связка с ScrollTrigger есть **только пока смонтирована сцена**: `useEffect` в `useWardrobeTimeline` делает `lenis.on("scroll", ScrollTrigger.update)` и `driveLenisWith(lenis, gsapTicker)`. При уходе часы возвращаются к rAF.
- Глобально на уровне модуля: `gsap.registerPlugin(useGSAP, ScrollTrigger)`, `ScrollTrigger.config({ ignoreMobileResize: true })`, `gsap.ticker.lagSmoothing(0)`.
- Для C: ScrollTrigger на других страницах и в других секциях главной нужна та же связка, но одна на сайт. Её логично перенести в провайдер `SmoothScroll` (или общий хук). Сцена при этом не должна регистрировать вторую подписку. Важно не сломать передачу часов и `scrollTo(0, { immediate: true })` при смене страницы.

### 6.3. Как собрана сборка шкафа

```
WardrobeSection.tsx (client)
 ├─ reduced motion (useSyncExternalStore) → WardrobeStill (картинка + 6 подписей, без pin)
 ├─ нет WebGL 2 / ошибка / потеря контекста ×3 → WardrobeStill
 ├─ <noscript> → WardrobeStill
 ├─ IntersectionObserver rootMargin "100% 0px" → near
 ├─ пока !ready: <Image schrank-fertig.avif unoptimized>
 └─ near: SceneBoundary → WardrobeScene (dynamic, ssr:false)
       ├─ Canvas frameloop="demand", quality.ts (dpr, antialias, тени; до 3 пересборок легче)
       ├─ свет: один directional + Lightformer’ы (без пресетов), ContactShadows в (0,−0.001,0)
       ├─ Board.tsx (RoundedBox + materials.ts: текстуры дуба/клёна, grain.ts: UV по волокну)
       ├─ Room.tsx (стена и пол — процедурные DataTexture, проявляются на шаге 6)
       └─ useWardrobeTimeline(pins, onStep) → motion
             ├─ gsap.matchMedia: desktop (≥48rem) pin = вся панель, end "+=300%";
             │                   phone pin = сцена+подпись, end "+=250%"
             ├─ ScrollTrigger: start "top top", pin: true, scrub: 0.6
             ├─ buildTimeline(timeline, motion)  ← storyboard.ts
             ├─ onUpdate → invalidate() + шаг (stepAt) → aria-current у <li>
             └─ keepView: сцена пришла, когда окно уже ниже начала pin → сдвиг на длину pin
```

Как устроено движение (`storyboard.ts`, `parts.ts`, `steps.ts`):
- Одна временная шкала длиной ровно 1, её время — прогресс прокрутки внутри pin.
- Шаги идут строго подряд (`STEP_RANGES`: 0–0.15, 0.15–0.40, 0.40–0.55, 0.55–0.75, 0.75–0.90, 0.90–1.00) и не перекрываются.
- `inTurn(...)`: детали шага стартуют по очереди. Каждая занимает `share` от отрезка шага, старты равномерно распределены, последняя заканчивается ровно на границе шага. `share`: 0.35 подъём стопки, 0.5 корпус, 0.45 начинка, 0.75 полёт дверей, 0.7 их закрытие, 0.7 ручки.
- Кривая одна на всё: `power2.inOut`.
- Объект `motion`: на каждую из 16 деталей `{ lift, fly, swing }`, плюс `camera`, `warmth`, `room`.
- Деталь: подъём из стопки (`LIFT_GAP` 0.03 на слой), затем полёт по `CatmullRomCurve3` (centripetal): старт → +0.4 м вверх (`RISE`) → точки `via` → `approach` → место.
- Поворот из «лёжа» в «стоя» — `smoothstep` на участке `TURN` [0.15, 0.85] полёта.
- Двери прилетают открытыми и закрываются на петле (`swing`).
- Камера (`cameraAt`), тёплый свет и комната — линейные величины 0→1 на шагах 5 и 6.

Что видно сейчас для сессии B (наблюдения, не правки):
- Шкала сглаживается дважды: `scrub: 0.6` и плавная прокрутка Lenis. Одно может «догонять» другое — это первое, что стоит проверить.
- Шаги не перекрываются, поэтому на границах движение «стоп — старт». Небольшое перекрытие шагов (детали следующего шага взлетают, пока садятся предыдущие) даст непрерывность. Бриф этого не запрещает: «детали одного шага стартуют со сдвигом».
- `getPointAt` идёт по кривой с постоянной скоростью, весь разгон и торможение — это `power2.inOut` поверх. Мягкую «посадку» из брифа сейчас даёт только участок `approach`. Отдельная короткая фаза «сесть» (последние сантиметры с `power3.out`) сделает её заметнее.
- Ограничения брифа: без отскоков, без вращений «для красоты», сцена подчиняется только прокрутке. Значит, никаких `snap` и автопроигрывания.

### 6.4. Тесты, завязанные на шкаф и прокрутку

e2e, `tests/e2e/wardrobe.spec.ts` (таймаут 60 с):
- «the scene at …» (компьютер и телефон):
  - builds the wardrobe step by step and takes it apart again;
  - gives the scene most of the window;
  - hides the canvas from screen readers and has no axe violations;
  - leads from the finished wardrobe to the request form.
- «loading»:
  - brings the 3D code only when the section comes near;
  - takes the wood textures from our own domain and nothing from others.
- «opened below the section»: keeps the projects in view while the scene arrives.
- «the skip link»:
  - takes the keyboard past the animation;
  - goes on past the hidden button of the last step.
- «the still picture instead of the scene»:
  - with reduced motion: picture and all captions, nothing pinned;
  - without WebGL: the same picture;
  - with reduced motion: says so on the console, but not as a warning.
- «a lost WebGL context on …»:
  - halfway through: built anew, lighter, at the same step;
  - a context that does not come back: the picture, then a new scene;
  - lost again and again: the picture after three new builds.
- «the still picture when the scene does not load»: a texture does not load; the 3D code does not load.
- «a renderer that gets no context».
- «how much the scene asks of a phone»: weak phone 1.5 dpr without smoothing; strong phone 1.75.
- «the wardrobe on …»: fills most of a scene that takes most of the screen.
- «captions on a low screen»: 1280 × 720 and 1440 × 900.
- «without JavaScript»: shows the picture, all captions and the button; skips the picture with the keyboard.

Другие e2e:
- `anchors.spec.ts`:
  - «the trial day's button … lands on the form right after the wheel, while the page still glides» — **нестабильный** (суб-бриф). Зависит от Lenis: колесо, затем клик, пока страница ещё скользит;
  - «Animation überspringen lands on the projects, under the header»;
  - «the home page's trial day button lands on the form of /karriere».
- `home.spec.ts`: «no console errors or warnings», axe, фото (фильтр `schrank-fertig`).
- `page-width.spec.ts`: нет горизонтальной прокрутки на всех ширинах.
- `security.spec.ts`: только свой домен, CSP.

unit:
- `wardrobe-frame.test.ts` — шкаф в кадре на конечной камере;
- `wardrobe-parts.test.ts`;
- `wardrobe-grain.test.ts`;
- `wardrobe-quality.test.ts`;
- `wardrobe-lazy.test.ts` — GSAP и three только в ленивом чанке;
- `smooth-scroll.test.ts` — часы Lenis и reduced motion;
- `anchor-links.test.ts`;
- `home-sections.test.tsx` («WardrobeStill»).

Если B поменяет тайминг шагов, первыми упадут «builds the wardrobe step by step…» (ждёт `aria-current` у шагов на определённой прокрутке) и `wardrobe-frame.test.ts` (если тронуть камеру).

---

## 7. Вопросы Максону (до D1)

1. **Токены дерева**: добавить 4 цвета из макета (`holz-hell`, `holz`, `holz-dunkel`, `werkstatt`) или рисовать только 10 нынешними? Рекомендую добавить.
2. **Стиль**: «Werkzeichnung» (фронтальный вид, плоские заливки, волокна, без людей) подходит? Смотреть на `/dev/ui` после D1.
3. **Галереи услуг** («Bilder»): убрать раздел и поле `gallery` или оставить 1–2 мотива-детали? Рекомендую убрать.
4. **Payload**: поле-выбор `visual` вместо загрузки фото — да? Коллекцию `Media` потом удалить или оставить пустой?
5. **Текстуры 3D-сцены**: оставить файлы (рекомендую на эту волну) или в сессии B сделать дерево процедурным?
6. **Запасная картинка шкафа**: рисунок кодом и в панели до готовности сцены, или только в запасном варианте (R7)?
7. **Пакет `@payloadcms/storage-vercel-blob` и `BLOB_READ_WRITE_TOKEN`** после уборки: удалить или оставить?
8. **OG-картинки**: оставить как есть или добавить полосу «дерева»?
