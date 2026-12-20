# Metz: Relict Crossroads of the Midwest

An interactive on Metz, Steuben County, Indiana. One crossroads village is drawn on its real ground, at true scale on the 2017 USGS lidar, at six moments from before the village (about 1849) to today. A year slider raises and removes buildings by their dates, and the view steps out from the village to the surrounding countryside and the county.

The reading treats Metz as a palimpsest: a relict crossroads whose built form outlived the relations that produced it, now set in an operational landscape of intensive agriculture and logistics corridors within a planetary regime of fossil energy. It joins the sociospatial perspective with sociometabolic perspectives.

Created by Spencer Ferrier · Built with Claude Code

**View it:** [academic version](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/) · [public version](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/public/)

## Two versions

- **[Academic](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/)** (`docs/`): numbered propositions and Chicago author-date citations, given only where a concept is borrowed.
- **[Public](https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/public/)** (`docs/public/`): the same model with plain-language wording.

Only the wording differs. Each version's text lives in its own files, `src/text/<version>.json` and `src/cases/metz/text/<version>.json`, never in the scene code.

## Build

```
npm install
npm run build          # academic version into dist/town/
npm run build:public   # public version into dist/town-public/
npm run pages          # both, copied into docs/ for GitHub Pages
```

GitHub Pages deploys the `docs/` folder of `main` to https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/. The address is case-sensitive.

## Data

`src/cases/metz/geo/` holds the prepared data: the village plate (`town.json`), the hinterland plate (`hinterland.json`) and the county plate (`county.json`). The scripts that made them, `scripts/build-town.py` and `scripts/build-levels.py`, read the USGS 3DEP 1 m elevation model and the 2024 Census TIGER files, which are not kept in the repository because of their size.

## Plan

`notes/build-plan.md` is the project's plan: the framework, the eras, the renderings and the decisions taken.

## Research

`research/` holds the research files behind the drawing: the case profile (`metz-case-profile.md`, every fact with its value, status, source and date), the buildings table (`metz-buildings.csv`, one row per building or site, with the renderings it appears in), the georeferencing notes and plat overlay (`metz-georef.md`, `metz-georef-plat-overlay.png`), and the earlier report on the Ferrier mills (`ferrier-mills-report.md`). The on-screen text cites only borrowed concepts. The sources for the facts are here.

## Credits

The 3D engine and drawing conventions are borrowed from the author's earlier series, Where the Cloud Lands.
