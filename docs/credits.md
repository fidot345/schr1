# Источники текстур и шрифтов

Одна строка — один файл. Авторы, ссылки и лицензии взяты из файлов лицензий шрифтов и страниц источников. Чего в этих файлах нет, помечено «уточнить».

Фото на сайте нет: картинки нарисованы кодом (правило 5 в `AGENTS.md`, раздел 3 брифа). Стоковые фото Unsplash и Pexels вместе с `seed/images/` убраны в сессии D6 (`docs/css-visuals-analysis.md`).

## Текстуры 3D-сцены

Лежат в `public/textures/`: 1K-JPG с Poly Haven пересжаты в WebP (sharp), иначе файлы не влезали в 300 КБ.

| Файл | Что на нём | Автор | Источник (ссылка) | Лицензия |
|---|---|---|---|---|
| textures/oak/color.webp | дуб «Oak Veneer 01», цвет; 1K, плитка 1,83 м, волокна вдоль картинки | Jenelle van Heerden | https://polyhaven.com/a/oak_veneer_01 | CC0 |
| textures/oak/roughness.webp | дуб «Oak Veneer 01», шероховатость (в оттенках серого) | Jenelle van Heerden | https://polyhaven.com/a/oak_veneer_01 | CC0 |
| textures/oak/normal.webp | дуб «Oak Veneer 01», нормали (OpenGL) | Jenelle van Heerden | https://polyhaven.com/a/oak_veneer_01 | CC0 |
| textures/birch/color.webp | клён «White Maple Veneer», цвет; 1K, плитка 1 м, повёрнут на 90°, чтобы волокна шли вдоль картинки. Замена берёзовой фанеры для задней стенки: CC0-текстуры берёзовой фанеры на Poly Haven и ambientCG нет (решение Максона, сессия 34) | Jenelle van Heerden | https://polyhaven.com/a/white_maple_veneer | CC0 |

## Шрифты

Оба шрифта — SIL Open Font License 1.1. Владельцы прав записаны так, как они названы в файлах лицензий.

| Где | Шрифт | Владелец прав (по файлу лицензии) | Источник | Лицензия |
|---|---|---|---|---|
| сайт, заголовки: `next/font/google` в `src/app/(frontend)/[locale]/layout.tsx`, начертания 600 и 700 | Zilla Slab | The Mozilla Foundation | Google Fonts: https://fonts.google.com/specimen/Zilla+Slab. `next/font` скачивает файлы при сборке и отдаёт их с нашего домена, браузер посетителя к Google не ходит | SIL OFL 1.1 |
| сайт, основной текст: `next/font/google` там же, начертания 400 и 700 | Atkinson Hyperlegible Next | The Atkinson Hyperlegible Next Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next) | Google Fonts: https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next, так же через `next/font` | SIL OFL 1.1 |
| картинки превью: `src/assets/fonts/ZillaSlab-SemiBold.ttf`, `ZillaSlab-Bold.ttf` (`next/og` не читает woff2, которые отдаёт `next/font`) | Zilla Slab | The Mozilla Foundation | https://github.com/google/fonts/tree/main/ofl/zillaslab | SIL OFL 1.1, текст в `src/assets/fonts/OFL.txt` |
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
