# Metz Interactive: base plan and build prompt
Draft v0.5 · 2026-12-20 · status: academic version built through Session 4 (private artifact "Metz Interactive") · v0.2 makes the reading sociospatial first, across time and space · v0.3 adds the 1880 Beers atlas, the LiDAR and aerial views, corrects Eras 1 to 3 and draws the town at six moments (Part 5) · v0.4 (decisions): the town in true scale in a 3D engine on LiDAR terrain, with plate levels; isometric cutaways for showcased buildings; "relict crossroads" approved · v0.5 (Spencer, after Session 4): the method is the sociospatial perspective with sociometabolic perspectives, and STF is a reference, not the framework; Metz is read as a palimpsest, a relict crossroads in an operational landscape within a planetary fossil-energy regime; the town's economic function is not overstated; supporting perspectives from rural sociology and sociometabolic regimes added (Part 3); on-screen rules recorded (Part 10)

An interactive on Metz, Steuben County, Indiana. It follows one crossroads from first settlement, through its rise as a place with mills, stores, a post office, churches and a school, to its loss of function after the school closed in 1959 and the highway era moved trade to Angola and beyond. Today a church, a firehouse with a pop machine, the Metz Apartments and a few original houses remain.

**The method: the sociospatial perspective with sociometabolic perspectives** (v0.5). Metz is treated as a place that was produced: by land sales and plats, by the state's post office, roads and schools, by merchants and millers, and by the distances people could travel. It lost its functions when those same forces reorganized settlement space around Angola and larger towns. The sociometabolic perspectives read the changes in energy and materials behind that story: the agrarian regime that put a mill on Fish Creek and a store every few miles, and the fossil regime that widened everyone's range and made the crossroads unnecessary.

**A palimpsest exercise.** The interactive reads Metz as a relict crossroads: a relict town whose streets, lots, church and school are layers left by earlier eras, now set in an operational landscape of intensive agriculture and logistics corridors, inside a planetary regime of fossil energy. The economic activity of that landscape happens outside Metz, in the fields and in the towns nearby. Do not overstate the town's economic function: the recycler in the old school (since 2017) is a single family enterprise, not a node in regional flows.

The build borrows the 3D engine and drawing conventions of the STF series (*Where the Cloud Lands*) for the town itself: a true-scale 3D model of Metz on its LiDAR terrain, with plate levels that expand outward to larger scales where needed. STF is a reference for how to draw, not the framework, and it does not need to explain the town (v0.5). No STF variable tokens appear on the cards. Showcased buildings are drawn as isometric cutaways in the style of the Ferrier mills graphic.

**Two versions, academic first** (same rule as the STF series). Academic version uses the sociospatial and sociometabolic vocabulary, numbered propositions and Chicago author-date citations, given only where a concept is borrowed (Part 10). Public version (later) swaps the text file only. Keep all wording in one text file per version, never in the scene code.

**How to use this.** Upload the files listed under "Before Session 0", then open a new chat in this Project and paste the Session 0 prompt below. Run one session at a time. Session 0 is research only and ends with a case profile for approval; nothing is drawn until that profile is approved.

---

## Part 1. Prompts to paste

### Before Session 0: files to add to the Project

Images and PDFs attached in a chat stay in that chat. Upload these to the Metz Project's files on claude.ai so every session can read them, using these names:

| File to upload | What it is | Use |
|---|---|---|
| `metz-c1990-aerial-NW.jpg` | The color aerial print, about 1990, facing northwest (scan at 600 dpi if you can) | Rendering E |
| `metz-school-postcard-c1920.jpg` | "Consolidated Schools, Metz, Ind." no. 3591 | School model and cutaway |
| `metz-1950-program-cover.jpg`, `metz-1950-roster.jpg` | Metz vs Hamilton, Nov 21, 1950 | Rendering D captions |
| `steuben-1936-cultural-map.jpg` | Full-size download from Indiana Memory (p15078coll8/id/919), with its legend | Rendering D, building count |
| `atlas-p16-metz.jpg` plus the title page | The later atlas (page 16 of 56); title and year still unknown | Between C and D |
| `metz-christian-church-history.pdf` | "Metz History Book" from metzchristianchurch.org/about_metz | Church dates, town history |
| `ingenweb-metz-town-history.pdf`, `ingenweb-stores.pdf` | INGenWeb pages saved as PDF (browser Print, Save as PDF) | 1885 lists, stores |
| `plat-book-1898-*.jpg` | The family 1898 plat book: York, Richland, any Metz inset | Between C and D |
| `metz-memory-sketch.jpg` | Today's aerial marked with the brick block, frame store, garage or pump, school site, firehouse, with rough dates gone | Rendering E and F |
| `metz-dem-1m.tif` (optional) | 1 m DEM for about 2 mi around Metz from apps.nationalmap.gov | Terrain, if the session can't download it |

Not needed as uploads: the 1880 Beers atlas (the session downloads it from archive.org), the project docs (already in the Project), and the Ferrier mills graphic (published artifact QxALGuGymtwVnquAwqQnKH; the session reads it).

Optional, saves work: allow the domains in the gathering list (Part 9) so the session can fetch the LiDAR, the 1936 map, the aerial index and INGenWeb directly.

### Session 0: case profile, buildings table and georeferencing (done 2026-12-20)
```
Session 0 of the Metz Interactive (academic version). Research and data only,
no drawing yet.

Read claude/metz-interactive-build-plan.md (v0.4) and claude/ferrier-mills-report.md,
and look at every Metz file in the Project. Download the 1880 Beers atlas PDF
from archive.org (item historicalatlassteu00beer; PDF page = printed page + 4).

Make three things:
1. claude/metz-case-profile.md: for each of the six eras, the five sociospatial
   questions (Part 3) and the velocity counts (Part 6), with sociometabolic notes
   only where Part 3 says they fit. Every fact gets value, unit, status
   (documented / reported / inferred / unknown), source and date. Never invent a
   number; mark gaps "not found". Resolve or flag every open conflict in Part 8.
2. claude/metz-buildings.csv: the buildings table (Part 5), one row per known
   building or site: id, name, use, footprint (ft), stories, roof, built, gone,
   status, source, and which renderings (A to F) it appears in.
3. Georeferencing: fit the 1880 Metz plat (400 ft to 1 inch) and the Richland and
   York township maps to today's road grid and the 1 m LiDAR; report the fit error
   and which plat streets, lots and building sites survive, show as traces, or
   are gone. Save the control points in claude/metz-georef.md.

Stop and show me the profile, the table and the gaps before anything is built.
No em-dashes. Do not use the word "dossier".
```

### Session 1: frames (done 2026-12-20)
```
Session 1 of the Metz Interactive. Read the plan, the approved
claude/metz-case-profile.md, claude/metz-buildings.csv and claude/metz-georef.md.
Attach the STF and Where the Cloud Lands repos (spencerferrier on GitHub) and reuse
their engine and parts library. Make two stills: the crossroads at 1880 (Part 5, rendering C) as a true-scale
3D model on LiDAR terrain in the STF engine, from the georeferenced Beers plat, and
one isometric showcase cutaway (the 1919 school). Send them and stop for my approval
of the look.
```

### Session 2: the town in time (done 2026-12-20)
```
Session 2 of the Metz Interactive. Build the 3D crossroads plate in the STF engine
on LiDAR terrain, with all six renderings (Part 5) on one time control: era buttons plus a year slider that
raises and removes buildings by their dates, a "show what's gone" ghost toggle,
and a card for any building tapped. Phone first (390 px), then 1280 px; print
layout with one rendering per page. Render stills, fix, publish privately, stop.
```

### Session 3: pulling back across space (done 2026-12-20)
```
Session 3 of the Metz Interactive. Build the plate levels (Part 5): Hinterland and
County in the STF engine, expanding from the crossroads on the same time control,
plus Region if a caption needs it. Add the isometric showcase cutaways, reusing the
Ferrier mills graphic for the mills. Real streams and roads from USGS and Census where reachable;
label schematic drawing as schematic.
```

### Session 4: captions, velocity, release (done 2026-12-20)
```
Session 4 of the Metz Interactive. Add the era captions and lens cards (Part 5),
the velocity strip under the slider (Part 6), sources and method note, and the
credit "Created by Spencer Ferrier". Check every number and date against the case
profile. Export for GitHub Pages and a Facebook image set.
```

---

## Part 2. The idea

One crossroads, drawn again and again. The core is the town itself: the same view of Metz rendered at six moments, from before the village to today, so the reader sees buildings rise, peak and fall away in place. A second plate pulls back across space at the same moments, to show which actors and distances made the crossroads matter, and which later made it matter less. (v0.3: this replaces the 13-step storyboard.)

**Thesis, stated as a proposition to test:** *Metz was produced as a place while property, the state and everyday travel all converged on the crossroads, and it lost its functions when each of them was reorganized around a larger center.* Land entries and plats made the lots; the post office, the township school and the church made it an institutional center; the walking and wagon distances of a farm township made a store, mill and doctor necessary every few miles. Then the railroad went to Angola, the school was closed and consolidated away, the roads were paved, and trade, mail and schooling moved up the settlement hierarchy. What remains is a relict crossroads: built form that outlived the relations that produced it.

**Say what this is, on screen** (academic version):

> "This interactive reads Metz, Indiana, as a palimpsest. The streets, lots, church, and school are layers left by earlier eras, read today without most of the activity that made them. Metz is a relict crossroads, a small town whose built form outlived the relations that produced it, now set in an operational landscape of intensive agriculture and logistics corridors within a planetary regime of fossil energy (Brenner and Katsikis 2020). The method joins two perspectives. The sociospatial perspective reads the town as a place produced by property, the state, and everyday travel and then reorganized around larger centers (Gottdiener 1985), and as a place always in the process of becoming (Pred 1984). Sociometabolic perspectives read the changes in energy and materials that made the crossroads matter and later made it matter less (Brenner and Ghosh 2025). Within the sociometabolic reading, the principles of sociometabolic regimes set the terms (Fischer-Kowalski and Haberl 2007). [...] For the farm economy around the town the reading also draws on food regimes (Friedmann and McMichael 1989) and the agricultural treadmill (Cochrane 1958), and for the move from water to steam on fossil capital (Malm 2016). It is the author's reading and is not peer reviewed. Readings are offered as numbered propositions to test."

(v0.5: this is the text now on screen, shortened where marked; the full wording lives in the academic text file.)

Keep facts and interpretation apart: sourced facts in white cards; readings in cards marked "Interpretation" with their proposition number. Mark each interpretation card **Sociospatial** or **Sociometabolic**, so the reader sees which lens is speaking.

## Part 3. Framework

**The sociospatial lens (the frame).** Read every era through the same five questions, so eras compare:

| Question | What to look for at Metz |
|---|---|
| 1. Who produced the space? | Land entrants (1836), platters (Barrons, Graves, Ferrier), merchants, millers, church builders |
| 2. What did the state do? | Land sales, the post office, township roads, the 1919 school consolidation, its 1959 closing, state and federal highways |
| 3. What did distance allow? | Walking, wagon and horse range; then rail at Angola; then cars, buses, trucks and paved roads |
| 4. Where did functions move? | Mail, school, trade, doctors and grain marketing shifting to Angola, Fort Wayne and beyond |
| 5. What does the place mean? | Sign value and sense of place: the name, the church, the school teams (the Mohawks), memory, the houses that remain |

Key ideas, named with their scholars:
- **Space as product and producer of social relations** (Gottdiener; Lefebvre). The crossroads was made by people and then shaped what they did.
- **Property and the state as lead actors** (Gottdiener). Plats, additions and land values on one side; post office, schools and roads on the other.
- **Deconcentration and the settlement hierarchy** (Gottdiener). Functions move up to the county seat and regional centers as travel gets cheaper and the state reorganizes services.
- **Place as historically contingent process** (Pred, 1984). A place is never finished; it is always becoming, or ceasing to be, through daily paths and institutions. This is the "across time" half of the reading.
- **Palimpsest.** The houses, the church and the street grid are layers left by earlier eras, read today without the activity that made them.
- **Relict crossroads** (approved by Spencer, 2026-12-20). The name for Metz today: built form that outlived the relations that produced it.

**Sociometabolic perspectives (the second lens).** Use them where a change in energy or materials explains what happened to the crossroads, and label the card Sociometabolic. The backbone above stays first; the perspectives below support it.

Principles of sociometabolic regimes (Fischer-Kowalski and Haberl 2007), as used at Metz:

| Principle | Agrarian (organic) regime, Eras 1 to 3 | Fossil (industrial) regime, Eras 4 to 6 |
|---|---|---|
| Where energy comes from | Land, water and muscle: wood, feed, the fall of Fish Creek | Coal, then oil and electricity, from far away |
| Energy and land | Energy is scarce per acre, so every use competes for land (horses eat a share of the harvest) | Energy no longer depends on local land; tractors free the acres that fed horses |
| How far goods move | Bulk goods go only a few miles by wagon, so a mill, store and smith are needed every few miles | Trucks, buses and cars widen the day's range; one center serves a wide area |
| Who works the land | Most people farm, so farm families fill the township and its schools | Fewer people farm larger units; the township empties |
| What the place is for | A service point within wagon range | Housing and memory inside an operational landscape whose work is elsewhere |

Supporting perspectives (v0.5, chosen by Spencer):

| Perspective | What it explains at Metz | Card |
|---|---|---|
| Food regimes (Friedmann and McMichael 1989) | The farm economy around Metz in the postwar regime of state-supported surpluses and industrial inputs | Pr11, rendering E |
| Agricultural treadmill (Cochrane 1958) | New machines and chemicals raise output, prices fall, farms grow larger or leave, and the crossroads loses pupils, customers and members | Pr11, rendering E |
| Fossil capital (Malm 2016) | Steam won over water because it freed production from the stream and let the owner choose the site, as the steam sawmill on a village lot did | Pr5, rendering C |

Other concepts, as before:

| Concept | Where it fits at Metz | Where it does not |
|---|---|---|
| Energy regime (organic to fossil) | Why a water mill sat on Fish Creek (1844); why steam reached the village itself by 1880 (steam was already in the township in 1846, at George Peters' saw mill in Sec. 4, far from Metz); why cars, trucks and tractors widened travel and farm size | Not as the cause of every change; institutions and property did much of the work |
| Throughput ecology (Brenner and Ghosh, 2025) | The farmland around Metz intensifying: tiles, ditches, bigger farms, more grain moving out | Not the village itself |
| Exhaustion ecology (Brenner and Ghosh, 2025) | What intensification used up on the ground: drained wetlands, a ditched Fish Creek, lost mill sites; needs landscape evidence | Not the village's loss of stores, mail or school; calling the village an exhaustion ecology or a sacrifice zone would overstate it |
| Velocity of development | The rate at which Metz added or lost functions and buildings (Part 6) | It is a measured rate, not a metaphor |

**STF tokens: not used** (v0.5). The STF series is a reference for drawing; its variable letters do not appear on the Metz cards.

**Six scales for Metz** (the plate levels; Place, Hinterland and County are always built, Region when a caption needs it, State and Planet as card notes unless needed):

| Plate | Scale | Metz | Model scale | Shows |
|---|---|---|---|---|
| 0 | Place | The crossroads: Main and the N-S road, Ferrier's Addition, church, school, stores | 1:2,000 | Buildings by era, what survives |
| 1 | Hinterland | York and Richland townships, Fish Creek, the mill sites, farms | 1:20,000 | Mills, ditching, farm consolidation |
| 2 | Settlement system (county) | Metz, Angola (county seat), Hamilton, Pleasant Lake, Edon and Montpelier, Ohio | 1:150,000 | Rail that bypassed Metz, roads, where functions moved |
| 3 | Region | Fort Wayne, Toledo, Detroit, the Maumee basin | 1:1,000,000 | Markets, watershed, rail and highway corridors |
| 4 | State | Land sales, the Post Office, Indiana school consolidation law, federal and state highways | 1:5,000,000 | Rules as a layer over the map |
| 5 | Planet (sociometabolic only) | Organic energy to the fossil regime | Globe | Coal, oil, fertilizer and grain circuits |

## Part 4. Eras (the time axis)

| Era | Years | What happens at Metz | Velocity | Sociometabolic note (where it fits) |
|---|---|---|---|---|
| 1. Entry | 1835 to 1849 | Land entries (Richland from 1835); first settlers Fayette Barron (fall 1836) and Joseph Bennett; Henry Letcher's store half a mile south (1841); Andrew and Catherine Ferrier settle in York Township (1844); Pepper Mill (1844) | Accelerating | Organic: water, muscle, wood |
| 2. Formation | 1849 to 1870 | David Ferrier's family arrives (1849) and keeps a store on his farm half a mile east of the later village; post office (1849 or 1850; first postmaster Joseph Bennett); trade reaches the crossroads in 1851 (Justus Barron's goods, later Oscar Swift's; Joel Wilson's smithy; Dr. E. Pattee's hotel); village surveyed by Erastus Farnham for Justus Barron and Jared Graves (Aug 22, 1854) on the Sec. 31/32 line at the York and Richland township line; Edward Sargeant's hotel and Nathaniel Petitt's wagon shop (1854); United Brethren church (1861); Disciples (Christian) church (1864); Mt. Pleasant Lodge No. 239, IOOF (1865) | Accelerating | Organic |
| 3. Height | 1870 to 1900 | Goodale's, Ferrier's and Barcalow's additions; a grist mill at the Fish Creek crossing of the township road; hotel, store and post office at the corner; school; about 200 people (1880 atlas); two dry goods stores, four doctors, steam flour mill at the creek, W. Ferrier steam saw mill off Mill St; no railroad (Angola, 9 mi, is the shipping point); William Ferrier retires to Angola (1875) | Peak, then flat | Steam arrives at the village (it was in the township from 1846) |
| 4. Institutional center | 1900 to 1959 | York and Richland schools consolidated into the Metz school (1919); automobiles, buses, gravel then paved roads | Slowing; school is a late gain | Oil: cars, trucks, tractors |
| 5. Loss of function | 1959 to about 1980 | Metz school closes (1959, declining enrollment); post office closes; businesses close in the highway era | Reversing | Long Intensification: highways, I-69 corridor |
| 6. Relict crossroads | about 1980 to today | Church, firehouse, Metz Apartments, a dozen or so houses; census-designated place (2022) | Near zero, slow loss | Planetary fossil regime |

Each era is read with the five sociospatial questions in Part 3. The right-hand column is used only where an energy or material change explains an economic one.

## Part 5. The town in time (replaces the storyboard)

**The crossroads plate (3D, true scale, engine borrowed from the STF series).** A 3D model of the crossroads, about 1,500 ft square, on the 1 m LiDAR terrain, so the village sits in its real landscape: the township road, the swale to the east, the ponds to the northwest. The camera can orbit, but the model stays fixed in place while the six renderings change what stands on it. Buildings are extruded at true footprint and height on the georeferenced 1880 plat and today's parcels. Every building is one row in a buildings table (footprint, height, roof form, use, built date, gone date, status, source), so the renderings are made from the same records and cannot drift apart. Evidence status sets the material: solid for documented, see-through for reported, pale ghost for inferred, dashed wireframe for unknown (Part 7).

**Showcase cutaways (isometric).** Tapping a showcased building opens an isometric cutaway in the Ferrier mills style: the Pepper Mill (rendering A), the steam saw mill and the creek grist mill (C), the 1919 school (D), the brick commercial block and the church (E). The mill cutaways reuse the existing Ferrier mills graphic.

| Rendering | Year | What it shows | Main evidence | Mostly drawn as |
|---|---|---|---|---|
| A. Before the village | about 1849 | Section-line corner in cleared and wooded land; two stores off the corner, Letcher's half a mile south (1841) and Ferrier's half a mile east (1849), as edge arrows; the Pepper Mill one mile east (inset) | Land entries, Ferrier biography, 1885 history via INGenWeb, mills report | Ghost ("probable") |
| B. The survey | 1854 | Original Town staked out on the township line; the first houses and store | 1880 atlas text, recorder | Ghost and outline |
| C. Peak | 1880 | Hotel, store and post office at the corner, Disciples church, school, the three additions, Mill St and the W. Ferrier steam saw mill | Beers plat (documented layout); building forms inferred | Solid layout, ghost forms |
| D. School town | 1936 to 1958 | The consolidated school (1919) at full size, with its Mission-style parapets, stores, post office, churches, houses and barns; the district schoolhouses around Metz gone or closed; US 20 one mile north | School postcard; 1950 game program and roster; 1936 Indiana Highway Survey Commission map (marks dwellings, churches, schools, businesses); 1930s to 1950s county aerials (IHAPI) | Solid where mapped or photographed |
| E. After the school | about 1990 | The two-story brick commercial block, the frame store beside it, the garage, the steepled church on the northwest edge, houses and barns | Spencer's color aerial photo, about 1990, facing northwest; 1960s and 1970s aerials; 1970 Rockford plat book | Solid where photographed |
| F. Today | 2017 to now | Church, firehouse, Metz Apartments, surviving houses; everything gone shown as ghosts on its old footprint | LiDAR, aerial, assessor year built | Solid, with ghosts |

**Controls.** Six era buttons, plus a year slider that raises and removes buildings by their dates between renderings. A "show what's gone" toggle keeps lost buildings as ghosts. Tapping a building opens its card: name, use, dates, status and source.

**Captions, not steps.** Each rendering gets a short caption that answers the five sociospatial questions (Part 3) in two or three sentences, and at most two lens cards (Sociospatial or Sociometabolic). The sociometabolic cards sit where Part 3 says they fit (as built, v0.5): the agrarian regime and the mill on the creek at A (Pr3), steam and fossil capital at C (Pr5), the fossil regime and the day's range at D (Pr7), food regimes and the treadmill at E (Pr11), and the operational landscape whose work happens outside the village at F (Pr10).

**Plate levels (expand where needed).** From the crossroads, the reader can step out through plate levels on the same time control, each in the same engine at its own scale: Place (the crossroads) → Hinterland (Fish Creek, the Pepper Mill and grist mill crossing, the Ferrier farm and store, the district schoolhouses, the Powers settlement and US 20 a mile north) → County settlement system (Metz, Angola, Hamilton, Pleasant Lake, Richland Center, Alvarado, the railroad through Angola, the proposed southern line, later paved roads and I-69) → Region (Fort Wayne, Toledo, the Maumee basin) only where a caption needs it. State and planet stay as notes on the cards unless a step needs them drawn. The levels show where functions went.

**Velocity strip.** A thin line under the slider: buildings and functions present at Metz by decade (Part 6), so the rise and fall is measured, not just drawn.

**As built (Sessions 1 to 4, 2026-12-20).** Crossroads plate at 1:400 on the 2017 LiDAR, about 1,700 ft square; Hinterland plate about 3 miles square with relief exaggerated four times; County plate drawn flat; the 1880 railroad drawn on today's track as probable and the proposed southern line as schematic; highways without a found opening date shown only today. The school cutaway is built and the mill cards open the Ferrier mills graphic. Not built: the Region plate (no caption needs it) and the church and brick-block cutaways (the brick block has no known site or size). Exports: GitHub Pages zip, six Facebook images, a seven-page print layout.

### Earlier storyboard (v0.2, kept for reference; its beats now live in the captions)

| Step | Plate | What the reader sees | Lens |
|---|---|---|---|
| 1 | 1 | Wet, wooded ground along Fish Creek, 1836. Section lines draw themselves and land is sold | Sociospatial: property and the state |
| 2 | 1 | The Pepper Mill on Fish Creek, 1844: water becomes meal | Sociometabolic: organic energy (E, W, D) |
| 3 | 0 | The center converges: farm stores half a mile south (1841) and half a mile east (1849), then goods, smithy and hotel at the crossroads (1851), then the surveyed crossroads on the township line (1854), then the Goodale, Ferrier and Barcalow additions | Sociospatial: property, state, distance |
| 4 | 0 | Height, 1880, drawn from the Beers plat: hotel, store and post office, Disciples church, school, Mill St and the steam saw mill | Sociospatial, with a sociometabolic note on steam |
| 5 | 2 | The railroad goes to Angola, not Metz; a proposed line along the county's south edge passes it by too. Grain moves by wagon to the depot, and capital moves with it: William Ferrier retires to Angola in 1875 and two daughters marry there (one family's path, shown as an example, not a cause) | Sociospatial: settlement hierarchy |
| 6 | 0 | 1919: the township schools merge into Metz. The school becomes the anchor | Sociospatial: the state makes an institutional center |
| 7 | 1 | The land intensifies: tiles, ditches, bigger farms, fewer farmsteads | Sociometabolic: throughput and exhaustion on the land |
| 8 | 2 | Paved roads and cars: trips that once stopped at Metz now reach Angola | Sociospatial: distance and deconcentration |
| 9 | 0 | 1959: the school closes. Mail and stores follow | Sociospatial: the state withdraws, functions move up |
| 10 | 3 and 4 | Highway era: I-69 and the toll road carry traffic past the county's small places | Sociospatial: state and region |
| 11 | 5 | The globe: fossil energy and grain circuits behind the changes | Sociometabolic, brief |
| 12 | 0 | Today: what survives, drawn solid; what is gone, drawn as ghosts | Sociospatial: palimpsest and sense of place |
| 13 | all | The velocity line across the six eras | Measured result |

## Part 6. Measuring velocity

So "accelerating" and "decelerating" are findings, each era gets the same counts:

| Measure | Source |
|---|---|
| Businesses listed at Metz | State gazetteers, 1860 to 1917 (some online); 1885 history list |
| Institutions present (post office, school grades, churches, lodges, doctors) | County histories, postal records, school records |
| Buildings standing, by year built | County assessor parcel data (year built) plus historic aerials and atlases |
| Plats and additions recorded | County recorder; 1880 and 1898 atlases |
| People | Township census counts (Metz itself has no count before the 2022 CDP) |
| Land use around the crossroads | 1880 atlas, 1898 plat book, 1930s to 1960s aerials, land cover today |

Velocity = net change per decade in these counts. Draw it as one line through the six eras. It is a sociospatial measure of the place, not an energy measure.

## Part 7. Honest drawing (same conventions as the STF series)

| Status | Drawn as |
|---|---|
| Documented (record, map, photo) | Solid |
| Reported (county history, memory, later account) | Solid outline, see-through fill |
| Inferred (reconstruction) | Pale ghost, marked "probable" |
| Unknown | Dashed wireframe, "not found" |

Every numbered marker has a key entry. Nothing is dropped for space.

On screen (Spencer, Session 1 review): no status legend, status chips or status tags. The drawing itself keeps solid, ghost and dashed forms, and the statuses stay in the case profile and buildings table.

## Part 8. Known facts, corrections and open conflicts

Known from the Ferrier mills research (claude/ferrier-mills-report.md): the 1836 entries, the 1844 Pepper Mill, the 1849 Ferrier store, the 1855 plats, the 1880 steam mills, the 1880 to 1885 business lists. Where the 1880 atlas below disagrees with the report, the atlas entries are newer and are listed as conflicts.

**From the 1880 Beers atlas** (J. H. Beers & Co., *Atlas of Steuben County, Indiana*, Chicago, 1880; archive.org, Metz plat on p. 33; added 2026-12-20 from Spencer's screenshots):

Metz plat (scale 400 ft to 1 inch), documented:
- Main St is labeled "Township Line": it is the York (T37N) and Richland (T36N) line. The north-south street is the Sec. 31/32 line, so the Original Town straddles Secs. 31 and 32.
- Original Town: lots 1 to 24, between Washington St (north), Main St (south) and Water St (east).
- Goodale's Add.: lots 1 to 18, north of Washington St, east of the north-south street (Sec. 32).
- Ferrier's Add.: lots 1 to 20, south of Main St, east of Centre St, with Mill St on its south side.
- Barcalow's Add.: lots 21 to 36, south of Mill St.
- "W. Ferrier Steam Saw Mill" east of Barcalow's Add., south of Mill St. The additions south of Main lie in Sec. 5, T36N, R15E, so the saw mill was on the Richland side.
- Buildings drawn: Disciples Ch. (Original Town lots 15 and 16, northwest block); School (north side of Washington St, at the east edge of Goodale's Add.); Hotel (lot 9 corner) and "Store & P.O." at the Main St corner on the west side; house symbols on most named tracts.
- Named tracts: P. King 1a, Harriet Musser ½a, Barbara Vaughn 1a, Wm. Ferrier 1a, Mable Hand 1a, T. P. Dean 1a (in a row along the north road); C. Rakestraw (west); Roxana A. Barron (large tract to the east); A. Gaskill, N. Pettit, Emma E. Fast (southwest); T. F. Wood (southeast). (Fourth St, seen at the right edge of some crops, belongs to the Hudson plat printed beside Metz, not to Metz.)
- North of town (Secs. 31 and 32): S. V. Scott 176.57 a, M. E. S. 20 a, M. E. Scott 120 a, Joel Fox 160 a (Goodrich Lake), J. M. Rodgers 80 a, Henry Twichell 60 a, Sam'l Harper 47 a; Mud Lake and Beaver Dam Lake at the northwest.

Richland Township history (same atlas), reported:
- First land entry John Douglass, Oct 11, 1835 (W ½ NW ¼ Sec. 20); first settler Robert Jackman, early 1836 (SW ¼ Sec. 30); first frame house 1843, Gera Goodale; first mill spring 1842, Horatio E. Gordon; Richland separated from Otsego Township May 1839.
- "The village of Metz was surveyed by Erastus Farnham, August 22, 1854, for Justus Barron and Jared Graves, and was located on Sections 31 and 32, Township 37, Range 15." Additions since: C. W. Goodale (Sec. 32) and "Ferrier & Barcalow" (Sec. 5, T36N, R15E). "Part of the town lying in York Township and part in Richland, the township line dividing it."
- Metz in 1880: "a population of about two hundred," "quite a flourishing village," "a good school." Richland Center (NW Sec. 20) is the township's other small center, with a post office, graded school and store.

William Ferrier biography (same atlas, with engraved portraits of him and Mrs. Ferrier), reported:
- Grandfather Andrew Ferrier, born Ireland 1769, came to America young, settled in Pennsylvania, married Catherine Willoughby; twelve children including David. Andrew and Catherine "settled in York Township, Steuben County, Ind., in 1844, where his grandfather died soon after coming"; Catherine moved to Williams County, Ohio.
- David Ferrier married Susan Hendricks (of Maryland) in Harrison County, Ohio. Children: William, Mary, John, Andrew, David, Jacob, Martha.
- William born Harrison Co., Ohio, May 24, 1823; to Seneca Co., Ohio (near Fostoria) at about age 8; then Williams Co., Ohio; "in 1849, to Steuben County, Ind." He clerked in his father's store "on his farm, one-half mile east of where now is the village of Metz" for four years, then bought the stock and became a merchant.
- Married Olive M. Thompson (born Warren, Trumbull Co., Ohio, Mar 20, 1831; a schoolteacher), Mar 14, 1850. Children: Amanda (wife of Dr. W. H. Waller of Angola), William W., Dora (wife of Stephen A. Powers of Angola). David Ferrier died in the county, June 1854.
- Merchant until 1868; from 1869 in partnership with his brother Jacob Ferrier at Metz; bought Jacob's interest and ran it alone until summer 1872, then retired. Moved to Angola in 1875, "identified with her interests as a capitalist." In 1861 "instrumental in having built the United Brethren Church at Metz."

1880 county map, documented: Metz drawn as a village on the York and Richland line; York Centre P.O., Richland Centre and Alvarado nearby; Fish Creek through southeast Richland; the Fort Wayne, Jackson and Saginaw railroad through Angola, Pleasant Lake and Fremont; a dashed "Proposed" Chicago and Canada Southern line along the county's south edge.

**From the LiDAR (USGS 3DEP, QL2, flown Mar to Apr 2017) and today's aerial** (Spencer's screenshots, first reading, to be checked by georeferencing):
- The two plat axes survive as roads: Main St (the township line) and the north-south road.
- A second east-west street about 330 ft south of Main, east of the north-south road, matches Mill St in position.
- A north-south side street east of the main road runs south from Main to that street; it may be Water St carried south. Not yet checked.
- Building pads and lot lines show on both sides of the crossroads; a drainage swale runs northeast to southwest east of the village; ponds sit to the northwest.

Reported by Spencer (2026-12-20): the "pop machine" is at the volunteer fire station; a fuel pump may once have stood there (to check).

**Color aerial photo, about 1990, facing northwest** (Spencer's print; date and direction reported by Spencer; oblique view across the village toward fields and a wooded valley; the main evidence for rendering E). The church on the northwest edge fits the Disciples church site on the 1880 plat:
- A white frame church with a tall center steeple at the village edge, facing open fields.
- A two-story brick commercial block in two joined sections, flat roofs, storefronts at street level.
- Beside it, a two-story frame commercial building with a flat roof and storefront.
- A flat-roofed building with overhead doors, possibly a garage or service station.
- Several red barns, outbuildings and about two dozen frame houses along the streets.
- Still to establish: the photographer, whether the steepled church is the one standing today, and when the brick block and frame store came down (they stood about 1990).

**1936 cultural map** (Indiana State Highway Commission road survey, "Map of Steuben County. Cultural," Indiana Memory, p15078coll8/id/919; read from Spencer's screenshot, legend not yet seen):
- Metz drawn as a dense cluster of building squares in all four quarters of the crossroads, roughly 40 to 50 in all (to count from the full scan). This is the first building-by-building count for the velocity line.
- Two long rectangular buildings east of the north-south road, one north and one south of Main; candidates for the school, a store block or a farm business. To identify.
- Church symbols (square with cross) and dashed cemetery boxes: one pair on the north-south road just north of the road a mile north of town, one pair on the road about half a mile east of the village south of Main, a cemetery box in the southeast quarter of the village, and a church and cemetery at Alvarado to the south.
- US 20 shield beside the east-west road one mile north (the Sec. 30/31 line), which is drawn with circles at the crossings. US 20 already ran one mile north of Metz by 1936.
- Main St (the township line) drawn with hatching, a road to the west with chevrons, and dashed minor roads: three different road classes, meanings to confirm from the legend.
- Fish Creek labeled east of the village, crossing the township road east of town with a diagonal road leaving to the southeast near the crossing (the Pepper Mill area).
- Dwelling dots scattered evenly through the sections: the farmstead pattern before farm consolidation, for the hinterland plate.

**Full 1880 Beers atlas** (archive.org item historicalatlassteu00beer, PDF downloaded and read 2026-12-20; PDF page = printed page + 4: Metz plat PDF 37, Richland map PDF 27, York map PDF 46, York history PDF 15, patrons PDF 60, business directory PDF 61):

York Township history (printed p. 11), reported:
- "A grist-mill was built in 1844, on Fish Creek, by Andrew Ferrier. This mill was built of hewn logs, the bolt, for some time, was turned by hand, the elevator was a tin pail, and all the appliances were extremely cheap and rude. It was long known as the Pepper Mill, and it was facetiously said that it cracked two grains of corn into three pieces."
- "In 1845, Clark Powers built a saw-mill on Fish Creek, on Section 19, and, in 1846, George Peters built a steam saw-mill on Section 4. Both of these saw-mills were burned many years ago."
- "The first white settler was Fayette Barron, who built his cabin on the site of the present village of Metz, in the summer of 1836." First land entry Richard Peters, May 12, 1836 (fractional Sec. 4). Most early settlers came from New York State.
- "In 1842, a few Disciples, who had recently emigrated from Bedford, Ohio, organized a church, of which Burdett B. Goodale was made Pastor. This formed the nucleus for the present flourishing church at Metz, which now numbers about 150 members." So the congregation dates from 1842 and the building from 1864.
- The Powers family "located on the main east and west road through the county, and in early times the Powers settlement was known for a hundred miles each way." Their Free Church (the Powers Church) stood on Sec. 29 and the Powers Cemetery dates from 1838; these match the church and cemetery a mile north of Metz on the 1936 map (probable).
- Schools: first school winter 1838 (Winn Powers, log cabin near the later Powers Schoolhouse); the frame York Schoolhouse in 1844. "Elmus Barron, of Metz, is living on land entered by his father when he was a boy."

York Township map (printed p. 42), Secs. 31 to 33, documented:
- W. Ferrier 62.50 a in the southeast of Sec. 32, where Fish Creek crosses the township road: the Pepper Mill site was Ferrier land in 1880.
- Sec. 31: J. Robinson 160 with School District No. 1 on the north side; O. Finch 35; C. Rakestraw 57.50; Roxana A. Barron; Townsend & Robinson 16; T. F. Wood; "High Bank Brook" crossing Sec. 31 from the west toward Fish Creek. Sec. 32: N. Pettit 95.50, S. A. Powers 80, Elizabeth Wood 84, the Powers family (F. M., O. W.), Emma R. Keep. Fish Creek runs south through Secs. 29 and 32.

Richland Township map (printed p. 23), Secs. 4 to 8 and 17, documented:
- "Grist Mill" on the township road at the Fish Creek crossing, at the Sec. 4/5 line, with a diagonal road leaving to the southeast (the same diagonal is on the 1936 map). This is the steam grist mill at the creek (J. B. Shaffer's flouring mill in 1885).
- Ferrier land: W. Ferrier 123 a (Sec. 5) and 32 a (Sec. 4), on both sides of the creek crossing; M. Ferrier 40 a and Anna Ferrier 24 a (Sec. 6); J. Ferrier 123 a (Sec. 17). With the 62.50 a in York Sec. 32 and the 1 a lot in Metz, William Ferrier held about 220 acres around the creek crossing in 1880, plus the steam saw mill: a landholder and investor more than a village merchant by then.
- Other holders near Metz: A. Gaskill 222.40 (Sec. 6) and a tract at the village; G. Kintner 94.12, J. Barcalow 49½, H. Letcher heirs 40 (west Sec. 5, about half a mile south of Metz, which fits Henry Letcher's 1841 store), John Anspaugh 80, B. O. Finch 90 (Sec. 5); A. Williams 64 with a blacksmith shop at the village (Sec. 6); J. J. Kinney 160 (Sec. 8; probably the Angola banker John J. Kinney of Kinney & Co., which would make it county-seat capital in Metz's hinterland); G. Waller 80 (Sec. 8); Eunice H. Willoughby 40 and A. Willoughby 60 (Secs. 8 and 17; Willoughby was Catherine Ferrier's maiden name, so possibly kin).
- School District No. 1 (Richland) on the Sec. 5/8 line, about a mile south of Metz.
- A small cluster of lots and a building symbol on the south side of the township road about half a mile east of Metz (see conflict 15).

Patrons' directory (printed p. 56), Metz post office, reported (section, origin, year settled in county): York: S. L. Hubbell (21; Tompkins Co., N.Y.; 1849), W. R. Mitchell (20; Washington Co., Pa.; 1853), Myron Powers (30; Allegany Co., N.Y.; 1837), C. P. Powers (29; Allegany Co., N.Y.; 1837), G. R. Powers (29; Steuben Co., Ind.; 1842), N. D. Robinson (31; Columbiana Co., Ohio; 1867). Richland: I. E. Brandeberry (4; Columbiana Co., Ohio; 1859), F. A. Fast (6; Ashland Co., Ohio; 1852), G. Waller (8; Morgan Co., Ohio; 1846), Theodore F. Wood, physician (Chenango Co., N.Y.; 1856). The Metz post office served farms at least a mile north, in the Powers settlement.

Business directory (PDF 61): Metz, T. F. Wood, physician and surgeon (so the 1885 "F. F. Wood" is T. F. Wood). Richland: F. A. Fast, farmer, carpenter and township trustee, Sec. 6; Benjamin Gaskell, farmer and proprietor of saw-mill (see conflict 17); A. B. Stevens, farmer and surveyor, Sec. 29.

**Web sources checked 2026-12-20** (Spencer's list):
- Genealogy Trails, 1880 biographies (transcribed from the 1880 Beers atlas), reported:
  - The Wood doctors: Warren Alfonso Wood became a resident of Metz in 1851 and practiced near Metz (died 1868); he married Lovinnia B. Thompson of Metz on Sept 23, 1852. Hugh D. Wood began practice at Metz in Feb 1861 with his brother and moved to Angola in 1869 (he is an Angola physician in the 1880 directory). Theodore Frelinghuysen Wood practiced at Metz with his brother from 1863 to 1864, then on his own at Metz (the T. F. Wood of the plat and directory).
  - Dr. William H. Waller of Angola married Amanda Ferrier at Metz, April 15, 1875. The transcription gives him two birthplaces (Richland Township, Nov 3, 1849, and Metz, March 8, 1853); one may belong to someone else. Check against the atlas page.
  - Orville Goodale (County Clerk, born 1846): his widowed mother lived in Metz. Mrs. M. A. Goodale, Francis Macartney's eldest daughter, lived at Metz.
  - The Powers brothers: Calvin and Clark entered "a large tract of land in York Township" in 1836; Clark built a log cabin in the southwest corner of Sec. 29; Stephen A. and Winn Powers arrived July 8, 1837; Winn bought 120 acres in Sec. 29 in Jan 1838. Calvin led the building of "The Free Church" of York Township.
  - A pattern for the captions: professionals trained or started at Metz and moved to the county seat (Hugh D. Wood to Angola in 1869, William Ferrier in 1875, the Waller and Powers marriages into Angola).
- Steuben Indiana History blog, March 31, 2010, quoting the *Steuben Republican*, Aug 7, 1912: a photograph of Alonzo Williams, blacksmith, his wife Ella Smith Williams and their fourteen children, "of Metz"; "Metz, noted for her many good qualities, has added reason to be proud." (A. Williams held 64 a with a blacksmith shop at the village in 1880.)
- Metz Christian Church website: the church "can date its' beginnings to January of 1843 when a group of 10 Christians gathered in the home [of] DeWitt Goodale." Two church histories are linked as one PDF, "Metz History Book" (1843 to 1943 and 1843 to 1993); not reachable from here (see gathering list). The site also has an aerial photo of the church and a July 5, 2023 aerial video of Metz.
- Indiana Volunteer Firefighters Association: Metz Volunteer Fire Dept., 2105 S. 800 E., Angola, IN 46703; District 6. The firehouse address suggests the north-south road through Metz is county road 800 E (to verify).
- INGenWeb Steuben (home page and the courthouse "Stores" page): not reachable from here; the site's robots file could not be read and the shell is not allowed to reach it.

**Steuben County INGenWeb, "Town History of Metz"** (Mindee Gleason's transcription, apparently from the 1885 county history; secondary, check each line against the 1885 text):
- Metz covers parts of Secs. 5 and 6 (Richland) and Secs. 31 and 32 (York), so the southwest quarter (Sec. 6) belongs to the town too.
- First settlers: Fayette Barron, fall 1836; Joseph Bennett. First store: half a mile south of Metz, Henry Letcher, 1841. First mill: "The Pepper Mill," started by David Ferrier.
- First goods in Metz: Justus Barron (spelled "Justice" on the page), 1851, sold to Oscar Swift. First blacksmith: Joel Wilson, 1851. First hotels: Dr. E. Pattee, 1851; Edward Sargeant, 1854. First postmaster: Joseph Bennett. First wagon shop: Nathaniel Petitt, 1854 (the N. Pettit tract on the 1880 plat).
- Mt. Pleasant Lodge No. 239, IOOF, chartered May 15, 1865 (P. L. Huffman, W. I. Howard, H. D. Wood, J. O. Rose, W. A. Wood, S. M. LaRue, C. P. Powers); 1885 officers J. N. Snyder, Ford Norris, J. F. Musser, J. W. Williams, G. W. Powers.
- Businesses in 1885 (velocity count for the 1880s: 14 listings plus 4 physicians and the lodge): J. W. Goodale, furniture and undertaking; Goodale & Stevens, dry goods; Culver & Norris, dry goods; C. S. Myers & Co., drugs; Bowsier & Porter, hardware; Samuel D. Porter, post office; Caleb Rakestraw, hotel (the C. Rakestraw tract on the 1880 plat); Job Williams, blacksmith; B. Burch, wagon and repair shop; J. B. Shaffer, flouring mill; William Reek, saw mill; Henry Rapp, shoemaker; Elmus Barron, gunsmith; Mrs. Culver, millinery; physicians F. F. Wood, C. W. Goodale, E. F. Stauffer, H. M. Byall.
- Names that recur across eras (possible continuity, unproven): Barron (1836 settler, 1854 platter, 1880 tract, 1885 gunsmith), Goodale (1843 frame house, addition, 1885 merchants and doctor), Porter (1885 hardware and post office; 1950 roster), Graves (1854 platter; 1950 roster), Musser (1880 tract; 1885 lodge officer), Wood (lodge, physician, the T. F. Wood tract).

**School-era items** (Spencer's images, added 2026-12-20):
- Postcard "Consolidated Schools, Metz, Ind." (no. 3591), undated, probably soon after 1919 (bare graded ground, new concrete walk, no trees). Documented form: a long two-story brick building with curved Mission-style parapets bearing shields, a taller central entrance block, flanking end pavilions, and rows of tall classroom windows. About 150 students and staff stand in front. This is the main source for drawing the school in rendering D.
- Basketball program, "Metz vs Hamilton, Nov. 21, 1950." Officials: Stebing (Auburn), Zerkel (Decatur). Handwritten: "1 full game on first team."
- Metz Mohawks roster from the same era (probably the 1950 program): Stultz, Graves, Willibey, Sawvel, Dirr, Porter, Oliver, Morrison, Gilbert, Wisner. Two seniors, five juniors, three sophomores. Coach Quentin Shore; principal Edgar Mills; cheerleaders Marlene Eyster, Betty Wolf, Jim Walkup. A ten-player squad with two seniors is an indirect sign of small classes nine years before the closing. The Graves name matches Jared Graves, co-proprietor of the 1854 plat; any family link is unproven.

**Later atlas, page 16 of 56 on archive.org** (title and year to confirm; Spencer's screenshot):
- Metz drawn as shaded blocks on the Sec. 31/32 line at the township line: a small block west of the north-south road and a larger one east of it, north of Main, and a block south of Main east of the road (Sec. 5), matching the 1880 additions.
- Four schoolhouse or church symbols ring the village within about a mile (Sec. 29/30 line to the north, Sec. 31 northwest of the village, Sec. 5 to the east, Sec. 8 to the south). If these are district schoolhouses, they show the dispersed one-room pattern that the 1919 consolidation gathered into Metz.
- Streams run through Secs. 31, 32, 5 and 8; a diagonal road crosses Sec. 30; a dash-dot line runs north-south through Secs. 31 and 6 (meaning to check).

**Today's satellite view** (Apple Maps): US 20 runs east-west about 1 mile north of Metz, on the Sec. 30/31 line, joined by the north-south road through the village (scaled from the village's width; the 1936 map agrees). The federal highway carried through traffic past Metz well before I-69, so it belongs on the pull-back plate and in the "what did distance allow" question for Era 4.

From Wikipedia (citing the 1955 Morley county atlas, Anspaugh 1997 and Jim Forte Postal History):
- Metz school: York and Richland township schools consolidated into it in 1919; it taught kindergarten through high school, ran 40 years, and closed in 1959 because enrollment fell. Teams: the Mohawks.
- Post office: established 1849, discontinued 1959.
- Metz Christian Church: built 1864, one of the oldest Church of Christ churches in the county.
- Today: about a dozen houses, a church, the Metz Apartments and a pop machine by the firehouse.

**Open conflicts to resolve in Session 0:**
1. Post office closing: 1959 (Jim Forte, via Wikipedia) or 1944 (Blevins and Helbock post office list). Opening: 1849 (Wikipedia) or 1850 (1885 history).
2. Where Metz students went in 1959 (Angola? a new consolidated district?) is not yet sourced.
3. Churches: the 1880 atlas and the 1885 history credit William Ferrier with a United Brethren church at Metz (1861), but the 1880 plat draws only the Disciples church. The surviving church is the Christian Church (1864). Where did the UB church stand, and when did it close? Not found.
4. Which business closed when, and whether the highway era (I-69 north of Fort Wayne, late 1950s to 1960s) or paved county roads did more of the work. Dates for I-69 in Steuben County need a primary source.
5. Whether Fish Creek near Metz was legally dredged as a county ditch, and when.
6. Plat date: surveyed Aug 22, 1854 (1880 atlas) or 1855 (the mills report). Possibly surveyed 1854 and recorded 1855; the county recorder can settle it.
7. Where the first center was: there were two stores off the corner before the village, Letcher's half a mile south (1841) and the Ferrier farm store half a mile east (1849); goods, a smithy and a hotel reached the crossroads in 1851, before the 1854 survey. The first postmaster was Joseph Bennett (INGenWeb); where his office stood, and whether it moved to the crossroads, can be checked in the NARA appointment registers and site reports.
8. Pepper Mill builder: largely settled. The 1880 York Township history says "A grist-mill was built in 1844, on Fish Creek, by Andrew Ferrier," and the 1880 Ferrier biography puts Andrew and Catherine in York Township in 1844. The INGenWeb summary of the 1885 history says David. Two 1880 passages against one later summary: Andrew as builder, medium-high confidence. Andrew died soon after, so who ran the mill after about 1845 (David after 1849?) is still open. The mills report rates the builder medium-low and needs updating.
9. Saw mill owner: William Ferrier retired in 1872 and moved to Angola in 1875, yet the 1880 plat shows "W. Ferrier Steam Saw Mill." Was he an owner at a distance, with William Reeks running it by 1882, or was it his son William W.?
10. Railroad: was the "Proposed" Chicago and Canada Southern line along the county's south edge ever graded or built? To verify.
11. School site: the 1880 plat puts the school north of Washington St at the east edge of Goodale's Add. Did the 1919 consolidated school stand on that lot or elsewhere, and what replaced it after 1959?
12. District schools: are the four symbols around Metz on the page-16 atlas schoolhouses, and when did each close (before or at the 1919 consolidation)?
13. US 20: it ran one mile north by 1936. When was it routed and paved there, and did it take the through traffic and trade before I-69 did?
14. The 1936 map's legend: what the hatching, chevrons, circles and long rectangles mean. Needs the full scan with its legend panel.
15. The half-mile-east cluster: the 1880 Richland map shows small lots and a building symbol on the south side of the township road about half a mile east of Metz, at a north-south road where the 1936 map has a church and cemetery. Is this the site of the Ferrier farm store (1849)? It sits at the west edge of W. Ferrier's 123 acres in Sec. 5, which supports it; still inference. It is not the mill site: the Pepper Mill and the 1880 grist mill were at the Fish Creek crossing about 0.95 mile east. The likely picture is one Ferrier property along the township road, with farm and store at the half mile and the mill at the creek.
16. The "main east and west road through the county" on which the Powers family settled (1880 York history) ran a mile north of the Metz corner. Was it the route that became US 20? To verify.
17. Gaskill saw mill: the 1880 business directory lists Benjamin Gaskell (Gaskill), "proprietor of saw-mill," Richland Sec. 5, the section of the Metz additions. Was this a second saw mill at Metz, or the same site as the W. Ferrier mill?
18. Church founding: 1842 with Burdett B. Goodale as pastor (1880 York history) or January 1843 in the home of DeWitt Goodale (church website). The church's own history book should settle it.

## Part 9. Sources and archives

Theory, as on screen (Chicago author-date; v0.5). All eight checked online on 2026-12-20 against publisher, journal and library records; Brenner and Ghosh (subtitle, volume, pages) and Pred (title is singular, "Place as ... Process") were corrected:
- Brenner, Neil, and Swarnabh Ghosh. 2025. "The Monster 'Within': Capitalist Urbanization as Geometabolic Escalation." *Development and Change* 56 (4–5): 668–728.
- Brenner, Neil, and Nikos Katsikis. 2020. "Operational Landscapes: Hinterlands of the Capitalocene." *Architectural Design* 90 (1): 22–31.
- Cochrane, Willard W. 1958. *Farm Prices: Myth and Reality*. Minneapolis: University of Minnesota Press.
- Fischer-Kowalski, Marina, and Helmut Haberl, eds. 2007. *Socioecological Transitions and Global Change: Trajectories of Social Metabolism and Land Use*. Cheltenham, UK: Edward Elgar.
- Friedmann, Harriet, and Philip McMichael. 1989. "Agriculture and the State System: The Rise and Decline of National Agricultures, 1870 to the Present." *Sociologia Ruralis* 29 (2): 93–117.
- Gottdiener, Mark. 1985. *The Social Production of Urban Space*. Austin: University of Texas Press.
- Malm, Andreas. 2016. *Fossil Capital: The Rise of Steam Power and the Roots of Global Warming*. London: Verso.
- Pred, Allan. 1984. "Place as Historically Contingent Process: Structuration and the Time-Geography of Becoming Places." *Annals of the Association of American Geographers* 74 (2): 279–97.

Background, not cited on screen: Lefebvre, *The Production of Space* (1974).

Online: J. H. Beers & Co., *Atlas of Steuben County, Indiana* (1880), archive.org (Metz plat p. 33, county map, Richland Township history, William Ferrier biography); NARA *Record of Appointment of Postmasters* (microfilm M841) for the Metz postmasters; 1885 History of Steuben County; 1880 to 1883 gazetteers; Wikipedia's Metz, York Township and I-69 pages as leads only; USGS hydrography and LiDAR; Census TIGER; BLM survey grid.

Archives (the main gaps): the 1898 plat book (the family copy), the 1955 Morley county atlas ("York Township," pp. 46 to 47), Colleen Anspaugh's 1997 "Old towns" (Steuben Herald-Republican), Steuben County Historical Society, Carnegie Public Library of Steuben County, Indiana State Library (gazetteers 1884 to 1917, school records), county recorder (plats, ditch records), county assessor (year built).

### Gathering list (what to collect before and during Session 0)

**From Spencer (attach to the chat; the fastest route):**
- Full-resolution page images from the 1880 Beers atlas on archive.org: the Metz plat (p. 33), the York and Richland township maps, the county map, the Ferrier biography and the Richland and York histories. Use the item's download menu (JPEG or JP2), not screenshots.
- The 1898 family plat book: York and Richland pages and any Metz inset, photographed flat in daylight.
- The about-1990 photo scanned at 600 dpi or more, and any other Metz photos (postcards, school, church, store, firehouse), each with a year and direction if known.
- A memory sketch: mark on today's aerial the brick block, the frame store, the garage or pump, the school site, the firehouse, and anything else remembered, with rough dates gone.
- A 1 m DEM GeoTIFF for the Metz area from the USGS National Map download page, if the shell can't reach it.

**Network allowlist (lets the shell download rasters and images directly; WebFetch can already read most of these pages, but not bulk files).** Set on claude.ai in a web browser: on a paid individual plan by Spencer under Settings > Capabilities; on Team or Enterprise by the admin under Organization settings > Capabilities:
- archive.org: already reachable (the full 1880 Beers atlas PDF downloaded from dn721007.ca.archive.org on 2026-12-20); keep it on the list
- prd-tnm.s3.amazonaws.com and tnmaccess.nationalmap.gov (USGS 3DEP LiDAR tiles)
- portal.igs.indiana.edu and gis.indiana.edu (IHAPI historical aerial index and county mosaics)
- digital.library.in.gov and indianamemory.contentdm.oclc.org (Indiana Memory: 1936 highway survey map, 1910 rural delivery map; confirmed blocked from the shell on 2026-12-20)
- catalog.archives.gov (post office site location reports, M1126)
- ngmdb.usgs.gov (historical topographic maps, topoView)
- tigerweb.geo.census.gov (roads and boundaries)
- ingenweb.org (Steuben County INGenWeb: town histories, stores, cemeteries)
- metzchristianchurch.org (the church's history book PDF)

**Online records to pull:**
- IHAPI photo IDs for Metz in each survey year (1930s to 1970s); the IGWS sells 600 dpi scans; the Indiana State Archives holds the paper prints.
- NARA M1126, Post Office site location reports for Metz (digitized in the National Archives Catalog): location sketches and postmaster names.
- NARA M841, postmaster appointments (who held the Metz office and when it closed).
- Indiana Highway Survey Commission, Map of Steuben County (1936), and the Steuben County rural delivery map (1910).
- Historical USGS topographic quads covering Metz (building squares, school and church symbols by edition).
- Steuben County Beacon parcel viewer: year built for every parcel in the old plat.
- Hoosier State Chronicles and newspaper archives: Metz items in the Steuben Republican and Angola Herald (school closing 1959, store and post office closings, fires, demolitions).

**Archives to contact or visit:**
- Steuben County Recorder: the Metz plat (1854 or 1855) and the dates of Goodale's, Ferrier's and Barcalow's additions.
- Steuben County Surveyor: legal drain records for Fish Creek and the Metz area.
- Carnegie Public Library of Steuben County (Angola): local history room, Morley 1955 atlas, Anspaugh 1997 "Old towns," newspaper microfilm, the 1970s Rockford plat books.
- Steuben County Historical Society: Metz photos, school records, the Mohawks.
- Indiana State Library: gazetteers 1884 to 1917, 1925 and 1932 county atlases, township trustee and school records.
- Indiana State Archives: school consolidation and reorganization records (1919 and 1959), aerial photo prints.
- Church records: Metz Christian Church; Indiana United Methodist archives at DePauw University for the United Brethren church (1861).
- Oral history: church members, the volunteer fire department, Metz school alumni.

## Part 10. Decisions before Session 0
1. Done: sociospatial reading first, across time and space; sociometabolic concepts only where they fit; "relict crossroads" approved (2026-12-20). Still to confirm: exhaustion ecology for the landscape only.
2. Academic version first, public version later (recommended, matching the STF series).
3. Done (Spencer, 2026-12-20): the STF engine shows the town in true scale in its local landscape, as 3D buildings on LiDAR terrain changing over time, and expands plate levels to larger scales where needed. The isometric style is kept for showcased buildings (mills, school, church, brick block) as cutaways.
4. Done (Spencer, 2026-12-20): the Ferrier mills graphic becomes the insets: the Pepper Mill cutaway for rendering A (about 1849) and the steam saw mill cutaway for rendering C (1880). The inset text uses the 1880 findings: Andrew Ferrier as builder (medium-high), the mill at the Fish Creek crossing on W. Ferrier land, and the grist mill drawn there in 1880.
5. Done (Spencer, Session 1 review): on screen, cite a source only when borrowing a concept from an author; no documented, reported or inferred legend, chips or tags.
6. Done (Spencer, Session 2 review): cite and write in Chicago style; no colons or semicolons on screen except to introduce a concept or join sentences or concepts. The Today caption says "a few dozen houses and outbuildings."
7. Done (Spencer, after Session 4): the method is the sociospatial perspective with sociometabolic perspectives; STF is a reference, not the framework, and its tokens are dropped; Metz is read as a palimpsest of a relict crossroads in an operational landscape of intensive agriculture and logistics corridors within a planetary fossil-energy regime; the town's economic function is not overstated, and the 2017 recycler in the school is a single family enterprise.
8. Done (Spencer, after Session 4): the established backbone (Gottdiener, Pred, Brenner and Katsikis, Brenner and Ghosh) stays first; food regimes, the agricultural treadmill and fossil capital are added, with the principles of sociometabolic regimes inside the sociometabolic reading (Part 3).
9. Done 2026-12-20: the eight citations checked online and two corrected. Open: decide whether to add the 2017 recycler's move from Angola to the crossroads as a sociospatial card (left out for now, per decision 7).
