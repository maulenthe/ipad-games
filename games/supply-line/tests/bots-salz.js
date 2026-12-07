// Bot build lists for map 7 "Salzküste". Not a test file itself.
import { LAB_K } from './helpers.js';

// The map's lesson (probe „Säure frisst Panzer“, 06.12.): the Kohlental opening, then chain E – saltworks by the
// water, acid works, two acid sprayers (chain B comes along: campaign.startTech, QA-Spaß 07.12.) in front of the crossbows – before the rest of the Kohlental plan.
// Ernte 08.12. („Keine Welle ohne Wahl“): chain E after 12 orders (not 24) – the acid stands by wave 8, like a player
// who researches chain E around wave 5; the beetle columns of waves 8, 12 and 15 ask for it.
const BASE = LAB_K.filter((order) => order[0] !== 'research');
const ACID = [['research', 'chainE'], ['research', 'ammoEff'], ['research', 'doubleShift'],
  ['depot', 11, 10], ['depot', 14, 10], ['depot', 17, 10], ['depot', 19, 10], ['depot', 22, 10],
  ['saline', 24, 8], ['colliery', 17, 7], ['acidworks', 23, 11], ['acidSprayer', 22, 11], ['acidSprayer', 9, 6]];
export const ACID_S = [...BASE.slice(0, 12), ...ACID, ...BASE.slice(12)];
