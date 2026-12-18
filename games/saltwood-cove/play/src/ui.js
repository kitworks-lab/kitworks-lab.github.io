import { TIME_META, TIME_ORDER } from './config.js';
import { drawSpeciesFish } from './fish-art.js';
import { buyAndEquipGear, canBuyGear, computeGearStats, GEAR_CATALOG } from './gear.js';
import { getSpecies, SPECIES } from './species.js';
import { getSpot, SPOTS } from './spots.js';
import { countDiscoveredSpecies, getDaySummary, sellDayCatch, setSpotAndTime, setStatus, startNextDay } from './state.js';
import { resetFishingLine, spawnFishSchool } from './fishing.js';

export function createUiController(state, audio, onStateChanged) {
 const $ = (id) => document.getElementById(id);
 const el = {
  hudSpot: $('hud-spot'), hudTime: $('hud-time'), hudGear: $('hud-gear'),
  hudCatch: $('hud-catch'), hudDayWorth: $('hud-day-worth'), hudCoins: $('hud-coins'),
  btnSpots: $('btn-spots'), btnLedger: $('btn-ledger'), btnJournal: $('btn-journal'),
  btnSound: $('btn-sound'), btnStart: $('btn-start'),
  modalTitle: $('modal-title'), modalCatch: $('modal-catch'), modalLedger: $('modal-ledger'),
  modalSpots: $('modal-spots'), modalJournal: $('modal-journal'),
  catchRarity: $('catch-rarity'), catchName: $('catch-name'), catchLatin: $('catch-latin'),
  catchGrade: $('catch-grade'), catchRecord: $('catch-record'), catchPortrait: $('catch-portrait'),
  catchCm: $('catch-cm'), catchKg: $('catch-kg'), catchValue: $('catch-value'),
  catchNote: $('catch-note'), catchDayTally: $('catch-day-tally'),
  btnCatchContinue: $('btn-catch-continue'), btnCatchLedger: $('btn-catch-ledger'),
  shopPurse: $('shop-purse'), ledgerSummary: $('ledger-summary'), ledgerList: $('ledger-list'),
  btnSellAll: $('btn-sell-all'), btnNextDay: $('btn-next-day'), btnCloseLedger: $('btn-close-ledger'),
  shopList: $('shop-list'), shopTabs: Array.from(document.querySelectorAll('.shop-tab')),
  timePicker: $('time-picker'), spotGrid: $('spot-grid'), btnCloseSpots: $('btn-close-spots'),
  journalProgress: $('journal-progress'), journalGrid: $('journal-grid'), btnCloseJournal: $('btn-close-journal'),
 };
 function openModal(modalName) {
  state.activeModal = modalName;
  syncAll();
  if (onStateChanged) onStateChanged();
 }
 function closeModal() {
  if (state.activeModal === 'catch') state.fishing.phase = 'idle';
  state.activeModal = null;
  syncAll();
  if (onStateChanged) onStateChanged();
 }
 function toggleModal(modalName) {
  if (state.activeModal === modalName) closeModal();
  else openModal(modalName);
 }
 function syncHud() {
  const spot = getSpot(state.spotId);
  const tod = TIME_META[state.timeOfDay] || TIME_META.dawn;
  const stats = computeGearStats(state.equipped);
  const summary = getDaySummary(state);
  el.hudSpot.textContent = spot.name;
  el.hudTime.textContent = `Day ${state.day} · ${tod.label} ${tod.clock}`;
  el.hudGear.textContent = `${stats.rod.name} · ${stats.lure.name}`;
  el.hudCatch.innerHTML = `Catch: <strong>${summary.count}</strong>`;
  el.hudDayWorth.innerHTML = `Day: <strong>${summary.totalValue}g</strong>`;
  el.hudCoins.innerHTML = `Purse: <strong>${state.coins}g</strong>`;
  el.btnSound.textContent = state.muted ? 'Muted' : 'Sound';
 }
 function syncModalsVisibility() {
  el.modalTitle.classList.toggle('hidden', state.activeModal !== 'title');
  el.modalCatch.classList.toggle('hidden', state.activeModal !== 'catch');
  el.modalLedger.classList.toggle('hidden', state.activeModal !== 'ledger');
  el.modalSpots.classList.toggle('hidden', state.activeModal !== 'spots');
  el.modalJournal.classList.toggle('hidden', state.activeModal !== 'journal');
 }
 function renderCatchModal() {
  const rec = state.lastCatch;
  if (!rec) return;
  const summary = getDaySummary(state);
  el.catchRarity.textContent = `${rec.rarity.toUpperCase()} SPECIES · ${getSpot(rec.spotId).name.toUpperCase()}`;
  el.catchName.textContent = rec.name;
  el.catchLatin.textContent = rec.latin;
  el.catchGrade.textContent = rec.gradeLabel.toUpperCase();
  el.catchGrade.style.background = rec.gradeBadge;
  el.catchRecord.classList.toggle('hidden', !rec.isRecord);
  el.catchCm.textContent = `${rec.cm.toFixed(1)} cm`;
  el.catchKg.textContent = `${rec.kg.toFixed(2)} kg`;
  el.catchValue.textContent = `+${rec.value}g`;
  el.catchNote.textContent = `"${rec.note}"`;
  el.catchDayTally.textContent = `Day ${state.day} Catch: ${summary.count} ${summary.count === 1 ? 'fish' : 'fish'} · Today's Ledger Worth: ${summary.totalValue}g`;
  const pCtx = el.catchPortrait.getContext('2d');
  pCtx.clearRect(0, 0, el.catchPortrait.width, el.catchPortrait.height);
  pCtx.save();
  pCtx.fillStyle = 'rgba(255, 240, 200, 0.08)';
  pCtx.beginPath();
  pCtx.moveTo(110, 0); pCtx.lineTo(175, 0); pCtx.lineTo(240, 176); pCtx.lineTo(155, 176);
  pCtx.closePath();
  pCtx.fill();
  pCtx.restore();
  const scale = rec.speciesId === 'starlight_oarfish' || rec.speciesId === 'silver_cutlass' ? 2.35 : 2.75;
  drawSpeciesFish(pCtx, rec.speciesId, {
   x: el.catchPortrait.width * 0.52, y: el.catchPortrait.height * 0.52,
   scale, dir: 1, tailPhase: 0.4, portrait: true,
  });
 }
 function renderLedgerAndShop() {
  const summary = getDaySummary(state);
  el.shopPurse.textContent = `Purse: ${state.coins}g`;
  const bestText = summary.bestCatch
   ? `Best: ${summary.bestCatch.name} (${summary.bestCatch.cm.toFixed(1)}cm)`
   : 'No catches logged yet today';
  el.ledgerSummary.innerHTML = `<div><div class="eyebrow" style="color:#d9bc86">DAY ${state.day} HARBOR WORTH</div><div class="ledger-summary-worth">${summary.totalValue}g</div></div><div class="ledger-summary-meta"><div><strong>${summary.count}</strong> fish logged · <strong>${summary.unsoldCount}</strong> in creel</div><div>${bestText}</div></div>`;
  el.ledgerList.innerHTML = '';
  if (state.dayLedger.length === 0) {
   const empty = document.createElement('div');
   empty.className = 'ledger-empty';
   empty.textContent = "Your creel is empty. Cast into Saltwood Cove to weigh and log today's catch.";
   el.ledgerList.appendChild(empty);
  } else {
   for (const rec of state.dayLedger) {
    const row = document.createElement('div');
    row.className = `ledger-row${rec.sold ? ' sold' : ''}`;
    const thumb = document.createElement('canvas');
    thumb.className = 'ledger-thumb';
    thumb.width = 76; thumb.height = 38;
    drawSpeciesFish(thumb.getContext('2d'), rec.speciesId, { x: 40, y: 19, scale: 0.54, dir: 1, tailPhase: 0.3, portrait: true });
    const info = document.createElement('div');
    info.className = 'ledger-info';
    info.innerHTML = `<strong>${rec.name}</strong> <span class="species-tag">${rec.gradeLabel}</span><div class="ledger-sub">${rec.cm.toFixed(1)} cm · ${rec.kg.toFixed(2)} kg · ${getSpot(rec.spotId).name}</div>`;
    const price = document.createElement('div');
    price.className = 'ledger-price';
    price.textContent = rec.sold ? `SOLD (${rec.value}g)` : `+${rec.value}g`;
    row.append(thumb, info, price);
    el.ledgerList.appendChild(row);
   }
  }
  el.btnSellAll.textContent = summary.unsoldValue > 0 ? `SELL ALL CATCH (+${summary.unsoldValue}g)` : 'ALL CATCH SOLD';
  el.btnSellAll.disabled = summary.unsoldValue <= 0;
  el.btnNextDay.textContent = `REST & START DAY ${state.day + 1}`;
  for (const tabBtn of el.shopTabs) tabBtn.classList.toggle('active', tabBtn.dataset.tab === state.shopTab);
  const items = GEAR_CATALOG[state.shopTab] || [];
  const owned = state.ownedGear[state.shopTab] || [];
  const equippedId = state.equipped[state.shopTab];
  el.shopList.innerHTML = '';
  for (const item of items) {
   const isEquipped = equippedId === item.id;
   const isOwned = owned.includes(item.id);
   const affordable = canBuyGear(state, state.shopTab, item.id);
   const card = document.createElement('div');
   card.className = `shop-card${isEquipped ? ' equipped' : ''}`;
   let btnClass = 'is-buy', btnText = `BUY ${item.price}g`, disabled = !affordable;
   if (isEquipped) { btnClass = 'is-equipped'; btnText = 'EQUIPPED'; disabled = true; }
   else if (isOwned) { btnClass = 'is-owned'; btnText = 'EQUIP'; disabled = false; }
   card.innerHTML = `<div class="shop-card-top"><h3>${item.name}</h3><button class="shop-action-btn ${btnClass}" ${disabled ? 'disabled' : ''} type="button">${btnText}</button></div><p class="shop-desc">${item.summary}</p><div class="stat-bars">${renderBar('Range', item.bars.range)}${renderBar('Depth', item.bars.depth)}${renderBar('Drag', item.bars.drag)}${renderBar('Sens', item.bars.sensitivity)}</div>`;
   const actionBtn = card.querySelector('.shop-action-btn');
   if (!isEquipped) {
    actionBtn.addEventListener('click', () => {
     const res = buyAndEquipGear(state, state.shopTab, item.id);
     if (res.ok) {
      if (!res.equippedOnly && audio) audio.playCoin();
      setStatus(state, `Equipped ${item.name}.`, 'good', 2.2);
      syncAll();
     }
    });
   }
   el.shopList.appendChild(card);
  }
 }
 function renderBar(label, pct) {
  return `<div class="stat-row"><span>${label}</span><div class="stat-track"><div class="stat-fill" style="width:${pct}%"></div></div></div>`;
 }
 function renderSpotsModal() {
  el.timePicker.innerHTML = '';
  for (const tid of TIME_ORDER) {
   const meta = TIME_META[tid];
   const btn = document.createElement('button');
   btn.type = 'button';
   btn.className = `time-btn${state.timeOfDay === tid ? ' active' : ''}`;
   btn.innerHTML = `<strong>${meta.label} · ${meta.clock}</strong><span>${meta.subtitle}</span>`;
   btn.addEventListener('click', () => {
    setSpotAndTime(state, state.spotId, tid);
    resetFishingLine(state);
    spawnFishSchool(state);
    syncAll();
   });
   el.timePicker.appendChild(btn);
  }
  el.spotGrid.innerHTML = '';
  for (const spot of SPOTS) {
   const active = state.spotId === spot.id;
   const card = document.createElement('div');
   card.className = `spot-card${active ? ' active' : ''}`;
   const tags = spot.signatureSpecies.map((id) => `<span class="species-tag">${getSpecies(id).name}</span>`).join('');
   card.innerHTML = `<div class="spot-card-head"><h3>${spot.name}</h3><span class="spot-meta">Max ${spot.maxDepthM}m · Current ${Math.round(spot.currentStrength * 100)}%</span></div><p>${spot.description}</p><div class="species-tags">${tags}</div><div style="margin-top:6px"><button class="${active ? 'btn-secondary' : 'btn-primary'}" style="padding:6px 14px;font-size:12px" type="button">${active ? 'CURRENT SPOT — FISH HERE' : `TRAVEL TO ${spot.name.toUpperCase()}`}</button></div>`;
   card.querySelector('button').addEventListener('click', () => {
    setSpotAndTime(state, spot.id, state.timeOfDay);
    resetFishingLine(state);
    spawnFishSchool(state);
    setStatus(state, `Arrived at ${spot.name} (${TIME_META[state.timeOfDay].label}).`, 'good', 2.4);
    closeModal();
   });
   el.spotGrid.appendChild(card);
  }
 }
 function renderJournalModal() {
  const discovered = countDiscoveredSpecies(state);
  el.journalProgress.textContent = `${discovered} / ${SPECIES.length} Species Logged`;
  el.journalGrid.innerHTML = '';
  for (const sp of SPECIES) {
   const entry = state.journal[sp.id] || { caught: 0, bestCm: 0, bestKg: 0 };
   const known = entry.caught > 0;
   const card = document.createElement('div');
   card.className = 'journal-card';
   const cv = document.createElement('canvas');
   cv.width = 120; cv.height = 52;
   drawSpeciesFish(cv.getContext('2d'), sp.id, {
    x: 62, y: 26, scale: sp.id === 'starlight_oarfish' || sp.id === 'silver_cutlass' ? 0.68 : 0.78,
    dir: 1, tailPhase: 0.3, portrait: true, silhouette: !known,
   });
   const title = document.createElement('strong');
   title.textContent = known ? sp.name : `??? (${sp.rarity})`;
   const meta = document.createElement('div');
   meta.className = 'j-meta';
   const spotNames = sp.spots.map((s) => getSpot(s).name.split(' ')[0]).join(' / ');
   meta.textContent = known
    ? `Best: ${entry.bestCm.toFixed(1)}cm · ${entry.bestKg.toFixed(2)}kg (${entry.caught}x)`
    : `${spotNames} · ${sp.depthMin.toFixed(0)}–${sp.depthMax.toFixed(0)}m`;
   card.append(cv, title, meta);
   el.journalGrid.appendChild(card);
  }
 }
 function syncAll() {
  syncHud();
  syncModalsVisibility();
  if (state.activeModal === 'catch') renderCatchModal();
  if (state.activeModal === 'ledger') renderLedgerAndShop();
  if (state.activeModal === 'spots') renderSpotsModal();
  if (state.activeModal === 'journal') renderJournalModal();
 }
 el.btnStart.addEventListener('click', () => { if (audio) audio.unlock(); closeModal(); });
 el.btnSpots.addEventListener('click', () => toggleModal('spots'));
 el.btnLedger.addEventListener('click', () => toggleModal('ledger'));
 el.btnJournal.addEventListener('click', () => toggleModal('journal'));
 el.btnSound.addEventListener('click', () => {
  state.muted = !state.muted;
  if (audio) audio.setMuted(state.muted);
  syncHud();
 });
 el.btnCatchContinue.addEventListener('click', () => closeModal());
 el.btnCatchLedger.addEventListener('click', () => openModal('ledger'));
 el.btnCloseLedger.addEventListener('click', () => closeModal());
 el.btnCloseSpots.addEventListener('click', () => closeModal());
 el.btnCloseJournal.addEventListener('click', () => closeModal());
 el.btnSellAll.addEventListener('click', () => {
  const res = sellDayCatch(state);
  if (res.earned > 0) {
   if (audio) audio.playCoin();
   setStatus(state, `Sold ${res.count} fish for +${res.earned}g!`, 'good', 2.6);
   syncAll();
  }
 });
 el.btnNextDay.addEventListener('click', () => {
  startNextDay(state);
  resetFishingLine(state);
  spawnFishSchool(state);
  if (audio) audio.playCoin();
  closeModal();
 });
 for (const tabBtn of el.shopTabs) {
  tabBtn.addEventListener('click', () => {
   state.shopTab = tabBtn.dataset.tab;
   renderLedgerAndShop();
  });
 }
 return { syncAll, syncHud, openModal, closeModal, toggleModal };
}
