// Passenger wishes (HT-105): a group at a served city wants to reach another city before a deadline.
// Fulfilled = a bonus and a line of praise. Missed = no harm. Only in the free game.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { CITY, distanceKm } from './geo.js';
import { pushEvent, waitingTotal } from './state.js';
import { addWaiting, capacity } from './demand.js';
import { nextHop, routeBetween } from './network.js';
import { fare } from './flights.js';
import { money, span } from './format.js';

const W = CONFIG.wishes;

export function createWishes(day = 0) {
  return { list: [], nextDay: day + W.firstDay, nextId: 1, done: 0, missed: 0 };
}

function served(state, city) {
  return state.routes.some(route => (route.a === city || route.b === city)
    && state.planes.some(plane => plane.route === route.id));
}

function choose(state, list) {
  return list[Math.floor(random(state) * list.length)];
}

/** A new wish from a served city with room, preferably to a city without a direct route. Null if none fits. */
function newWish(state) {
  const wishes = state.wishes;
  const taken = new Set(wishes.list.map(wish => wish.from));
  const origins = state.unlocked.filter(id => !taken.has(id) && served(state, id)
    && capacity(id, state) - waitingTotal(state.airports[id]) >= W.minRoom);
  if (!origins.length) return null;
  const from = choose(state, origins);
  const others = state.unlocked.filter(id => id !== from && !state.airports[id].connection);
  const indirect = others.filter(id => !routeBetween(state, from, id));
  const to = choose(state, indirect.length ? indirect : others);
  if (!to) return null;
  const room = capacity(from, state) - waitingTotal(state.airports[from]);
  const n = Math.min(choose(state, W.sizes), Math.floor(room / 10) * 10);
  const group = Math.floor(random(state) * W.groups.length);
  const reward = n * fare(distanceKm(from, to), CONFIG.pricing.normal, state.profile) * W.rewardFactor;
  return { id: wishes.nextId++, from, to, n, arrived: 0, group, reward, due: state.lastDay + W.deadlineDays };
}

export function wishText(wish) {
  return `${wish.n} ${W.groups[wish.group].who} wollen von ${CITY[wish.from].name} nach ${CITY[wish.to].name}.`;
}

/** Daily: drop missed wishes, then maybe start a new one. */
export function updateWishes(state) {
  const wishes = state.wishes;
  if (!wishes || state.over) return;
  const day = state.lastDay;
  for (const wish of wishes.list) {
    if (day < wish.due) continue;
    wishes.missed += 1;
    pushEvent(state, `Wunsch verpasst: Die ${W.groups[wish.group].who} nehmen den Zug.`, wish.from, 'wish');
  }
  wishes.list = wishes.list.filter(wish => day < wish.due);
  if (day < wishes.nextDay || wishes.list.length >= W.max) return;
  const wish = newWish(state);
  if (!wish) return;
  wishes.list.push(wish);
  wishes.nextDay = day + W.everyDays;
  // Without a connection the group waits for a direct flight; the daily re-routing finds a new way.
  addWaiting(state.airports[wish.from], wish.to, nextHop(state, wish.from, wish.to) ?? wish.to, wish.n, day, false, wish.id);
  pushEvent(state, `${wishText(wish)} Frist ${span(W.deadlineDays)}, Lohn ${money(wish.reward)}.`, wish.from, 'wish');
}

export function wishById(state, id) {
  return state.wishes?.list.find(wish => wish.id === id) ?? null;
}

/** Passengers of a wish reached its destination. The last ones complete it. */
export function wishArrived(state, id, n) {
  const wish = wishById(state, id);
  if (!wish) return;
  wish.arrived += n;
  if (wish.arrived < wish.n) return;
  const wishes = state.wishes;
  wishes.list = wishes.list.filter(other => other !== wish);
  wishes.done += 1;
  state.cash += wish.reward;
  state.week.bonus = (state.week.bonus ?? 0) + wish.reward;
  pushEvent(state, `Wunsch erfüllt: +${money(wish.reward)}. ${W.groups[wish.group].praise}`, wish.to, 'bonus');
}

/** Wishes that start at a city, for its panel. */
export function wishesAt(state, city) {
  return state.wishes?.list.filter(wish => wish.from === city) ?? [];
}

/** Share of the remaining time, 1 → 0, for the deadline ring. */
export function wishTimeLeft(state, wish) {
  return Math.max(0, Math.min(1, (wish.due - state.day) / W.deadlineDays));
}
