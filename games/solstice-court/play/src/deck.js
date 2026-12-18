// Deck construction, Fisher-Yates shuffle, and draw/reshuffle helpers.

import { CARD_CATALOG, CARD_BY_ID } from './constants.js';

let instanceSeq = 1;

export function resetCardUidCounter() {
  instanceSeq = 1;
}

export function makeCardInstance(cardId, owner = 'player') {
  const tpl = CARD_BY_ID[cardId];
  if (!tpl) throw new Error(`Unknown card id: ${cardId}`);
  return {
    uid: `${owner}_${cardId}_${instanceSeq++}`,
    id: tpl.id,
    name: tpl.name,
    house: tpl.house,
    cost: tpl.cost,
    power: tpl.power,
    art: tpl.art,
    badge: tpl.badge,
    effect: { ...tpl.effect },
    owner,
  };
}

export function shuffle(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function buildDeck(owner, rng) {
  const cards = [];
  for (const tpl of CARD_CATALOG) {
    for (let i = 0; i < tpl.copies; i++) {
      cards.push(makeCardInstance(tpl.id, owner));
    }
  }
  return shuffle(cards, rng);
}

export function drawCards(deck, discard, hand, count, handMax, rng) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (hand.length >= handMax) break;
    if (deck.length === 0) {
      if (discard.length === 0) break;
      const recycled = shuffle(discard.splice(0, discard.length), rng);
      deck.push(...recycled);
    }
    const card = deck.pop();
    if (card) {
      hand.push(card);
      drawn.push(card);
    }
  }
  return drawn;
}
