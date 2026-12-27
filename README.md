# Metz: Relict Crossroads of the Midwest

An interactive about Metz, a crossroads village in Steuben County, Indiana. It draws the village on its real ground, at true scale, at six moments from before the village (about 1849) to today. A year slider adds and removes buildings by their dates, and you can step back from the village to the countryside around it and to the county. You can also [walk or fly through the village](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/walk.html) in 1854, 1880, today or any year between. The walk is a first pass with placeholder buildings. From 1994 the trees near the village stand where the 2017 laser survey found them. The woods of 1900 to 1993 follow federal maps of 1938 and 1961. The woods of 1854 and 1880 are reconstructed from county farm totals, and the kinds of trees are typical of the area in every year.

Metz was once a busy small town with stores, mills, a post office, churches and a school. Most of that is gone. What is left, the streets, the church, the school building and some old houses, are layers from earlier times, like writing on a page that has been scraped and written over. Today Metz is a quiet place inside a busy working landscape of big farms and highways, run on oil and gas.

Created by Spencer Ferrier · Built with Claude Code

**View it:** [academic version](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/) · [public version](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/public/)

## Two versions

- **[Academic](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/)** (`docs/`): the story with the theory and numbered ideas behind it.
- **[Public](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/public/)** (`docs/public/`): the same story for a general reader.

Both show the same model. Only the words change, and they are kept in their own files (`src/text/<version>.json` and `src/cases/metz/text/<version>.json`), not in the code that draws the scene.

## Build

```
npm install
npm run build          # academic version into dist/town/
npm run build:public   # public version into dist/town-public/
npm run pages          # both, copied into docs/ for GitHub Pages
```

GitHub Pages serves the `docs/` folder of `main` at https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/. The address is case-sensitive.

## Data

`src/cases/metz/geo/` holds the map data: the village (`town.json`), the countryside (`hinterland.json`) and the county (`county.json`). The scripts that made them, `scripts/build-town.py` and `scripts/build-levels.py`, use the USGS elevation model and the 2024 Census map files. Those are too large to keep here. The walk's roofs and trees (`walk.json`) come from the 2017 USGS laser survey through `scripts/fetch-lidar.py` and `scripts/build-walk.py`. The woods, fields and wet ground around the village (`cover.png`) come from `scripts/build-cover.py`, which reads federal maps, the 2025 crop map and the soil survey. `research/metz-walk-snapshots.md` says which years are mapped and which are reconstructed.

## Plan

`notes/build-plan.md` is the working plan: the approach, the time periods, the six views and the decisions made along the way.

## Research

`research/` holds the research behind the drawing:

- `metz-case-profile.md`: every fact, with where it came from and how sure it is.
- `metz-walk-snapshots.md`: what is documented, inferred and missing for each of the three moments in the walk.
- `metz-buildings.csv`: one row for each building or site, with the views it appears in.
- `metz-georef.md` and `metz-georef-plat-overlay.png`: how the 1880 town map was lined up with today's roads.
- `ferrier-mills-report.md`: the earlier report on the Ferrier mills.

## Credits

The 3D engine and drawing style come from Spencer's earlier series, Where the Cloud Lands. The walk's trees, ground, sky, and light (`src/lib/nature/` and `src/tex/`) come from his [Fish Creek through time](https://github.com/spencerferrier/Watersheds-3D).

Map data:

- Buildings and some roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). They are changed here: fitted to the plat, given dates, and combined with other records. The data drawn from OpenStreetMap in `src/cases/metz/geo/` stays under that license, whatever the license of the code.
- Ground, roofs, trees, streams and historical maps from the US Geological Survey, roads from the US Census Bureau, and crops and soils from the US Department of Agriculture. All are in the public domain.
