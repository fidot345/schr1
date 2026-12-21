# Тексты работ для живого сайта (сессия 81, решение 17)

Сессия 81 переписала тексты четырёх работ под их новые фото (решение 16 поменяло кадры 9, 10, 12 и 13). Сид (`seed/data.ts`) и база разработки уже с новыми текстами. На живом сайте тексты живут в базе production: их меняет только Фёдор, руками в админке, **после пуша** `main` (иначе страница работы с новым фото и старым текстом простоит до пуша — и наоборот).

Что поменялось: материал, состав мебели и цвет — так, как видно на фото. Тип дома, год, срок работ, названия и адреса страниц не тронуты. Новых цифр нет (25 мм у книжной стены были и раньше).

## Как вставить

1. Открыть `https://schr1.vercel.app/admin` и войти.
2. Слева «Inhalte» → «Referenzen» → нужная работа (по названию ниже).
3. Вверху справа переключатель языка: сначала **Deutsch** — вставить немецкие тексты, нажать «Speichern»; потом переключить на **English** — вставить английские, снова «Speichern».
4. В каждом поле заменить **весь** текст на текст из блока ниже. Поля, которых здесь нет, не трогать.
5. Внизу формы — группа «Suchmaschinen». Если её «Beschreibung» не пустая и говорит о старом материале, очистить её: тогда описание для поисковиков берётся из первого абзаца «Die Aufgabe». В сиде она у работ пустая.
6. После «Speichern» сайт обновляет страницы сам (хук пересборки). Проверить: `https://schr1.vercel.app/referenzen/<адрес>` и английскую страницу.

Поля в админке называются так: «Material», «Die Aufgabe», «Unsere Lösung».

---

## 1. Einbauschrank unter der Dachschräge (фото 9)

Страницы: `/referenzen/einbauschrank-unter-der-dachschraege`, `/en/projects/built-in-wardrobe-under-the-eaves`.
Поменялись два поля: «Material» и «Unsere Lösung». «Die Aufgabe» не меняется.

### Deutsch

Material:
```
Nussbaum
```

Unsere Lösung:
```
Wir haben den ganzen Raum in Nussbaum ausgekleidet, Wände und Möbel aus einem Holz. An der langen Seite laufen niedrige Schubladenschränke bis zur Stirnwand, darüber hängen die Kleiderstangen unter einer Lichtleiste. Gegenüber steht der Schminktisch, sein Spiegel ist in die Verkleidung eingelassen.
```

### English

Material:
```
Walnut
```

Unsere Lösung:
```
We lined the whole room in walnut, walls and furniture in one wood. Along the long side, low runs of drawers reach the end wall, with the clothes rails above them under a strip of light. Opposite stands the dressing table, its mirror set into the panelling.
```

---

## 2. Garderobe mit Sitzbank (фото 10)

Страницы: `/referenzen/garderobe-mit-sitzbank`, `/en/projects/hallway-unit-with-bench`.
Поменялись два поля: «Material» и «Unsere Lösung». «Die Aufgabe» не меняется.

### Deutsch

Material:
```
Nussbaum, graue Fronten
```

Unsere Lösung:
```
Über der Sitzbank steht eine Wand aus senkrechten Latten in Nussbaum, mit schwarzen Haken für die Jacken. Die Bank ist schmal, damit der Weg zur Haustür frei bleibt. Unter ihrem Polster liegen zwei graue Schubladen für die Schuhe.
```

### English

Material:
```
Walnut, grey fronts
```

Unsere Lösung:
```
Above the bench stands a wall of upright walnut slats with black hooks for coats. The bench is shallow, so the way to the front door stays clear. Under its cushion sit two grey drawers for shoes.
```

---

## 3. Bücherwand im Wohnzimmer (фото 12)

Страницы: `/referenzen/buecherwand-im-wohnzimmer`, `/en/projects/bookcase-wall-in-the-living-room`.
Поменялись три поля: «Material», «Die Aufgabe» и «Unsere Lösung».

### Deutsch

Material:
```
Eiche natur, Rückwand weinrot
```

Die Aufgabe:
```
Eine große Büchersammlung brauchte endlich Platz. Dafür blieb die lange Wohnzimmerwand bis zum Fenster.
```

Unsere Lösung:
```
Wir haben die Bücherwand vom Boden bis zur Decke über die ganze Wand gebaut, mit Fächern in verschiedenen Breiten und einer weinroten Rückwand hinter den Büchern. Die Fachböden aus Eiche sind 25 mm stark, damit sie auch volle Reihen tragen, ohne sich zu biegen, und lassen sich in der Höhe versetzen.
```

### English

Material:
```
Natural oak, wine-red back panel
```

Die Aufgabe:
```
A large collection of books finally needed a home. The long living room wall up to the window was the place for it.
```

Unsere Lösung:
```
We built the bookcase from floor to ceiling across the whole wall, with compartments of different widths and a wine-red back panel behind the books. The oak shelves are 25 mm thick so they carry full rows without bending, and they can be moved up or down.
```

---

## 4. Badmöbel aus Massivholz (фото 13)

Страницы: `/referenzen/badmoebel-aus-massivholz`, `/en/projects/bathroom-furniture-in-solid-wood`.
Поменялись три поля: «Material», «Die Aufgabe» и «Unsere Lösung».

### Deutsch

Material:
```
Dunkles Massivholz, geölt
```

Die Aufgabe:
```
Am Waschtisch sollten zwei Personen zugleich Platz haben, mit viel Stauraum darunter. Holz im Bad muss mit Feuchtigkeit zurechtkommen.
```

Unsere Lösung:
```
Wir haben einen langen Waschtisch mit zwei Becken gebaut, der bis an die Badewanne reicht. Die Schubladen haben grifflose Fronten aus dunklem Holz, darauf liegt eine weiße Platte mit eingelassenen Becken. Das Holz ist mehrfach geölt und hält Spritzwasser stand.
```

### English

Material:
```
Dark solid wood, oiled
```

Die Aufgabe:
```
Two people were to have room at the vanity at the same time, with plenty of storage underneath. Wood in a bathroom has to cope with moisture.
```

Unsere Lösung:
```
We built a long vanity with two basins that reaches as far as the bathtub. The drawers have handleless fronts in dark wood, under a white top with undermount basins. The wood is oiled several times and stands up to splashes.
```
