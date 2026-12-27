# Metz georeferencing: control points, fit and survival

Session 0, 2026-12-20. Research only. Companion files: `metz-georef-plat-overlay.png` (the 1880 plat warped onto the 2017 LiDAR, with today's roads in red), `data/` (the DEM) and `scripts/` (the code that made these numbers).

## 1. Frame and base layers

| Item | Value |
|---|---|
| Working grid | NAD83 Indiana East state plane, US survey feet (EPSG:2965) |
| Local origin | The Metz corner: E Metz Rd (the township line, plat "Main St") x S 800 E (the Sec. 31/32 and 5/6 line). SPCS E 554,664.18 ft, N 2,320,410.71 ft; UTM 16N 680,126.96 m E, 4,609,362.27 m N; 41.61566 N, 84.83804 W |
| Local coordinates | Feet east (E) and north (N) of the origin. Negative E is west, negative N is south |
| Road grid | US Census TIGER/Line 2024, Steuben County roads, linear water, county subdivisions, places (www2.census.gov, downloaded 2026-12-20) |
| School districts | US Census TIGER/Line 2024, unified school districts, Indiana (tl_2024_18_unsd, www2.census.gov, downloaded 2026-12-20) |
| Terrain | USGS 3DEP 1 m DEM, project IN_Indiana_Statewide_LiDAR_2017_B17, tiles x67y461, x68y461, x67y462, x68y462 (prd-tnm.s3.amazonaws.com, read 2026-12-20). Mosaic 5 x 5 km, UTM 16N, 280.4 to 314.6 m. Saved as `data/metz-dem-1m-utm16.tif`; resampled to 1.5 ft in the working grid as `data/metz-dem-1.5ft-in-east-spcs.tif` (4,000 x 4,000 ft) |
| Plat image | `maps/metz-plat-1880-screenshot.jpg` (archive.org viewer, sharper than the PDF). Pixel coordinates below are in that file (1206 x 2622), x right, y down |
| Township map images | `crops/richland-north-secs-4-8.png` (p. 23) and `crops/york-secs-31-33-metz-pepper-mill.png` (p. 42), pixel coordinates in those files |
| Atlas | J. H. Beers & Co., *Atlas of Steuben County, Indiana* (1880). The bundled PDF carries the archive.org identifier `historicalatlassteu00beer` in its metadata. archive.org itself is blocked from this session's shell, so the bundled copy was used |

Grid note: in the working grid the section-line roads run about 2.0 degrees off grid north (grid convergence plus survey). Every fit below solves for rotation, so this does not add error.

## 2. The 1880 Metz plat (400 ft to 1 inch)

### Session 1 refit (2026-12-20): adopted

Reading the plat again on 2x crops with a pixel grid and line profiles showed two misread control points. Mill St runs at plat y 1831 (block edges 1820 and 1843), not 1805. The unnamed street between Ferrier's Add. lots 5 and 6 is a narrow lane at plat x 683 to 691 (centre 687), not 667. With those corrected (points 5 and 6 at x 687; points 6 and 7 at y 1831; the others read again as 501.5 and 798 for the N-S street and Water St, 1374 and 1606 for Washington and Main), the Helmert fit improves:

| Model | RMSE | Leave-one-out error, mean / max | Notes |
|---|---|---|---|
| Similarity (Helmert), Session 1 | 13.0 ft | 17 / 41 ft | Adopted. Scale 1.599 ft per image px (404 ft per printed inch, close to the stated 400), rotation 1.09 deg |

Adopted transform (plat x, y in px; ground E, N in ft): E = 1.59908 x + 0.03035 y - 844.692; N = 0.03035 x - 1.59908 y + 2557.236. Residuals: 7, 14, 7, 25, 13, 9 and 4 ft for points 1 to 7. At this scale a Original Town lot measures about 52 x 147 ft (3 x 9 rods is 49.5 x 148.5) and a one-acre tract about 344 x 123 ft (0.97 a). The Session 0 fit below is kept for the record; the plat site coordinates in section 4 now use the Session 1 fit. Plat geometry for the model is in `metz-interactive/scripts/build-geo.py`.

### Control points (Session 0)

Plat points are street centerline crossings measured from line profiles of the plat image. Ground points are TIGER 2024 centerline crossings.

| # | Point | Plat x, y (px) | Ground E, N (ft) | Ground source |
|---|---|---|---|---|
| 1 | Main St x the N-S street (Centre St) | 502, 1605 | 0, 0 | TIGER: E Metz Rd x S 800 E |
| 2 | Washington St x the N-S street | 502, 1374 | -13, 368 | TIGER: unnamed road (LINEARID 110445963489) x S 800 E |
| 3 | Main St x Water St | 799, 1605 | 480, 20 | TIGER: same unnamed road x E Metz Rd |
| 4 | Washington St x Water St | 799, 1374 | 497, 377 | TIGER: corner of the same road, which is rounded; extrapolated from its straight legs |
| 5 | Main St x the unnamed street between Ferrier's Add. lots 5 and 6 | 667, 1605 | 290, 11 | TIGER: unnamed road (110445963343) x E Metz Rd |
| 6 | Mill St x that street | 667, 1805 | 316, -343 | TIGER: same road x E 207 S |
| 7 | Mill St x Centre St | 502, 1805 | 13, -351 | TIGER: E 207 S x S 800 E |

### Fit

| Model | RMSE | Leave-one-out error, mean / max | Notes |
|---|---|---|---|
| Similarity (Helmert, 4 parameters) | 17.0 ft | 22 / 33 ft | Adopted. Scale 1.665 ft per image px, rotation 2.37 deg |
| Affine (6 parameters) | 16.8 ft | 27 / 47 ft | No better: the plat has no measurable shear, so the simpler model is kept |

Adopted transform (plat x, y in px; ground E, N in ft): E = 1.66526 x + 0.06887 y - 939.557; N = 0.06887 x - 1.66526 y + 2626.036.

Residuals (Helmert): 14, 6, 25, 20, 14, 23 and 10 ft for points 1 to 7. In 1880 terms the error is about 0.04 inch on the printed page.

### Scale check

- The fitted scale is 421 ft per printed inch, 5 percent off the stated 400 ft. The printed-inch calibration comes from the Mill Grove Township map on the same page ("Scale 2 inches to the mile"): its section lines are 331 to 337 px apart on the 2292 px page render, so about 167.5 px per printed inch, plus 0.663 page px per screenshot px. That calibration is good to about 2 percent, so the plat is drawn 3 to 7 percent small, or the township map slightly large. Either way the plat is internally consistent.
- Internal check: the six "1a" tracts north of Goodale's Add. measure 215 x 77 px, which is 358 x 128 ft at the fitted scale, or 1.05 acres. At the nominal 400 ft per inch they come to 0.95 acres. Both are close to the labeled one acre.
- Lots in the Original Town measure about 32 px wide by 92 px deep: 53 x 153 ft at the fitted scale (perhaps 3 rods x 9 rods, 49.5 x 148.5 ft; not found in any plat record). Streets are drawn about 38 px (about 63 ft, probably 4 rods, 66 ft). Water St and Washington St are the same width.

### Check points (not used in the fit)

| Check | Plat predicts | Ground shows | Difference |
|---|---|---|---|
| Disciples Ch. symbol vs today's Metz Christian Church (aerial, `aerial-esri-metz.jpg`, about 2.0 ft per px from its 500 ft bar) | E -113, N 317 (Session 1: E -81, N 323) | E -102, N 330 | 17 ft (Session 1: 22 ft) |
| Mill St line vs E 207 S along its length | N -340 to -375 | N -330 to -351 | about 25 ft south; within the fit |
| Barcalow's Add. east line, and so the W. Ferrier saw mill tract's west line | E 460 | LiDAR: field and lot edge at E 455 to 465, N -330 to -640 | under 10 ft |
| Plat frame east, the saw mill tract's east line | E 775 | LiDAR: raised hedgerow bank at E 745 to 770 | about 15 ft |
| Plat frame south (south edge of Barcalow's lots) | N -700 to -713 | LiDAR: field edge at about N -630 to -640 | about 65 ft (trace) |
| Goodale's Add. north line | N 900 | LiDAR: E-W edge at N 892 in the strip east of the road | 8 ft |
| Mable Hand tract north line | N 1157 | LiDAR edge at N 1142 | 15 ft |
| T. P. Dean tract north line | N 1028 | LiDAR edges at N 1000 and 1058 | about 30 ft |
| Harriet Musser tract north line | N 1475 | LiDAR edge at N 1442 | 33 ft |
| P. King tract north line (top of the plat) | N 1603 | LiDAR edge at N 1658 | 55 ft |
| Tract column east line | E 377 | LiDAR: N-S field boundary at E 317 to 336 | 40 to 60 ft (trace) |

## 3. The township maps (2 inches to the mile)

Control points are section-line road crossings on the maps, matched to TIGER crossings. The north tier of Richland is fractional: Sec. 5 is about 4,800 ft tall (E 300 S runs 4,809 ft south of Metz), and the map draws it 307 px tall against 335 px wide, so the map shows the short section correctly.

### Richland Township (p. 23)

| # | Point | Map x, y (px) | Ground E, N (ft) | Ground source |
|---|---|---|---|---|
| 1 | Metz corner (Secs. 5, 6, 31, 32) | 355, 65 | 0, 0 | E Metz Rd x S 800 E |
| 2 | Half-mile road x township road | 524, 65 | 2,653, 97 | S 850 E x E Metz Rd |
| 3 | Secs. 5, 6, 7, 8 corner | 355, 373 | 151, -4,809 | S 800 E x E 300 S |
| 4 | Half-mile road x Sec. 5/8 line | 524, 373 | 2,831, -4,720 | S 850 E x E 300 S |
| 5 | Secs. 7, 8, 17, 18 corner | 355, 704 | 359, -10,098 | S 800 E x E 400 S |
| 6 | Half-mile road x Sec. 8/17 line | 524, 704 | 3,004, -10,006 | S 850 E x E 400 S |

Fit (Helmert): RMSE 28 ft, leave-one-out mean 40 ft, max 50 ft; 15.80 ft per px, rotation 2.01 deg. Affine: RMSE 27 ft, leave-one-out mean 50 ft (no gain). About 1.8 map px, or 0.02 inch on the page.

### York Township (p. 42)

| # | Point | Map x, y (px) | Ground E, N (ft) | Ground source |
|---|---|---|---|---|
| 1 | Metz corner | 567, 398 | 0, 0 | E Metz Rd x S 800 E |
| 2 | Secs. 29, 30, 31, 32 corner | 567, 58 | -162, 5,288 | S 800 E x US 20 |
| 3 | Range line x Sec. 30/31 line | 230, 58 | -5,421, 5,099 | S 700 E x US 20 |
| 4 | Half-mile road x Sec. 30/31 line | 740, 58 | 2,501, 5,387 | S 850 E x US 20 |
| 5 | Half-mile road x township line | 740, 398 | 2,653, 97 | S 850 E x E Metz Rd |

Fit (Helmert): RMSE 17 ft, leave-one-out mean 28 ft, max 43 ft; 15.52 ft per px, rotation 1.92 deg. Affine: RMSE 14 ft, leave-one-out mean 40 ft, max 84 ft (overfits with five points). Helmert adopted.

US 20 crosses S 800 E 5,288 ft north of the Metz corner: one mile, on the Sec. 30/31 line, as the plan says.

## 4. Sites placed on the ground

Coordinates come from the adopted Helmert fits. Symbol positions on 1880 maps are good to about plus or minus 30 ft on the plat and 60 to 100 ft on the township maps (fit error plus symbol size).

| Site | From | Map x, y (px) | E (ft) | N (ft) | Lat | Lon |
|---|---|---|---|---|---|---|
| Disciples Ch. (Orig. Town lots 15-16) | plat (Session 1 refit) | 451, 1406 | -81 | 323 | 41.61655 | -84.83832 |
| School (N of Washington St, E edge of Goodale's Add.) | plat (Session 1 refit) | 737, 1332 | 374 | 450 | 41.61688 | -84.83666 |
| Hotel (Orig. Town lot 9, at the corner of Main and the N-S street) | plat (Session 1 refit) | 468, 1573 | -49 | 56 | 41.61581 | -84.83822 |
| Metz Apartments (main block centre) | aerial | n/a | 50 | 70 | 41.61585 | -84.83785 |
| Store & P.O. (S of Main, W of Centre St, on the NE corner of the N. Pettit tract) | plat (Session 1 refit) | 464, 1640 | -53 | -51 | 41.61552 | -84.83823 |
| N. Pettit tract (centre; no separate house symbol) | plat | 440, 1675 | -91 | -133 | 41.61530 | -84.83838 |
| A. Gaskill house | plat (Session 1 refit) | 367, 1652 | -208 | -73 | 41.61546 | -84.83880 |
| Emma E. Fast house | plat (Session 1 refit) | 465, 1861 | -45 | -405 | 41.61455 | -84.83822 |
| T. F. Wood house | plat (Session 1 refit) | 867, 1645 | 592 | -47 | 41.61551 | -84.83588 |
| W. Ferrier Steam Saw Mill | plat (Session 1 refit) | 888, 1918 | 634 | -483 | 41.61432 | -84.83574 |
| P. King house | plat | 540, 660 | 5 | 1,564 | 41.61995 | -84.83797 |
| Harriet Musser house | plat | 543, 718 | 14 | 1,468 | 41.61969 | -84.83794 |
| Barbara Vaughn house | plat | 545, 775 | 21 | 1,373 | 41.61943 | -84.83791 |
| Wm. Ferrier house (1 a tract) | plat | 548, 855 | 32 | 1,240 | 41.61906 | -84.83788 |
| Mable Hand house | plat (Session 1 refit) | 559, 941 | 78 | 1,069 | 41.61859 | -84.83772 |
| T. P. Dean house | plat (Session 1 refit) | 561, 1024 | 83 | 937 | 41.61823 | -84.83770 |
| Grist Mill at the Fish Creek crossing | Richland map | 673, 61 | 5,012 | 258 | 41.61623 | -84.81970 |
| Church symbol at the half-mile road (UB "church on the hill", probable) | Richland map | 528, 107 | 2,746 | -549 | 41.61408 | -84.82802 |
| Small lots at the half-mile road (S side of township road) | Richland map | 545, 75 | 2,997 | -34 | 41.61549 | -84.82708 |
| A. Williams blacksmith shop | Richland map | 205, 70 | -2,378 | -144 | 41.61533 | -84.84674 |
| Cross symbol east of the N-S road, south of the village (meaning to check) | Richland map | 362, 158 | 151 | -1,447 | 41.61168 | -84.83754 |
| School District No. 1, Richland | Richland map | 466, 385 | 1,921 | -4,976 | 41.60195 | -84.83119 |
| H. Letcher heirs, 40 a (tract centre) | Richland map | 395, 322 | 764 | -4,020 | 41.60461 | -84.83539 |
| "W.W.F." parcel and house, Sec. 4 | Richland map | 705, 98 | 5,538 | -309 | 41.61466 | -84.81780 |
| School District No. 1, York (Sec. 31) | York map | 545, 85 | -512 | 4,854 | 41.62899 | -84.83974 |

Ground checks for the hinterland sites:
- Fish Creek crosses E Metz Rd at E 4,970, N 10 (TIGER). The grist mill symbol is drawn on the north side of the road at the creek, so the mill stood within about 100 ft of today's crossing, on the York side (Sec. 32, the W. Ferrier 62.50 a). The Sec. 4/5 corner lands at E 5,283, so the creek crosses about 300 ft west of it.
- LiDAR profile 120 ft south of E Metz Rd (ground elevation, ft): 993 at Metz, 970 in the swale at E 1,000 to 1,300, 987 to 991 at E 2,400 to 2,900, then down to 936 at Fish Creek (E 5,000). The half-mile site sits on a low rise between the swale and the creek valley, which fits the 1880 text's "church on the hill one-half mile east of Metz".
- TIGER names the creek at the crossing both "Fish Crk" and "Myron Powers Ditch".

## 5. What survives

Status words: **survives** (still a road or property line at the plat position, within the fit error); **trace** (a lot line, field edge, pad or bank on the LiDAR or aerial within about 60 ft, not a road); **gone** (nothing found); **not checked** (no evidence reachable from here).

### Streets

| Plat street | Status | Evidence |
|---|---|---|
| Main St ("Township Line") | survives | E Metz Rd (also carried as E 200 S). Also the line between two school districts today: Hamilton Community Schools (Richland side) and Steuben County MSD (York side) meet on its centerline, 0 ft offset from the road at every 500 ft check from E -3,000 to E 3,000 (TIGER 2024 unified school districts, tl_2024_18_unsd) |
| N-S street (unnamed north of Washington St; Centre St south of Main) | survives | S 800 E. One straight line through the plat, as drawn |
| Washington St, east of the N-S street | survives, altered | Unnamed TIGER road at N 368 to 380, E 0 to about 330. Apple Maps names the loop "E County Road 193 S" (2026-12-20) |
| Washington St, west of the N-S street (to E -237) | gone | No road or line; the ground is the church's raised lot (LiDAR pad E -235 to -20, N 125 to 445) |
| Water St | survives, altered | The same unnamed road's south leg at E 470 to 507, meeting Main at E 480. The Washington/Water corner is now a curve |
| Mill St (Centre St to about E 575) | survives | E 207 S, to E 557 |
| Unnamed street between Ferrier's Add. lots 5 and 6, Main to Mill St | survives | Unnamed TIGER road at E 290 to 316. This is the side street seen on the LiDAR. It is not Water St carried south: Water St is 190 ft further east and stops at Main on the plat |
| Alley between the two lot rows of the Original Town (drawn about 8 px, 13 ft) | gone | Nothing on the LiDAR at N 158; may never have been opened |
| Centre St south of Mill St, through Barcalow's Add. | survives | S 800 E |

### Lots and tracts

| Plat unit | Status | Evidence |
|---|---|---|
| Original Town, west block (lots 9-16) | survives as one parcel (church grounds); lot lines gone | Church pad; the church stands on lots 15-16 as drawn |
| Original Town, east blocks (lots 1-8, 17-24) | trace | House pads and yard edges inside the Washington/Water loop; individual lot lines not resolved on the 1 m DEM |
| Goodale's Add. (lots 1-18) | trace | E-W edges at N 892 (the addition's north line) and about N 750; pads east of the road |
| The six 1 a tracts (P. King to T. P. Dean) | trace | A strip of house lots east of S 800 E from about N 750 to 1,660, with cross lines at 1,442, 1,342, 1,225, 1,142, 1,058, 1,000 and 892; four of seven tract lines match within 35 ft, the rest do not |
| C. Rakestraw tract | trace | Strip west of S 800 E with cross lines at N 518, 1,167 and 1,317 and a west edge at E -300 to -314 (the plat frame predicts -290) |
| Roxana A. Barron tract (east of the north town) | gone as a unit | Regraded ground, E 300 to 800, N 200 to 750, with large buildings on the aerial; no 1880 line survives |
| Ferrier's Add. (lots 1-20) | trace | The internal street survives; the east line (lot 1) predicts E 596, pads to about E 560 |
| Barcalow's Add. (lots 21-36) | trace | House pads along S 800 E and E 207 S; the south line shows as a field edge about 65 ft north of the plat line |
| W. Ferrier saw mill tract (E of Barcalow's, S of Mill St) | survives as a field and lot outline | LiDAR rectangle E 460 to 750, N -330 to -640, with a raised bank on its east side; a small mound at E 675, N -636 (meaning unknown) |
| T. F. Wood tract, A. Gaskill, N. Pettit, Emma E. Fast | trace | Pads and yard lines; the firehouse (below) stands on the old Fast/Gaskill ground west of the road |

### Building sites

| Site | Status | Evidence |
|---|---|---|
| Disciples church (1864) | survives as a site | Today's Metz Christian Church stands 17 ft from the plat symbol. Whether the standing building is the 1864 fabric is not found |
| Hotel, lot 9 (NW corner) | gone from this site, or never moved here (open) | A small building near the predicted spot on the aerial; identity unknown. Spencer reports that the Metz Apartments were the old hotel, but they stand on the NE corner, lot 8, about 100 ft east of the 1880 symbol, across the N-S street (conflict 27 in the profile) |
| Metz Apartments (today; reported to be the old hotel) | standing | NE corner of Main St and S 800 E, Original Town lot 8: main block about E 30 to 70, N 28 to 112 (about 40 x 85 ft), with a smaller wing on the east. Placed from Spencer's aerial (2026-12-20) and the Esri screenshot at about 2 ft per px |
| Store & P.O. (SW corner) | not checked | Small buildings near the predicted spot; identity unknown |
| School (1880) | gone | Predicted E 365, N 453, just north of the Washington St trace, at the west edge of the regraded ground. Where the 1919 school stood is not found |
| W. Ferrier steam saw mill | gone (site trace) | Tract outline survives; no building |
| Grist mill at Fish Creek | gone | No building at the crossing on the aerial screenshots; the mills report's LiDAR channel and pit are on the west bank north of the road |
| UB church site at the half-mile road | survives as a church site | Mt. Pleasant United Brethren stands there today (name from Spencer) (Spencer's pin on Apple Maps, 2026-12-20): SE corner of E Metz Rd and S 850 E, at about E 2,790, N -607 (41.61392 N, 84.82786 W), placed from the screenshot against the TIGER crossing of S 850 E (E 2,653, N 97) at about 4.6 ft per px. That is 73 ft from the 1880 Richland map symbol (E 2,746, N -549), inside that map's check errors. The 1936 map also draws a church and cemetery here. Whether today's building is the 1860s church, and the cemetery, not checked |
| Firehouse (today) | standing | A building with a paved apron on the west side of S 800 E about 590 ft south of the corner (aerial). The volunteer fire department's address, 2105 S. 800 E., fits a site about 0.1 mile south of E 200 S. Inferred match |
| 1919 Metz school and its gym (today) | standing | The two large buildings east of the Washington/Water loop. School at about E 570, N 312, roof about 87 x 92 ft; gym behind it at about E 518, N 402, about 100 x 67 ft (GE Oct 2015, about 2.8 ft per px, +/- 30 ft in position; which is which corrected 2026-12-27 from the cover of Metz School Memoirs). The school stands about 250 ft SE of the 1880 school symbol (E 365, N 453) |

## 6. Not done, and why

- **1898 plat book, later atlas p. 16, 1936 map:** not fitted. The 1898 pages are not in the bundle. The p. 16 atlas and the 1936 map are phone screenshots of schematic county maps with village symbols drawn oversize, so a fit would only restate the section grid. The 1936 full scan (Indiana Memory) is blocked from this session.
- **Parcels and year built:** the Steuben County parcel viewer is not reachable from here, so today's lot lines come from the LiDAR and TIGER only.
- **Aerial imagery:** no orthophoto source is reachable from the shell; the aerial checks use the bundled Esri screenshot at about 2 ft per px.

## 6a. The 1938 and 1960 USGS sheets (added 2026-12-22)

Each sheet was read at 600 dpi through its own polyconic, NAD27 coordinates, then fitted to today's roads by a similarity transform on ten points: the crossroads, the two ends of the school loop, the two ends of the lane through Ferrier's Addition, S 800 E at E 207 S, and the four places where Main St and S 800 E leave the plate. Error: 17 ft rms for 1938 (largest 32 ft, at the school loop, which the 1938 sheet draws square) and 11 ft for 1960. Building squares sit back from the road casings by about 30 ft in 1938 and 20 ft in 1960. Lost buildings are placed by the 1960 symbol where there is one, corrected by the offset of matched neighbors, or set to the row's line along the road.

## 7. Reproduce

`scripts/getdem.py` (DEM mosaic by HTTP range reads from the USGS bucket), `scripts/fit.py` (plat fit and residuals), `scripts/fit2.py` (township maps), `scripts/sites.py` (site coordinates), `scripts/overlay.py` (the overlay image). They expect the source bundle unzipped beside them and the TIGER files from www2.census.gov.
