import { ARCHETYPE, BALANCE, ROOM_TYPE, ZONE_BY_ROW } from './config.js';
import { createCardInstance, createStarterDeck, getCardDef, rollRewardCards, upgradeCard } from './cards.js';
import { CombatEngine } from './combat.js';
import { spawnEncounter } from './enemies.js';
import { generateFurnaceMap, getReachableNodes } from './map-gen.js';
import { createRelic, hasRelic, rollAvailableRelic } from './relics.js';
import { createRng } from './rng.js';

export const SHRINE_EVENTS=Object.freeze([
 {
  id:'prism_altar',title:'Altar of the Fractured Prism',
  subtitle:'A cathedral-glass reliquary hums with trapped white heat.',
  choices:[
   {id:'shatter_prism',title:'Shatter the Prism',desc:'Gain a Rare Crystal card. Lose 8 HP from flying glass.',tone:'risk'},
   {id:'gather_amber',title:'Gather Amber Dust',desc:'Gain +45 Florins and heal 6 HP.',tone:'safe'},
  ],
 },
 {
  id:'quench_fountain',title:'The Lead-Glass Cistern',
  subtitle:'Blue-tinted water shimmers over cooling bronze ingots.',
  choices:[
   {id:'temper_deck',title:'Dip Your Blowpipe',desc:'Upgrade a random card to + and gain +20 Florins.',tone:'forge'},
   {id:'drink_vapor',title:'Breathe Anneal Mist',desc:'Restore +18 HP and gain 1 Murano Aegis.',tone:'safe'},
  ],
 },
]);

export class GameRun{
 constructor(seed=4092){
  this.startNewRun(seed);this.screen='title';
 }
 startNewRun(seed=null){
  const chosen=seed??Math.floor(1000+Math.random()*8999);
  this.seed=chosen;this.rng=createRng(chosen);this.map=generateFurnaceMap(chosen);
  this.currentNodeId=null;this.visitedIds=new Set();this.floor=0;
  this.heroHp=BALANCE.heroMaxHp;this.heroMaxHp=BALANCE.heroMaxHp;this.florins=40;
  this.deck=createStarterDeck();this.relics=[createRelic('brass_blowpipe')];
  this.combat=null;this.draft=null;this.shop=null;this.shrine=null;this.restMode=null;
  this.stats={turns:0,cardsPlayed:0,damageDealt:0,peakCombo:0,elitesSlain:0,combatsWon:0,bossSlain:null};
  this.screen='map';return this;
 }
 get currentNode(){return this.currentNodeId?this.map.byId.get(this.currentNodeId):null;}
 get zoneName(){
  const idx=Math.max(0,Math.min(ZONE_BY_ROW.length-1,this.floor-1));
  return ZONE_BY_ROW[idx]||ZONE_BY_ROW[0];
 }
 getReachableNodeIds(){return getReachableNodes(this.map,this.currentNodeId);}
 getReachableNodes(){return this.getReachableNodeIds().map(id=>this.map.byId.get(id)).filter(Boolean);}
 getDeckComposition(){
  const mix={total:this.deck.length,forge:0,temper:0,crystal:0};
  for(const c of this.deck){
   const arch=getCardDef(c).archetype;
   if(arch===ARCHETYPE.FORGE)mix.forge+=1;
   else if(arch===ARCHETYPE.TEMPER)mix.temper+=1;
   else if(arch===ARCHETYPE.CRYSTAL)mix.crystal+=1;
  }
  return mix;
 }
 enterNode(nodeId){
  if(!this.getReachableNodeIds().includes(nodeId))return{ok:false,reason:'unreachable'};
  const node=this.map.byId.get(nodeId);
  if(!node)return{ok:false,reason:'missing'};
  this.currentNodeId=node.id;node.visited=true;this.visitedIds.add(node.id);this.floor=node.row+1;
  if(node.type===ROOM_TYPE.COMBAT||node.type===ROOM_TYPE.ELITE||node.type===ROOM_TYPE.BOSS){
   const enemies=spawnEncounter(node.type,node.row,this.rng.fork(`enc_${node.id}`));
   this.combat=new CombatEngine({deck:this.deck,relics:this.relics,heroHp:this.heroHp,heroMaxHp:this.heroMaxHp,enemies,rng:this.rng.fork(`cbt_${node.id}`),roomType:node.type});
   this.screen='combat';return{ok:true,screen:'combat'};
  }
  if(node.type===ROOM_TYPE.REST){this.restMode=null;this.screen='rest';return{ok:true,screen:'rest'};}
  if(node.type===ROOM_TYPE.SHOP){this.openShop(node.id);this.screen='shop';return{ok:true,screen:'shop'};}
  if(node.type===ROOM_TYPE.SHRINE){
   this.shrine={event:this.rng.fork(`shrine_${node.id}`).pick(SHRINE_EVENTS),resolved:false,outcomeText:''};
   this.screen='shrine';return{ok:true,screen:'shrine'};
  }
  return{ok:false,reason:'unknown_room'};
 }
 onCombatFinished(){
  if(!this.combat)return;
  this.heroHp=this.combat.heroHp;this.stats.turns+=this.combat.stats.turns;
  this.stats.cardsPlayed+=this.combat.stats.cardsPlayed;this.stats.damageDealt+=this.combat.stats.damageDealt;
  this.stats.peakCombo=Math.max(this.stats.peakCombo,this.combat.stats.peakTurnDamage);
  if(this.combat.phase==='defeat'){this.screen='defeat';return;}
  if(this.combat.phase==='victory'){
   this.stats.combatsWon+=1;const roomType=this.combat.roomType;
   let rewardFlorins=roomType===ROOM_TYPE.BOSS?BALANCE.bossFlorinsBase:roomType===ROOM_TYPE.ELITE?BALANCE.eliteFlorinsBase:BALANCE.combatFlorinsBase;
   if(hasRelic(this.relics,'florin_pouch'))rewardFlorins+=18;
   this.florins+=rewardFlorins;
   if(hasRelic(this.relics,'annealing_hearth'))this.heroHp=Math.min(this.heroMaxHp,this.heroHp+5);
   if(roomType===ROOM_TYPE.BOSS){this.stats.bossSlain='GRAND KILN-ARCHON';this.screen='victory';return;}
   let earnedRelic=null;
   if(roomType===ROOM_TYPE.ELITE){
    this.stats.elitesSlain+=1;
    earnedRelic=rollAvailableRelic(this.relics.map(r=>r.id),this.rng.fork(`relic_${this.floor}`));
    if(earnedRelic)this.relics.push(earnedRelic);
   }
   const cards=rollRewardCards(this.rng.fork(`draft_${this.floor}`),3,{preferRare:roomType===ROOM_TYPE.ELITE});
   this.draft={cards,florinsEarned:rewardFlorins,relicEarned:earnedRelic,fromElite:roomType===ROOM_TYPE.ELITE};
   this.screen='draft';
  }
 }
 pickDraftCard(index){
  if(this.screen!=='draft'||!this.draft)return false;
  const card=this.draft.cards[index];if(!card)return false;
  this.deck.push(card);this.draft=null;this.combat=null;this.screen='map';return true;
 }
 skipDraft(){
  if(this.screen!=='draft'||!this.draft)return false;
  this.florins+=BALANCE.skipDraftFlorins;this.draft=null;this.combat=null;this.screen='map';return true;
 }
 restHeal(){
  if(this.screen!=='rest')return false;
  this.heroHp=Math.min(this.heroMaxHp,this.heroHp+BALANCE.restHealAmount);this.restMode=null;this.screen='map';return true;
 }
 restUpgradeCard(cardUid){
  if(this.screen!=='rest')return false;
  const card=this.deck.find(c=>c.uid===cardUid);if(!card||card.upgraded)return false;
  upgradeCard(card);this.restMode=null;this.screen='map';return true;
 }
 openShop(salt){
  const shopRng=this.rng.fork(`shop_${salt}`);
  const cards=rollRewardCards(shopRng,3).map(card=>{
   const r=getCardDef(card).rarity;return{card,price:r==='rare'?68:r==='uncommon'?48:34,sold:false};
  });
  const relic=rollAvailableRelic(this.relics.map(r=>r.id),shopRng);
  this.shop={cards,relic:relic?{item:relic,price:75,sold:false}:null,removeCost:BALANCE.shopRemoveCost,removed:false,removingCard:false};
 }
 buyShopCard(index){
  if(this.screen!=='shop'||!this.shop)return false;
  const slot=this.shop.cards[index];if(!slot||slot.sold||this.florins<slot.price)return false;
  this.florins-=slot.price;slot.sold=true;this.deck.push(slot.card);return true;
 }
 buyShopRelic(){
  if(this.screen!=='shop'||!this.shop||!this.shop.relic)return false;
  const slot=this.shop.relic;if(slot.sold||this.florins<slot.price)return false;
  this.florins-=slot.price;slot.sold=true;this.relics.push(slot.item);return true;
 }
 removeShopCard(cardUid){
  if(this.screen!=='shop'||!this.shop||this.shop.removed)return false;
  if(this.florins<this.shop.removeCost||this.deck.length<=5)return false;
  const idx=this.deck.findIndex(c=>c.uid===cardUid);if(idx<0)return false;
  this.florins-=this.shop.removeCost;this.deck.splice(idx,1);this.shop.removed=true;this.shop.removingCard=false;return true;
 }
 leaveShop(){
  if(this.screen!=='shop')return false;this.shop=null;this.screen='map';return true;
 }
 resolveShrineChoice(choiceId){
  if(this.screen!=='shrine'||!this.shrine||this.shrine.resolved)return false;
  let outcome='';
  if(choiceId==='shatter_prism'){
   this.heroHp=Math.max(1,this.heroHp-8);this.deck.push(createCardInstance('shard_storm'));
   outcome='Gained Shard Storm (Rare Crystal) and took 8 glass-cut damage.';
  }else if(choiceId==='gather_amber'){
   this.florins+=45;this.heroHp=Math.min(this.heroMaxHp,this.heroHp+6);
   outcome='Collected +45 Florins and restored +6 HP.';
  }else if(choiceId==='temper_deck'){
   const upgradable=this.deck.filter(c=>!c.upgraded);
   if(upgradable.length>0){const chosen=this.rng.pick(upgradable);upgradeCard(chosen);outcome=`Upgraded ${getCardDef(chosen).name}+ and gained +20 Florins.`;}
   else outcome='All cards already tempered! Gained +20 Florins.';
   this.florins+=20;
  }else if(choiceId==='drink_vapor'){
   this.heroHp=Math.min(this.heroMaxHp,this.heroHp+18);this.deck.push(createCardInstance('murano_aegis'));
   outcome='Restored +18 HP and forged Murano Aegis into your deck.';
  }
  this.shrine.resolved=true;this.shrine.outcomeText=outcome;return true;
 }
 leaveShrine(){
  if(this.screen!=='shrine')return false;this.shrine=null;this.screen='map';return true;
 }
}
