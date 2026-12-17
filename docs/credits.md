# Источники фотографий, текстур и шрифтов

Одна строка — один файл. Авторы, ссылки и лицензии взяты из файлов лицензий шрифтов и страниц источников. Чего в этих файлах нет, помечено «уточнить».

## Фотографии

С сессии 73 (B1, решение 7 в `docs/upgrade-brief.md`) в репозитории лежат 22 фотографии из `docs/photos.md`: 20 одобренных Фёдором и 2 запасных. Все — бесплатные фото Unsplash под Unsplash License (https://unsplash.com/license): можно использовать бесплатно, в том числе в коммерческих проектах, без разрешения; указывать автора не обязательно. Мы указываем всё равно. Шесть фото сделала Pickawood — настоящая мебельная мастерская из Аугсбурга: демо не выдаёт её мебель за свою без следа.

Лицензию каждого фото Claude проверил на его странице 17.12.2026 (`docs/photos.md`). В сессии 73 страницы Unsplash с командной строки не открылись (защита от ботов), поэтому повторной проверки не было. Все 22 файла скачаны с `images.unsplash.com/photo-…` — так Unsplash отдаёт бесплатные фото; фото Unsplash+ лежат на другом адресе.

Оригиналы — в `photo-originals/` (git их не видит). Мастера — в `src/assets/photos/`: их делает `scripts/make-photos.ts` (обрезка по заметкам `docs/photos.md`, одна лёгкая общая обработка тона, длинная сторона не больше 2560 px). Какое фото где стоит — `src/lib/photos.ts`. С unsplash.com сайт ничего не грузит: все файлы отдаются со своего домена.

Пока фото показывает только страница `/dev/stil` (в production её нет). Раздел «Bildnachweis» в Impressum появится, когда фото встанут на страницы сайта (B2 и B3).

| № | Файл в `src/assets/photos/` | Что на нём и где стоит | Фотограф | Страница фото | Лицензия |
|---|---|---|---|---|---|
| 1 | 01-hero-hobel.jpg | ручной рубанок и стружка; первый экран главной | Bailey Alexander (@baileyal3xander) | https://unsplash.com/photos/NbdUuX9p2Kw | Unsplash License |
| 2 | 02-werkbank-fenster.jpg | верстак у окна; блок «О нас» на главной, первый экран «Über uns» | HENG YIN (@maple_yin) | https://unsplash.com/photos/KKY0GrQPqVo | Unsplash License |
| 3 | 03-anreissen.jpg | руки размечают доску; блок вакансий на главной, страница вакансии | Craft Kitties (@craftkitties) | https://unsplash.com/photos/GfYA6q5ESLI | Unsplash License |
| 4 | 04-kueche-eiche-marmor.jpg | кухня: дуб, рейки, мрамор; услуга Küchen | Tile Merchant Ireland (@tilemerchant) | https://unsplash.com/photos/OppZg8nWH2M | Unsplash License |
| 5 | 05-kommode-eiche.jpg | дубовый комод с рифлёными дверцами; услуга Schränke & Möbel | Imani Bahati (@imani_bht) | https://unsplash.com/photos/UrQeWGobTnI | Unsplash License |
| 6 | 06-lamellentuer.jpg | дверь из реек; услуга Türen | Jonathan Borba (@jonathanborba) | https://unsplash.com/photos/fUSb6H6oeis | Unsplash License |
| 7 | 07-regalwand-tuer.jpg | стена полок вокруг двери; услуга Innenausbau | Pickawood (@pickawood) | https://unsplash.com/photos/GN9JhLPw3ow | Unsplash License |
| 8 | 08-wohnkueche.jpg | кухня-гостиная в дубе; проект Wohnküche in Eiche | Brad Chapman (@brad_chapman) | https://unsplash.com/photos/8fd0resdtBk | Unsplash License |
| 9 | 09-dachschraege.jpg | шкаф под скатом крыши; проект Einbauschrank unter der Dachschräge | Pickawood (@pickawood) | https://unsplash.com/photos/5n2LgleNsaw | Unsplash License |
| 10 | 10-garderobe.jpg | гардероб в прихожей; проект Garderobe mit Sitzbank (второй кадр без полки с сумками — 10-garderobe-oben.jpg) | Pickawood (@pickawood) | https://unsplash.com/photos/O3ZeDMslEJw | Unsplash License |
| 11 | 11-altbautuer-parkett.jpg | двустворчатая дверь и паркет ёлочкой; проект Innentüren für einen Altbau | Vienna Reyes (@viennachanges) | https://unsplash.com/photos/ZdBTkh7jHmg | Unsplash License |
| 12 | 12-buecherwand.jpg | книжная стена вокруг проёма; проект Bücherwand im Wohnzimmer | Lotus Design N Print (@lotusdnp) | https://unsplash.com/photos/1ziCzV6X6dU | Unsplash License |
| 13 | 13-badmoebel.jpg | тумба под раковину, дуб; проект Badmöbel aus Massivholz | Pickawood (@pickawood) | https://unsplash.com/photos/DQJCaypBrcE | Unsplash License |
| 14 | 14-detail-alte-tuer.jpg | деталь: старая дверь в луче света | Jorge Flores (@jorgeflores) | https://unsplash.com/photos/ojI3rhTqMLk | Unsplash License |
| 15 | 15-detail-eiche.jpg | деталь: угол дубового шкафа | Pickawood (@pickawood) | https://unsplash.com/photos/6i90V1LjqyQ | Unsplash License |
| 16 | 16-detail-oelen.jpg | деталь: дуб натирают маслом | Paulina Herpel (@paulinaherpel) | https://unsplash.com/photos/y54M7lMwfX0 | Unsplash License |
| 17 | 17-karriere-hobeln.jpg | столяр строгает доску; первый экран Karriere | Bailey Alexander (@baileyal3xander) | https://unsplash.com/photos/DfffcjQ106U | Unsplash License |
| 18 | 18-werkzeugwand.jpg | стена инструментов; тёмная полоса «So arbeiten wir», полоса на Karriere | Minh Đức (@meanduck) | https://unsplash.com/photos/WWLuyDP3t1U | Unsplash License |
| 19 | 19-werkstatt-maschine.jpg | форматно-раскроечный станок; мастерская на «Über uns» | Pickawood (@pickawood) | https://unsplash.com/photos/iEW3iKU9geI | Unsplash License |
| 20 | 20-werkstattfenster.jpg | окна мастерской; Kontakt | Ries Bosch (@ries_bosch) | https://unsplash.com/photos/rLHZqWi4gas | Unsplash License |
| 21 | 21-reserve-esszimmer.jpg | запасное: столовая в старом доме | Pickawood (@pickawood) | https://unsplash.com/photos/h2WbMAg56EM | Unsplash License |
| 22 | 22-reserve-kueche.jpg | запасное: белая кухня с дубовым столом | Pickawood (@pickawood) | https://unsplash.com/photos/oPcTFzIckGE | Unsplash License |

Что изменено в кадрах: №17 обрезан сверху (лицо не попадает в кадр), №18 — слева (красный угольник в углу), №19 — справа (вывеска с названием станка); у №10 есть второй кадр без полки с сумками. Остальные — целый кадр. Все прошли одну лёгкую обработку тона.

До сессии D6 на сайте стояли другие стоковые фото Unsplash и Pexels; они и `seed/images/` убраны (`docs/css-visuals-analysis.md`). Рисунки кодом (правило 5 в `AGENTS.md`) остаются на страницах сайта до B2–B4.

## Текстуры 3D-сцены

С сессии 64 (B.4) текстуры свои: их рисует скрипт `scripts/generate-wood.ts` (фиксированный seed, кодирование в WebP через sharp из зависимостей проекта). Чужих источников и лицензий нет. Текстуры Poly Haven (дуб «Oak Veneer 01» и клён «White Maple Veneer», CC0, автор Jenelle van Heerden), которые стояли с сессии 34, удалены.

| Файл | Что на нём | Автор | Лицензия |
|---|---|---|---|
| textures/oak/{color,normal,roughness}-2k.webp | дуб плоского распила: цвет, нормали (OpenGL), шероховатость; 2048 px, плитка 0,75 × 2,25 м (поперёк × вдоль волокон), для компьютера | сделаны в проекте | как у кода проекта (MIT) |
| textures/oak/{color,normal,roughness}-1k.webp | то же, 1024 px, для телефона и планшета | сделаны в проекте | MIT |
| textures/birch/color-{2k,1k}.webp | светлая фанера задней стенки, только цвет; плитка 1,25 × 2,5 м | сделаны в проекте | MIT |

## Шрифты

Все шрифты — SIL Open Font License 1.1. Владельцы прав записаны так, как они названы в файлах лицензий.

| Где | Шрифт | Владелец прав (по файлу лицензии) | Источник | Лицензия |
|---|---|---|---|---|
| сайт, заголовки: `next/font/google` в `src/app/(frontend)/[locale]/layout.tsx`, начертания 600 и 700 | Zilla Slab | The Mozilla Foundation | Google Fonts: https://fonts.google.com/specimen/Zilla+Slab. `next/font` скачивает файлы при сборке и отдаёт их с нашего домена, браузер посетителя к Google не ходит | SIL OFL 1.1 |
| сайт, основной текст: `next/font/google` там же, начертания 400 и 700 | Atkinson Hyperlegible Next | The Atkinson Hyperlegible Next Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next) | Google Fonts: https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next, так же через `next/font` | SIL OFL 1.1 |
| картинки превью: `src/assets/fonts/ZillaSlab-SemiBold.ttf`, `ZillaSlab-Bold.ttf` (`next/og` не читает woff2, которые отдаёт `next/font`) | Zilla Slab | The Mozilla Foundation | https://github.com/google/fonts/tree/main/ofl/zillaslab | SIL OFL 1.1, текст в `src/assets/fonts/OFL.txt` |
| страница стиля `/dev/stil`, пара 1, гротеск: `next/font/google` в `src/components/stil/fonts.ts`, вариативный, в ходу 300, 400 и 500. Только в `next dev`: в продакшен-сборку не попадает | Albert Sans | The Albert Sans Project Authors (https://github.com/usted/Albert-Sans) | Google Fonts: https://fonts.google.com/specimen/Albert+Sans, так же через `next/font` | SIL OFL 1.1 (файл `ofl/albertsans/OFL.txt` в https://github.com/google/fonts, прочитан 17.12.2026) |
| страница стиля, пара 1, курсив: там же, начертание 400 italic | Instrument Serif | The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif) | Google Fonts: https://fonts.google.com/specimen/Instrument+Serif, так же через `next/font` | SIL OFL 1.1 (`ofl/instrumentserif/OFL.txt`, прочитан 17.12.2026) |
| страница стиля, пара 2, гротеск: там же, вариативный, в ходу 300, 400 и 500 | Hanken Grotesk | The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk) | Google Fonts: https://fonts.google.com/specimen/Hanken+Grotesk, так же через `next/font` | SIL OFL 1.1 (`ofl/hankengrotesk/OFL.txt`, прочитан 17.12.2026) |
| страница стиля, пара 2, курсив: там же, вариативный italic с осью оптического размера, в ходу 300 | Newsreader | The Newsreader Project Authors (http://github.com/productiontype/Newsreader) | Google Fonts: https://fonts.google.com/specimen/Newsreader, так же через `next/font` | SIL OFL 1.1 (`ofl/newsreader/OFL.txt`, прочитан 17.12.2026) |
| макет: `design/assets/fonts/*.woff2` (только для HTML-макета, на сайт не попадают) | Zilla Slab, Atkinson Hyperlegible Next | The Mozilla Foundation; The Atkinson Hyperlegible Next Project Authors | уточнить: откуда скачаны woff2 макета, в файлах не записано (имена файлов как у Fontsource) | SIL OFL 1.1, тексты в `design/assets/fonts/OFL-zilla-slab.txt` и `OFL-atkinson-hyperlegible-next.txt` |

## Свои файлы

| Файл | Что это | Автор | Лицензия |
|---|---|---|---|
| src/components/visuals/, src/components/wardrobe/WardrobePicture.tsx | картинки, нарисованные кодом (CodeVisual), в том числе запасная картинка готового шкафа (раздел 4 брифа) | сделаны в проекте | как у кода проекта (MIT, `package.json`) |
| public/images/logo-mark.svg, src/app/icon.svg, src/app/favicon.ico | знак «Tannrieder»: три бруска разной длины друг над другом и ствол — ель из досок | сделан в проекте | как у кода проекта (MIT) |
| src/components/ui/icons.tsx | иконки макета: телефон, меню, крестик, стрелка, ошибка (inline SVG) | уточнить: нарисованы для макета `design/` или взяты из набора иконок, в файлах не записано | уточнить |

## Уточнить

- Zilla Slab: в `OFL.txt` назван только владелец прав (The Mozilla Foundation). Кто рисовал шрифт, в файлах проекта не записано.
- Atkinson Hyperlegible Next: в файле лицензии назван только коллектив «The Atkinson Hyperlegible Next Project Authors», без имён и заказчика.
- Откуда скачаны woff2 макета в `design/assets/fonts/`.
- Иконки в `src/components/ui/icons.tsx`: свои или из набора.
