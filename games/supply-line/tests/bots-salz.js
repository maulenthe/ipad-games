// Bot build lists for map 7 "Salzküste". Not a test file itself.
import { LAB_K } from './helpers.js';

// The map's lesson (probe „Säure frisst Panzer“, 06.12.): the Kohlental opening, then chain E – saltworks by the
// water, acid works, two acid sprayers (chain B comes along: campaign.startTech, QA-Spaß 07.12.) in front of the crossbows – before the rest of the Kohlental plan.
const BASE = LAB_K.filter((order) => order[0] !== 'research');
const ACID = [['research', 'chainE'], ['research', 'ammoEff'], ['research', 'doubleShift'],
  ['depot', 11, 10], ['depot', 14, 10], ['depot', 17, 10], ['depot', 19, 10], ['depot', 22, 10],
  ['saline', 24, 8], ['colliery', 17, 7], ['acidworks', 23, 11], ['acidSprayer', 22, 11], ['acidSprayer', 9, 6]];
export const ACID_S = [...BASE.slice(0, 24), ...ACID, ...BASE.slice(24)];
