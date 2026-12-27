# Three snapshots for the walk

What is documented, what is inferred and what is missing for each moment in the walkable model (`walk.html`). First pass, December 23, 2026. The walk uses the same building records as the map (`town.json`), so a correction made there reaches both.

## 1854, the survey

| | |
|---|---|
| Documented | The survey date (August 22, 1854), the proprietors, the street lines and lots of the Original Town (1880 plat, fitted to today's roads) |
| Reported, place not found | Fayette Barron's cabin (1836), Justus Barron's store and Joel Wilson's smithy (1851), Edward Sargeant's hotel and Nathaniel Petitt's wagon shop (1854). Dr. E. Pattee's hotel (1851) was probably on lot 9, where the 1880 hotel stood |
| Inferred | The slope of the ground, taken from the 2017 survey; the width of the wagon track; how much was wooded (see "Woods, fields and roads") |
| Missing | Every building site and form, the edge of the woods, fences, wells |
| Drawn | Streets, lot stakes, and reconstructed woods and clearings |

## 1880, height

| | |
|---|---|
| Documented | Places of the hotel, the store and post office, the church, the school, the W. Ferrier steam sawmill and four houses on the outlying tracts (1880 plat). The church outline, less the 1901 steeple and the 1956 addition |
| Inferred | Size, height and look of all of them except the church outline. The Ferrier sawmill is documented as to place and use. Its open shed, its size and its stack are inferred |
| Missing | Houses on the town lots (the plat does not mark them; 32 pale homes stand in for them, each where a later map marks a building), the 1885 shops, the lodge hall, the tract houses north of the model's edge, the places of trees and woods, fences, any photograph of the village before 1900 |
| Drawn | Nine buildings, 32 pale homes, reconstructed woods, fields and yard trees |

The Pepper Mill and the creek grist mill stood at Fish Creek, about a mile east, outside the detailed ground. They are not in the walk. The sawmill card opens the Ferrier mills graphic.

## Today

| | |
|---|---|
| Documented | 64 building pieces standing, their outlines, the ground, the trees and the ponds. 41 have a roof measured from the 2017 laser survey. Wall material is known for about a dozen from street photographs |
| Inferred | Windows, doors, porches, most wall colors, 23 roof heights |
| Missing | Photographs of most houses from more than one side, anything built or removed since the outlines were traced |
| Drawn | All 64 pieces |

## In between

The slider also covers the years between. The best supported is 1951 (two government surveys and an aerial photograph). Between 1886 and 1937 almost nothing is dated. Buildings in those years are pale. Fourteen are dated by their look in street photographs, and the others rest on the plat, the 1938 survey, and the 1936 map. See "Inferred homes and house ages" in the case profile.

## Woods, fields and roads

Added December 27, 2026. `scripts/build-cover.py` makes `src/cases/metz/geo/cover.png`, a 10 m grid 4.6 km on a side. `src/lib/nature/past.ts` places the trees and `src/lib/nature/ground.ts` draws the ground.

| Years in the walk | Woods | Status |
|---|---|---|
| to 1869 | 70 percent of the square | Reconstructed. Amount from the census, places by rule |
| 1870 to 1899 | 25 percent | Reconstructed. Every wood of 1938 is kept, and the rest fills whole woodlots on wetter land away from roads |
| 1900 to 1950 | 12 percent | Mapped in 1938 and 1939 |
| 1951 to 1993 | 15 percent, and one orchard | Mapped in 1961 |
| from 1994 | Single trees out to about 1,200 m, woods beyond | Measured in 2017 |

**The farm census of Steuben County.** Improved land was 32,125 acres in 1850 (with 63,189 unimproved acres in farms) and 66,365 acres in 1860 (with 86,336 unimproved), of about 197,700 acres in the county. A straight line between them leaves about 77 percent not yet cleared in 1854. Seventy is drawn, since part of that was open wet ground or prairie. In 1880 farms held 49,034 acres of woodland, 27 percent of farmland. These are county figures. How York and Richland Townships differed is open.

- US Census Office. 1853. *The Seventh Census of the United States: 1850*, 791 (Table XI, Indiana). Read on the page image.
- US Census Office. 1864. *Agriculture of the United States in 1860*, 42. Read on the page image.
- The 1880 figure is taken from the Steuben County atlas (`farms_1880` in its case file) and was not read again here.

**The federal maps** (public domain, 1:24,000, US Geological Survey historical topographic maps). Metz, Indiana, surveyed 1938 and printed 1940 (scan 160668). Clear Lake, Indiana, 1939 (scan 159624). Edon, Ohio, 1961 (scan 156470). Clear Lake, 1961 (scan 159625). The woods are the green tint. The printed roads fall within about 8 m of today's. The Steuben County atlas read the same sheets on its own, and the two readings share 80 percent (1938) and 92 percent (1961) of the ground either one calls woods. Small green flecks beside the 1938 roads were left out as stray ink.

**Fields.** Today's come from the USDA Cropland Data Layer for 2025 (public domain). Before 1994 the fields are typical shapes on the quarter-quarter lines of the federal survey, and what grew in each is made up. Wet ground, which steers the kinds of trees and the last land cleared, is from the USDA soil survey (SSURGO, public domain).

**Trees.** Outside the 2017 survey every single tree is placed by rule. So are the one or two trees beside each house from 1870 to 1993. The school grounds are kept bare before 1994, as in the 1919 postcard. The kinds are typical in every year. Before 1994, oak and hickory lead on dry ground, because the state map of the forest about 1820 puts the whole square in that type. The map is a generalized one for all of Indiana, and it does not rule out beech and maple nearby.

- Lindsey, Alton A., W. B. Crankshaw, and S. A. Qadir. 1965. "Soil Relations and Distribution Map of the Vegetation of Presettlement Indiana." *Botanical Gazette* 126: 155–63. Read from the Indiana DNR layer "Presettlement Land Cover IDNR 2016."

**New fields, 1851 to 1869.** Stumps and standing dead trees are drawn in the open land. They are typical of the practice, and no record places one at Metz. Rose describes it for the wider region: small trees were cut, large ones were killed by a ring cut through the bark, and crops were planted among them (102-4). They stand thickest within 150 m of the woods, and they are taken away bit by bit until 1870. How many there were and how long they lasted are drawing choices. The town site is left clear, because the caption says that the ground is empty. Crop rows are fainter in these years. The code is `src/lib/nature/clearing.ts`.

- Rose, Gregory Steven. 1977. "Frontier Perception and Settlement in Northeastern Indiana, 1820-1850." Master's thesis, Michigan State University. https://d.lib.msu.edu/etd/14762

**Roads** keep their old places, widths and years. They are now drawn in the ground, not laid on it. All follow today's lines.

## Measured heights worth checking on the map

- The flat belfry roof of the church stands about 47 ft up in the 2017 survey, which missed the thin spire above it. A street photograph puts the tip at 62 to 68 ft. The map and the walk draw it at 65 since December 23, 2026.
- The old school has a low pitched roof today, about 22 ft at the eave and 29 ft at the ridge. The 1919 postcard shows a flat roof behind parapets. When it changed is not found.

## What would help most

1. The detailed 3D model itself (.glb, .blend, .fbx or similar), if it can be shared.
2. A photograph of each side of the houses along Main Street and S 800 E.
3. Any photograph of the sawmill, the hotel or the 1902 shops.
4. The deeds for lot 9 and the corner lots.

## A tool for reading the ground

[CutSheetRX](https://www.senterfarms.com/programs/csrx/) (Senter Farms, version 4.5 when checked on December 23, 2026) draws the USGS bare-earth survey in a browser. Enter `41.6157, -84.8380` in its search box to open it at the Metz corner. Useful here for:

- Low sun and strong shadow, to look for old lane beds, cellar holes and building pads on the empty lots (the southeast corner and the slab on Main first).
- Watersheds and flow, to see how the village drains to the swale and Fish Creek.
- Elevation profiles across the old railway grade north of US 20 and the mill crossing at Fish Creek.

It reads the same 2017 survey as this project, so it can suggest a site but cannot date one. Its own page says it is not a survey.
