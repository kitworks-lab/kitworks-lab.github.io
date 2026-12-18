import { ARCHETYPE, RARITY, TARGET } from './config.js';
import { shuffleDeterministic } from './rng.js';

let nextCardUid = 1;

export const CARD_DEFS = Object.freeze({
  blowpipe_strike:{id:'blowpipe_strike',name:'Blowpipe Strike',archetype:ARCHETYPE.FORGE,rarity:RARITY.STARTER,cost:1,target:TARGET.ENEMY,art:'blowpipe',tag:'HEAT +1',base:{dmg:6,heat:1},plus:{dmg:9,heat:1}},
  anneal_ward:{id:'anneal_ward',name:'Anneal Ward',archetype:ARCHETYPE.TEMPER,rarity:RARITY.STARTER,cost:1,target:TARGET.SELF,art:'ward_shield',tag:'WARD',base:{ward:6},plus:{ward:9}},
  molten_pour:{id:'molten_pour',name:'Molten Pour',archetype:ARCHETYPE.FORGE,rarity:RARITY.STARTER,cost:1,target:TARGET.ENEMY,art:'molten_pour',tag:'MOLTEN +DMG',base:{dmg:8,heat:2,moltenDmg:4},plus:{dmg:11,heat:2,moltenDmg:6}},
  lead_glass_glaze:{id:'lead_glass_glaze',name:'Lead-Glass Glaze',archetype:ARCHETYPE.TEMPER,rarity:RARITY.STARTER,cost:1,target:TARGET.SELF,art:'glaze_vase',tag:'GLAZE REFLECT',base:{ward:5,glaze:3},plus:{ward:7,glaze:4}},
  razor_shard:{id:'razor_shard',name:'Razor Shard',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.TOKEN,cost:0,target:TARGET.ENEMY,art:'razor_shard',tag:'EXHAUST',exhaust:true,base:{dmg:5,heat:1},plus:{dmg:8,heat:1}},
  crucible_lash:{id:'crucible_lash',name:'Crucible Lash',archetype:ARCHETYPE.FORGE,rarity:RARITY.COMMON,cost:1,target:TARGET.ENEMY,art:'crucible',tag:'SCORCH',base:{dmg:7,scorch:3,heat:1},plus:{dmg:10,scorch:4,heat:2}},
  white_hot_lance:{id:'white_hot_lance',name:'White-Hot Lance',archetype:ARCHETYPE.FORGE,rarity:RARITY.COMMON,cost:1,target:TARGET.ENEMY,art:'lance',tag:'MOLTEN CRACK',base:{dmg:9,heat:1,moltenCrack:2},plus:{dmg:12,heat:2,moltenCrack:3}},
  shatter_lance:{id:'shatter_lance',name:'Shatter Lance',archetype:ARCHETYPE.FORGE,rarity:RARITY.UNCOMMON,cost:2,target:TARGET.ENEMY,art:'shatter_star',tag:'SHATTER BURST',base:{dmg:12,shatterScorchMult:3,heat:1},plus:{dmg:16,shatterScorchMult:4,heat:1}},
  kiln_surge:{id:'kiln_surge',name:'Kiln Surge',archetype:ARCHETYPE.FORGE,rarity:RARITY.COMMON,cost:0,target:TARGET.SELF,art:'bellows',tag:'HEAT +3',base:{heat:3,moltenEnergy:1},plus:{heat:4,moltenEnergy:1,draw:1}},
  bellows_fan:{id:'bellows_fan',name:'Bellows Fan',archetype:ARCHETYPE.FORGE,rarity:RARITY.COMMON,cost:1,target:TARGET.ALL_ENEMIES,art:'flame_fan',tag:'ALL FOES',base:{dmg:6,scorch:2,heat:2},plus:{dmg:9,scorch:3,heat:2}},
  slag_eruption:{id:'slag_eruption',name:'Slag Eruption',archetype:ARCHETYPE.FORGE,rarity:RARITY.UNCOMMON,cost:2,target:TARGET.ALL_ENEMIES,art:'eruption',tag:'MOLTEN ×2',base:{dmg:10,heat:2,moltenRepeat:true},plus:{dmg:14,heat:2,moltenRepeat:true}},
  thermal_shock:{id:'thermal_shock',name:'Thermal Shock',archetype:ARCHETYPE.FORGE,rarity:RARITY.UNCOMMON,cost:1,target:TARGET.ENEMY,art:'thermal_crack',tag:'CRACK +2',base:{dmg:6,crack:2,scorch:2},plus:{dmg:9,crack:3,scorch:3}},
  white_hot_crucible:{id:'white_hot_crucible',name:'White-Hot Crucible',archetype:ARCHETYPE.FORGE,rarity:RARITY.RARE,cost:2,target:TARGET.ENEMY,art:'crown_crucible',tag:'MOLTEN BONUS',base:{dmg:14,scorch:4,heat:2,moltenDmg:10},plus:{dmg:18,scorch:5,heat:3,moltenDmg:14}},
  quench_cycle:{id:'quench_cycle',name:'Quench Cycle',archetype:ARCHETYPE.TEMPER,rarity:RARITY.COMMON,cost:1,target:TARGET.SELF,art:'quench_trough',tag:'DRAW +1',base:{ward:7,draw:1},plus:{ward:10,draw:1}},
  murano_aegis:{id:'murano_aegis',name:'Murano Aegis',archetype:ARCHETYPE.TEMPER,rarity:RARITY.RARE,cost:1,target:TARGET.SELF,art:'murano_aegis',tag:'GLAZE REFLECT',base:{ward:10,glaze:5},plus:{ward:14,glaze:7}},
  prism_mirror:{id:'prism_mirror',name:'Prism Mirror',archetype:ARCHETYPE.TEMPER,rarity:RARITY.UNCOMMON,cost:1,target:TARGET.ENEMY,art:'mirror_shield',tag:'WARD → DMG',base:{ward:6,dmgFromWard:true},plus:{ward:9,dmgFromWard:true}},
  kiln_draft:{id:'kiln_draft',name:'Kiln Draft',archetype:ARCHETYPE.TEMPER,rarity:RARITY.COMMON,cost:1,target:TARGET.SELF,art:'draft_vent',tag:'WARD + HEAT',base:{ward:8,heat:2},plus:{ward:11,heat:3}},
  tempered_shell:{id:'tempered_shell',name:'Tempered Shell',archetype:ARCHETYPE.TEMPER,rarity:RARITY.COMMON,cost:2,target:TARGET.SELF,art:'glass_dome',tag:'HEAVY WARD',base:{ward:15,glaze:2},plus:{ward:20,glaze:3}},
  cooling_bath:{id:'cooling_bath',name:'Cooling Bath',archetype:ARCHETYPE.TEMPER,rarity:RARITY.UNCOMMON,cost:0,target:TARGET.SELF,art:'water_basin',tag:'CONVERT HEAT',base:{spendHeatForWard:4,draw:1},plus:{spendHeatForWard:5,draw:2}},
  vitreous_bulwark:{id:'vitreous_bulwark',name:'Vitreous Bulwark',archetype:ARCHETYPE.TEMPER,rarity:RARITY.RARE,cost:2,target:TARGET.SELF,art:'cathedral_arch',tag:'WARD + SHARDS',base:{ward:14,glaze:4,addShards:1},plus:{ward:18,glaze:5,addShards:2}},
  facet_cascade:{id:'facet_cascade',name:'Facet Cascade',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.UNCOMMON,cost:1,target:TARGET.SELF,art:'prism_cascade',tag:'GEN 2 SHARDS',base:{addShards:2,ward:3},plus:{addShards:3,ward:5}},
  echoing_bell:{id:'echoing_bell',name:'Echoing Bell',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.COMMON,cost:1,target:TARGET.ENEMY,art:'glass_bell',tag:'CRACK + SHARD',base:{dmg:5,crack:2,addShards:1},plus:{dmg:8,crack:3,addShards:1}},
  prism_echo:{id:'prism_echo',name:'Prism Echo',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.COMMON,cost:1,target:TARGET.SELF,art:'prism_gem',tag:'DRAW + SHARD',base:{draw:2,addShards:1},plus:{draw:2,addShards:2}},
  glasswright_focus:{id:'glasswright_focus',name:'Glasswright Focus',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.UNCOMMON,cost:0,target:TARGET.SELF,art:'calipers',tag:'ENERGY +1',exhaust:true,base:{energy:1,draw:2},plus:{energy:2,draw:2}},
  shard_storm:{id:'shard_storm',name:'Shard Storm',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.RARE,cost:2,target:TARGET.ALL_ENEMIES,art:'shard_vortex',tag:'ALL + 2 SHARDS',base:{dmg:8,crack:1,addShards:2},plus:{dmg:12,crack:2,addShards:3}},
  resonant_lens:{id:'resonant_lens',name:'Resonant Lens',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.UNCOMMON,cost:1,target:TARGET.ENEMY,art:'lens',tag:'SHATTER CRACK',base:{dmg:7,shatterCrackMult:5,heat:1},plus:{dmg:10,shatterCrackMult:7,heat:1}},
  crystalline_vow:{id:'crystalline_vow',name:'Crystalline Vow',archetype:ARCHETYPE.CRYSTAL,rarity:RARITY.RARE,cost:1,target:TARGET.SELF,art:'crystal_chalice',tag:'GLAZE + SHARDS',base:{glaze:4,heat:2,addShards:2},plus:{glaze:6,heat:3,addShards:2}},
});

export const DRAFT_POOL_IDS = Object.freeze(
  Object.values(CARD_DEFS).filter(c=>c.rarity!==RARITY.STARTER&&c.rarity!==RARITY.TOKEN).map(c=>c.id)
);

export function createCardInstance(cardId, upgraded = false) {
  const def = CARD_DEFS[cardId];
  if (!def) throw new Error(`Unknown card id: ${cardId}`);
  return { uid: `c${nextCardUid++}`, id: def.id, upgraded: Boolean(upgraded), costMod: 0 };
}

export function getCardDef(cardOrId) {
  return CARD_DEFS[typeof cardOrId === 'string' ? cardOrId : cardOrId.id];
}

export function getCardSpec(card) {
  const def = getCardDef(card);
  return card.upgraded ? def.plus : def.base;
}

export function getCardCost(card) {
  return Math.max(0, getCardDef(card).cost + (card.costMod || 0));
}

export function getCardTitle(card) {
  const def = getCardDef(card);
  return card.upgraded ? `${def.name}+` : def.name;
}

export function upgradeCard(card) {
  if (card.upgraded) return false;
  card.upgraded = true;
  return true;
}

export function createStarterDeck() {
  return ['blowpipe_strike','blowpipe_strike','blowpipe_strike','blowpipe_strike','anneal_ward','anneal_ward','anneal_ward','anneal_ward','molten_pour','lead_glass_glaze'].map(id=>createCardInstance(id));
}

export function rollRewardCards(rng, count = 3, opts = {}) {
  const { preferRare = false, excludeIds = [] } = opts;
  const exclude = new Set(excludeIds);
  const pool = shuffleDeterministic(DRAFT_POOL_IDS.filter(id=>!exclude.has(id)), rng);
  const picked = [];
  const usedArchetypes = new Set();
  const rank = id => CARD_DEFS[id].rarity===RARITY.RARE?0:CARD_DEFS[id].rarity===RARITY.UNCOMMON?1:2;
  const ordered = preferRare ? pool.slice().sort((a,b)=>rank(a)-rank(b)) : pool;
  for (const id of ordered) {
    if (picked.length >= count) break;
    const arch = CARD_DEFS[id].archetype;
    if (!usedArchetypes.has(arch) || picked.length >= 2) { usedArchetypes.add(arch); picked.push(createCardInstance(id)); }
  }
  for (const id of ordered) {
    if (picked.length >= count) break;
    if (!picked.some(c=>c.id===id)) picked.push(createCardInstance(id));
  }
  return picked;
}

export function getCardEffectiveDesc(card, combatCtx = null) {
  const def = getCardDef(card), s = getCardSpec(card), parts = [];
  const mc = combatCtx && combatCtx.heat >= 3 ? ' active' : '';
  if (s.dmg) parts.push(`Deal <b>${s.dmg}</b> dmg${def.target===TARGET.ALL_ENEMIES?' to ALL':''}.`);
  if (s.dmgFromWard) parts.push(`Deal dmg equal to Ward${combatCtx?` (${combatCtx.heroWard})`:''}.`);
  if (s.ward) parts.push(`Gain <b>${s.ward}</b> Ward.`);
  if (s.spendHeatForWard) parts.push(`Spend Heat: <b>+${s.spendHeatForWard}</b> Ward each.`);
  if (s.glaze) parts.push(`Gain <b>${s.glaze}</b> Glaze.`);
  if (s.scorch) parts.push(`Apply <b>${s.scorch}</b> Scorch.`);
  if (s.crack) parts.push(`Apply <b>${s.crack}</b> Crack.`);
  if (s.shatterScorchMult) parts.push(`<b>SHATTER</b>: +<b>${s.shatterScorchMult}</b>× Scorch.`);
  if (s.shatterCrackMult) parts.push(`<b>SHATTER</b>: +<b>${s.shatterCrackMult}</b>× Crack.`);
  if (s.heat) parts.push(`Heat <b>+${s.heat}</b>.`);
  if (s.energy) parts.push(`Gain <b>+${s.energy}</b> Energy.`);
  if (s.draw) parts.push(`Draw <b>${s.draw}</b>.`);
  if (s.addShards) parts.push(`Add <b>${s.addShards}</b> Razor Shard${s.addShards>1?'s':''}.`);
  if (s.moltenDmg) parts.push(`<span class="kw-molten${mc}">Molten: +${s.moltenDmg} dmg.</span>`);
  if (s.moltenCrack) parts.push(`<span class="kw-molten${mc}">Molten: +${s.moltenCrack} Crack.</span>`);
  if (s.moltenEnergy) parts.push(`<span class="kw-molten${mc}">Molten: +${s.moltenEnergy} Energy.</span>`);
  if (s.moltenRepeat) parts.push(`<span class="kw-molten${mc}">Molten: Hit twice.</span>`);
  if (def.exhaust) parts.push('<span class="kw-exhaust">Exhaust.</span>');
  return parts.join(' ');
}
