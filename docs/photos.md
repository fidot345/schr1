# Photos — Schreinerei Tannrieder

**Status:** approved by Fedor on 17.12.2026, as they are — photo 10 included (it shows no bench; the project's title stays). Chosen by Claude in Fedor's chat from a contact sheet Fedor looked at. Used by docs/upgrade-brief.md, Stage B (decision 7).

## Licence and credits
- All 22 are free photos on Unsplash under the Unsplash License: free for commercial use, no permission needed, credit not required. Unsplash+ photos are not free, and none is used. Claude checked every photo's page on 17.12.2026 ("Free Photo"). When you download, check each page once more; if a page cannot be read from the command line, rely on this check and say so in the report.
- We credit anyway, every photo the site uses: in docs/credits.md (photographer, link to the photo's page, "Unsplash License") and in a "Bildnachweis" section of the Impressum. Six photos are by Pickawood, a real furniture workshop in Augsburg: the demo must not show their furniture as its own without a trace.
- The site never loads a picture from unsplash.com or images.unsplash.com. Every file is served from our own domain (privacy: no third-party domains).

## Download
- A photo's page: `https://unsplash.com/photos/<id>`.
- Its file: `https://images.unsplash.com/photo-<image>` with Imgix parameters — `?fm=jpg&q=90&w=3200` for a landscape photo, `?fm=jpg&q=90&h=3200` for a portrait one. Photos 8 and 11 are smaller than that: take them without `w` or `h`.
- Originals go to a git-ignored folder; only the web masters are committed. File names keep the number, for example `01-hero-hobel.jpg`.

## Rules for every photo
Fedor's, from 16.12.2026: no recognisable faces; finished work in daylight; the workshop in warm window light; interiors in modern German minimalism — oak, white and warm grey walls. One light, common grade for the series (white balance toward a warm neutral; interiors light, the workshop warm and dark); no heavy filters, nothing that makes a photo look fake. Crop with intent for each place. Never the same photo twice on one page.

## The photos
Numbers are those of Fedor's sheet; keep them in file names and in the registry. "Key / block" says how the site picks the photo (see "How the site picks a photo" below).

| # | Where | Key / block | id | image | Original | Photographer | Notes |
|---|---|---|---|---|---|---|---|
| 1 | Home, first screen | home: hero | NbdUuX9p2Kw | 1631396327481-661e938ae313 | 6000×4000 | Bailey Alexander (@baileyal3xander) | a plane and shavings; the home page's LCP |
| 2 | Home, about teaser; Über uns, first screen | home: about | KKY0GrQPqVo | 1788296817269-8df0458ab799 | 5504×4128 | HENG YIN (@maple_yin) | a workbench at the window |
| 3 | Home, jobs; a job's page | home: careers | GfYA6q5ESLI | 1659930087003-2d64e33181f7 | 5760×3840 | Craft Kitties (@craftkitties) | hands marking a board |
| 4 | Service Küchen | service: `kueche` | OppZg8nWH2M | 1701422054542-4a160a0c459c | 6144×6144 | Tile Merchant Ireland (@tilemerchant) | oak columns, marble |
| 5 | Service Schränke & Möbel | service: `schrank` | UrQeWGobTnI | 1767963758785-b9def36c13e3 | 3780×4724 | Imani Bahati (@imani_bht) | a fluted oak chest of drawers; portrait |
| 6 | Service Türen | service: `tuer` | fUSb6H6oeis | 1634822930432-0594057fdff2 | 3648×5472 | Jonathan Borba (@jonathanborba) | a slatted door; portrait |
| 7 | Service Innenausbau | service: `ausbau` | GN9JhLPw3ow | 1594026112499-ac6e20b2c480 | 4106×2376 | Pickawood (@pickawood) | a wall of shelves around a door |
| 8 | Project Wohnküche in Eiche | project: `kueche` | 8fd0resdtBk | 1666003449012-61951d621555 | 3000×2000 | Brad Chapman (@brad_chapman) | too small for full width on a large monitor: half width or a card |
| 9 | Project Einbauschrank unter der Dachschräge | project: `dachschraege` | 5n2LgleNsaw | 1593498208655-b1f7ddabaffa | 5504×3670 | Pickawood | under the slope of a roof |
| 10 | Project Garderobe mit Sitzbank | project: `garderobe` | O3ZeDMslEJw | 1683181181300-44c0c991a2cf | 5477×3651 | Pickawood | no bench in the photo (approved as is); crop out the bag with a recognisable pattern where the layout allows |
| 11 | Project Innentüren für einen Altbau | project: `tuer` | ZdBTkh7jHmg | 1561111283-8eff0e921cf6 | 2976×3968 | Vienna Reyes (@viennachanges) | herringbone parquet; portrait |
| 12 | Project Bücherwand im Wohnzimmer | project: `buecherwand` | 1ziCzV6X6dU | 1641910531704-c64ea00273c2 | 6960×4640 | Lotus Design N Print (@lotusdnp) | shelves around an opening |
| 13 | Project Badmöbel aus Massivholz | project: `badmoebel` | DQJCaypBrcE | 1593069384905-41d812985992 | 5467×3840 | Pickawood | a vanity unit in oak |
| 14 | Detail: an old door | detail | ojI3rhTqMLk | 1542354642-233af003db87 | 5184×3456 | Jorge Flores (@jorgeflores) | panels in a beam of light; for the Altbau doors |
| 15 | Detail: oak, close | detail | 6i90V1LjqyQ | 1613136127005-f78d53a4a4aa | 5477×3651 | Pickawood | the corner of a cabinet |
| 16 | Detail: oiling oak | detail | y54M7lMwfX0 | 1712171984530-e25a4aaa46dd | 3888×5184 | Paulina Herpel (@paulinaherpel) | a man oils an oak board; portrait |
| 17 | Karriere, first screen | page: careers | DfffcjQ106U | 1631396326838-de37e5f8bcbc | 6000×4000 | Bailey Alexander | the chin shows: crop above it where possible (no faces) |
| 18 | Home, "So arbeiten wir" as the dark band; a band on Karriere | home: process | WWLuyDP3t1U | 1761544775659-aaa6fa2e5b3d | 6000×4000 | Minh Đức (@meanduck) | a wall of tools; crop out the red sticker in the corner |
| 19 | Über uns, the workshop as a dark band | page: about | iEW3iKU9geI | 1620388639854-6e23776162f0 | 5477×3651 | Pickawood | the machine says "striebig": keep the lettering small or out of the crop |
| 20 | Kontakt | page: contact | rLHZqWi4gas | 1784037988217-ba73d7ddc83d | 6000×4000 | Ries Bosch (@ries_bosch) | the windows of a workshop in Germany |
| 21 | Spare | — | h2WbMAg56EM | 1599643332904-ddc6060f3289 | 4936×3038 | Pickawood | a dining room in an old building; bright pink and blue |
| 22 | Spare | — | oPcTFzIckGE | 1593068658336-4588efd97854 | 6720×4480 | Pickawood | a white kitchen with an oak table |

## How the site picks a photo
- Services and projects keep their `visual` select with its nine keys: no schema change, and Maxon's production content stays valid. A registry in code turns a key into a photo per context — the service photos 4–7 and the project photos 8–13, as in the table. A key with no photo in its context takes the photo of the same key in the other context; the test for "no photo twice on one page" catches a clash. If the seed gives two projects the same key, say so in the report.
- The home page's hero, about and careers blocks get photos 1, 2 and 3 by block, whatever their `visual` key says (today all three show the workbench). The process band gets 18.
- Pages: Über uns — 2 and 19, and 15 and 16 in a pair of details (16 since session 78, instead of a crop of 2: decision 13); Karriere — 17 and 18; a job — 3; Kontakt — 20; the request form — 16 beside the form on a computer, or none; the thank-you pages and the 404 — a small detail (15 or 16) or none; Impressum and Datenschutz — none.
- A project page's strip of details: crops of its own photo plus one of 14–16 (14 for the Altbau doors). A service page: its photo, the photo of a matching project, details 15 and 16.
- Spares 21 and 22: only if a layout needs one more photo or one of the 20 fails; say so in the report. Any other replacement: ask Fedor in the report, with your recommendation — never pick a new photo yourself.
- Alt texts live in `messages/de.json` and `messages/en.json`: what the photo shows, plainly, and no fact it does not show.
