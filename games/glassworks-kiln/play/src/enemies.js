import { INTENT_KIND, ROOM_TYPE, STATUS } from './config.js';

let nextEnemyUid = 1;

export const ENEMY_DEFS = Object.freeze({
  cinder_imp:{id:'cinder_imp',name:'Cinder Imp',maxHp:24,role:'regular',sprite:'cinder_imp',scale:0.9,patterns:[
    {kind:INTENT_KIND.ATTACK,value:7,hits:1,label:'Spark Bite'},
    {kind:INTENT_KIND.ATTACK,value:4,hits:2,label:'Ember Flurry'},
    {kind:INTENT_KIND.DEBUFF,value:2,status:STATUS.SCORCH,label:'Cinder Spit'},
  ]},
  slag_golem:{id:'slag_golem',name:'Slag Golem',maxHp:42,role:'regular',sprite:'slag_golem',scale:1.08,patterns:[
    {kind:INTENT_KIND.DEFEND,value:10,label:'Molten Crust'},
    {kind:INTENT_KIND.ATTACK,value:12,hits:1,label:'Slag Slam'},
    {kind:INTENT_KIND.ATTACK_DEFEND,value:8,ward:6,hits:1,label:'Kiln Guard'},
  ]},
  quartz_weaver:{id:'quartz_weaver',name:'Quartz Weaver',maxHp:32,role:'regular',sprite:'quartz_weaver',scale:0.96,patterns:[
    {kind:INTENT_KIND.DEFEND,value:10,targetAllies:true,label:'Glass Veil'},
    {kind:INTENT_KIND.ATTACK,value:9,hits:1,label:'Prism Needle'},
    {kind:INTENT_KIND.BUFF,value:2,status:STATUS.FURY,label:'Refract Fury'},
  ]},
  soot_alchemist:{id:'soot_alchemist',name:'Soot Alchemist',maxHp:34,role:'regular',sprite:'soot_alchemist',scale:0.98,patterns:[
    {kind:INTENT_KIND.DEBUFF,value:3,status:STATUS.SCORCH,label:'Ash Vial'},
    {kind:INTENT_KIND.ATTACK,value:10,hits:1,label:'Acid Flask'},
    {kind:INTENT_KIND.DEFEND,value:9,label:'Smoke Cloak'},
  ]},
  bellows_hound:{id:'bellows_hound',name:'Bellows Hound',maxHp:36,role:'regular',sprite:'bellows_hound',scale:1.0,patterns:[
    {kind:INTENT_KIND.ATTACK,value:6,hits:2,label:'Fang Snap'},
    {kind:INTENT_KIND.BUFF,value:2,status:STATUS.FURY,label:'Stoke Lungs'},
    {kind:INTENT_KIND.ATTACK,value:11,hits:1,label:'Furnace Lunge'},
  ]},
  glass_manta:{id:'glass_manta',name:'Glass Manta',maxHp:38,role:'regular',sprite:'glass_manta',scale:1.02,patterns:[
    {kind:INTENT_KIND.ATTACK,value:5,hits:2,label:'Razor Wings'},
    {kind:INTENT_KIND.DEFEND,value:12,label:'Mirror Glide'},
    {kind:INTENT_KIND.ATTACK,value:13,hits:1,label:'Shatter Dive'},
  ]},
  obsidian_knight:{id:'obsidian_knight',name:'Obsidian Furnace-Knight',maxHp:68,role:'elite',sprite:'obsidian_knight',scale:1.22,patterns:[
    {kind:INTENT_KIND.ATTACK,value:16,hits:1,label:'Magma Hammer'},
    {kind:INTENT_KIND.ATTACK_DEFEND,value:11,ward:10,hits:1,label:'Volcanic Bulwark'},
    {kind:INTENT_KIND.BUFF,value:3,status:STATUS.FURY,label:'Crucible Roar'},
    {kind:INTENT_KIND.ATTACK,value:9,hits:2,label:'Twin Smelt'},
  ]},
  prism_warden:{id:'prism_warden',name:'Prism Warden',maxHp:46,role:'elite',sprite:'prism_warden',scale:1.06,patterns:[
    {kind:INTENT_KIND.ATTACK,value:11,hits:1,label:'Cobalt Beam'},
    {kind:INTENT_KIND.DEFEND,value:12,targetAllies:true,label:'Facet Ward'},
    {kind:INTENT_KIND.DEBUFF,value:2,status:STATUS.CRACK,label:'Lens Fracture'},
  ]},
  grand_kiln_archon:{id:'grand_kiln_archon',name:'The Grand Kiln-Archon',maxHp:128,role:'boss',sprite:'grand_kiln_archon',scale:1.4,patterns:[
    {kind:INTENT_KIND.ATTACK,value:16,hits:1,label:'Crown Crucible'},
    {kind:INTENT_KIND.ATTACK,value:7,hits:3,label:'Cathedral Shards'},
    {kind:INTENT_KIND.DEFEND,value:16,ward:16,buffFury:2,label:'Vitreous Ascension'},
    {kind:INTENT_KIND.ATTACK_DEFEND,value:14,ward:10,hits:1,label:'Solar Anneal'},
  ]},
});

export function createEnemyInstance(enemyId, rowScale = 0, patternOffset = 0) {
  const def = ENEMY_DEFS[enemyId];
  if (!def) throw new Error(`Unknown enemy id: ${enemyId}`);
  const maxHp = def.maxHp + (def.role === 'boss' ? 0 : Math.floor(rowScale * 2.5));
  const enemy = {
    uid:`e${nextEnemyUid++}`,id:def.id,name:def.name,role:def.role,sprite:def.sprite,scale:def.scale,
    maxHp,hp:maxHp,ward:0,statuses:{},turnIndex:patternOffset%def.patterns.length,
    intent:null,hitFlash:0,recoil:0,shattered:false,
  };
  enemy.intent = computeNextIntent(enemy);
  return enemy;
}

export function computeNextIntent(enemy) {
  const pat = ENEMY_DEFS[enemy.id].patterns[enemy.turnIndex % ENEMY_DEFS[enemy.id].patterns.length];
  const fury = enemy.statuses[STATUS.FURY] || 0;
  const isAttack = pat.kind === INTENT_KIND.ATTACK || pat.kind === INTENT_KIND.ATTACK_DEFEND;
  return {
    kind:pat.kind,value:isAttack?pat.value+fury:pat.value,hits:pat.hits||1,
    ward:pat.ward||(pat.kind===INTENT_KIND.DEFEND?pat.value:0),
    status:pat.status||null,targetAllies:Boolean(pat.targetAllies),buffFury:pat.buffFury||0,label:pat.label,
  };
}

export function advanceEnemyIntent(enemy) {
  enemy.turnIndex += 1;
  enemy.intent = computeNextIntent(enemy);
  return enemy.intent;
}

const ENCOUNTER_POOLS = Object.freeze({
  early:[['cinder_imp','cinder_imp'],['slag_golem'],['cinder_imp','quartz_weaver']],
  mid:[['bellows_hound','soot_alchemist'],['slag_golem','quartz_weaver'],['glass_manta','cinder_imp']],
  late:[['glass_manta','quartz_weaver'],['bellows_hound','slag_golem'],['soot_alchemist','glass_manta']],
  elite:[['obsidian_knight','quartz_weaver'],['prism_warden','prism_warden']],
  boss:[['grand_kiln_archon']],
});

export function spawnEncounter(roomType, rowIndex, rng) {
  if (roomType === ROOM_TYPE.BOSS) return [createEnemyInstance('grand_kiln_archon', rowIndex, 0)];
  if (roomType === ROOM_TYPE.ELITE) {
    return rng.pick(ENCOUNTER_POOLS.elite).map((id,i)=>createEnemyInstance(id,Math.max(0,rowIndex-4),i));
  }
  const tier = rowIndex <= 2 ? 'early' : rowIndex <= 5 ? 'mid' : 'late';
  return rng.pick(ENCOUNTER_POOLS[tier]).map((id,i)=>createEnemyInstance(id,rowIndex,i));
}
