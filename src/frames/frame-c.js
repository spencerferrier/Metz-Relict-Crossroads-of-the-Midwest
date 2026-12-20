// Rendering C: Metz in 1880, the crossroads at 1:400 on the LiDAR. Layout only; wording in text/<version>.json.
import { runFrame } from '../lib/stage.js';
import { buildPlateC } from '../scenes/metz-plate-c.js';

runFrame({
  textKey: 'frameC',
  build: buildPlateC,
  cam: { az: 6, el: 42, dist: 6.7, fov: 24, shiftY: 45 },
  interpTokens: [],
  labels: [
    { key: 'church', tokens: [], color: 'var(--ink)', facts: ['church_founded', 'church_members'], x: 56, y: 256 },
    { key: 'corner', tokens: [], color: 'var(--ink)', facts: ['hotel', 'post_office', 'postmaster_1885', 'hotel_1885'], x: 300, y: 256 },
    { key: 'plat', tokens: [], color: 'var(--ink)', facts: ['lots', 'plats', 'survey_date', 'surveyor', 'addition_dates', 'dwellings', 'house_symbols'], x: 544, y: 256 },
    { key: 'school', tokens: [], color: 'var(--ink)', facts: ['school_1880'], x: 806, y: 256 },
    { key: 'sawmill', tokens: ['E', 'M', 'D'], color: 'var(--in)', facts: ['sawmill', 'sawmill_operator', 'sawmill_hp', 'sawmill_output', 'steam_township'], x: 806, y: 690 },
  ],
});
