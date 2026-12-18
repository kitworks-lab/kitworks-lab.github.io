// Glassworks: Kiln & Shard — Deterministic Screenshot Director & Playtest Presets

import { INTENT_KIND, ROOM_TYPE, STATUS } from './config.js';
import { createCardInstance } from './cards.js';
import { CombatEngine } from './combat.js';
import { createEnemyInstance } from './enemies.js';
import { createRelic } from './relics.js';
import { createRng } from './rng.js';

function buildMidRunDeck() {
  return [
    createCardInstance('blowpipe_strike'),
    createCardInstance('blowpipe_strike'),
    createCardInstance('blowpipe_strike'),
    createCardInstance('molten_pour'),
    createCardInstance('shatter_lance', true),
    createCardInstance('crucible_lash'),
    createCardInstance('anneal_ward'),
    createCardInstance('anneal_ward'),
    createCardInstance('anneal_ward'),
    createCardInstance('lead_glass_glaze'),
    createCardInstance('quench_cycle'),
    createCardInstance('prism_echo'),
    createCardInstance('echoing_bell'),
    createCardInstance('facet_cascade'),
  ];
}

export function applyShotPreset(shotName, ctx) {
  const { run, arena, setSelection, syncAll } = ctx;

  if (shotName === 'combat') {
    run.startNewRun(4092);
    run.floor = 6;
    run.heroHp = 58;
    run.florins = 94;
    run.deck = buildMidRunDeck();
    run.relics = [createRelic('brass_blowpipe'), createRelic('murano_prism'), createRelic('quench_tongs')];

    const knight = createEnemyInstance('obsidian_knight', 0, 0);
    knight.maxHp = 68;
    knight.hp = 42;
    knight.ward = 8;
    knight.statuses = { [STATUS.SCORCH]: 4, [STATUS.CRACK]: 2 };
    knight.intent = { kind: INTENT_KIND.ATTACK, value: 16, hits: 1, ward: 0, label: 'Magma Hammer' };

    const weaver = createEnemyInstance('quartz_weaver', 0, 0);
    weaver.maxHp = 32;
    weaver.hp = 24;
    weaver.ward = 0;
    weaver.statuses = {};
    weaver.intent = { kind: INTENT_KIND.DEFEND, value: 10, hits: 1, ward: 10, targetAllies: true, label: 'Glass Veil' };

    const combat = new CombatEngine({
      deck: run.deck,
      relics: run.relics,
      heroHp: 58,
      heroMaxHp: 72,
      enemies: [knight, weaver],
      rng: createRng(4092),
      roomType: ROOM_TYPE.ELITE,
    });
    combat.drainEvents();
    combat.heroHp = 58;
    combat.heroWard = 14;
    combat.heroStatuses = { [STATUS.GLAZE]: 2 };
    combat.heat = 4;
    combat.energy = 2;
    combat.maxEnergy = 3;
    combat.hand = [
      createCardInstance('molten_pour'),
      createCardInstance('shatter_lance', true),
      createCardInstance('anneal_ward'),
      createCardInstance('razor_shard'),
      createCardInstance('prism_echo'),
    ];
    combat.drawPile = buildMidRunDeck().slice(0, 8);
    combat.discardPile = buildMidRunDeck().slice(8, 13);
    combat.exhaustPile = [createCardInstance('razor_shard')];

    run.combat = combat;
    run.screen = 'combat';
    arena.bossBurst = null;
    arena.floaters = [];
    arena.particles = [];
    setSelection(1, 0);
    syncAll();

    arena.resize();
    const kPos = arena.getEnemyPosition(0, 2);
    // Float -18 SHATTER! cleanly in upper-left & fan sparks off Knight's left shoulder/shield edge
    arena.spawnFloater(kPos.x - 120, kPos.y - 102, '-18 SHATTER!', '#ffe26a', 1.24, true);
    arena.spawnBurst(kPos.x - 46, kPos.y - 62, 22, ['#ffe375', '#ff6e2b', '#66e3ff', '#f7efe0'], 185, true, Math.PI * 0.72, Math.PI * 1.48);
    return true;
  }

  if (shotName === 'map') {
    run.startNewRun(4092);
    run.heroHp = 62;
    run.florins = 94;
    run.deck = buildMidRunDeck();
    run.relics = [createRelic('brass_blowpipe'), createRelic('murano_prism'), createRelic('quench_tongs')];

    const rows = run.map.rows;
    const n0 = rows[0][0];
    const n1 = run.map.byId.get(n0.next[0]);
    const n2 = run.map.byId.get(n1.next[Math.min(1, n1.next.length - 1)]);
    const n3 = run.map.byId.get(n2.next[0]);
    const n4 = rows[4][1];
    n4.next = [rows[5][0].id, rows[5][1].id];
    rows[5][0].type = ROOM_TYPE.ELITE;
    rows[5][1].type = ROOM_TYPE.SHOP;
    if (!n3.next.includes(n4.id)) n3.next.push(n4.id);

    for (const node of [n0, n1, n2, n3, n4]) {
      node.visited = true;
      run.visitedIds.add(node.id);
    }
    run.currentNodeId = n4.id;
    run.floor = 5;
    run.screen = 'map';
    setSelection(-1, 0);
    syncAll();
    return true;
  }

  if (shotName === 'draft') {
    applyShotPreset('combat', ctx);
    run.floor = 6;
    run.heroHp = 61;
    run.florins = 132;
    run.deck = buildMidRunDeck();
    run.draft = {
      fromElite: true,
      florinsEarned: 38,
      relicEarned: createRelic('ashen_crucible'),
      cards: [
        createCardInstance('white_hot_crucible'),
        createCardInstance('murano_aegis'),
        createCardInstance('facet_cascade'),
      ],
    };
    run.screen = 'draft';
    arena.targeting = null;
    arena.floaters = [];
    arena.particles = [];
    setSelection(-1, 0);
    syncAll();
    return true;
  }

  if (shotName === 'victory') {
    run.startNewRun(4092);
    run.floor = 9;
    run.heroHp = 54;
    run.florins = 214;
    run.deck = [
      ...buildMidRunDeck(),
      createCardInstance('white_hot_crucible', true),
      createCardInstance('murano_aegis'),
      createCardInstance('shard_storm'),
      createCardInstance('resonant_lens'),
    ];
    run.relics = [
      createRelic('brass_blowpipe'),
      createRelic('murano_prism'),
      createRelic('quench_tongs'),
      createRelic('ashen_crucible'),
    ];
    run.stats = {
      turns: 26,
      cardsPlayed: 118,
      damageDealt: 642,
      peakCombo: 52,
      elitesSlain: 2,
      combatsWon: 6,
      bossSlain: 'GRAND KILN-ARCHON',
    };

    const boss = createEnemyInstance('grand_kiln_archon', 8, 0);
    boss.hp = 0;
    boss.shattered = true;
    const combat = new CombatEngine({
      deck: run.deck,
      relics: run.relics,
      heroHp: 54,
      heroMaxHp: 72,
      enemies: [boss],
      rng: createRng(4092),
      roomType: ROOM_TYPE.BOSS,
    });
    combat.drainEvents();
    combat.enemies[0].hp = 0;
    combat.phase = 'victory';
    combat.heroHp = 54;
    combat.heroWard = 18;
    combat.heat = 6;
    combat.energy = 1;
    combat.maxEnergy = 3;
    combat.hand = [
      createCardInstance('white_hot_crucible', true),
      createCardInstance('murano_aegis'),
      createCardInstance('razor_shard'),
      createCardInstance('prism_echo'),
    ];
    combat.drawPile = run.deck.slice(0, 6);
    combat.discardPile = run.deck.slice(6, 13);

    run.combat = combat;
    run.screen = 'victory';
    arena.targeting = null;
    arena.floaters = [];
    arena.particles = [];
    setSelection(-1, 0);
    syncAll();

    arena.resize();
    const bx = Math.round(arena.width * 0.75);
    const by = Math.round(arena.height * 0.65);
    arena.bossBurst = { x: bx, y: by, progress: 0.62, frozen: true };
    arena.spawnFloater(bx, Math.max(46, by - 168), '-34 SHATTER!', '#ffe26a', 1.46, true);
    arena.spawnBurst(bx, by - 64, 30, ['#ffe375', '#68e3ff', '#ff7b2e', '#d6a4ff', '#fff7e0'], 225, true);
    return true;
  }

  return false;
}
