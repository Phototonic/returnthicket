'use strict';

// Taking the train instead of the plane, where one goes the whole way. The trains are in trains.js.
// Nothing here needs a browser, so the tests can run it on its own.

const TRAINS = new Map(); // "LHR CDG", in the order of the alphabet, to the minutes and the km of track
for (const line of TRAIN_LIST.trim().split('\n')) {
  const [from, ...rest] = line.split(' ');
  for (let i = 0; i < rest.length; i += 3) {
    TRAINS.set(`${from} ${rest[i]}`, { minutes: +rest[i + 1], km: +rest[i + 2] });
  }
}

// kg of CO2 for one passenger, for every km.
const BRITISH = 0.03092; // all of its trains together, 2026, from the same file as the flights. Most places get this one
const CORRIDOR = 0.0143; // Boston to Washington, 0.023 kg a mile according to the US government's list for 2025
const AMERICAN = 0.0926; // all of Amtrak's other trains, 0.149 kg a mile, from the same list
const AUSTRALIAN = 0.0446; // 44 kg from Sydney to Brisbane, which is 987 km, if the train is full
const ON_THE_CORRIDOR = new Set(['BOS', 'PVD', 'HVN', 'JFK', 'PHL', 'BWI', 'IAD']);

// The quickest direct train between two cities, one way, or nothing. It also keeps quiet about trains that
// wouldn't save much, like the old diesels in America.
function trainBetween(from, to) {
  const train = TRAINS.get([from.code, to.code].sort().join(' '));
  if (!train) return null;
  const countries = [from.country.code, to.country.code];
  const isFull = countries.includes('AU'); // nobody publishes how full they really are
  let rate = BRITISH;
  if (isFull) rate = AUSTRALIAN;
  else if (countries.includes('US') || countries.includes('CA')) {
    rate = ON_THE_CORRIDOR.has(from.code) && ON_THE_CORRIDOR.has(to.code) ? CORRIDOR : AMERICAN;
  }
  const kg = train.km * rate;
  return kg < 0.75 * flightKg(distance(from, to)) ? { ...train, kg, isFull } : null;
}

// "50 minutes", "2½ hours", "11 hours"
function trainTime(minutes) {
  if (minutes < 58) return `${Math.round(minutes / 5) * 5} minutes`;
  const halves = Math.round(minutes / 30);
  const half = halves % 2 && minutes < 600 ? '½' : '';
  const hours = half ? Math.floor(halves / 2) : Math.round(minutes / 60);
  return `${hours}${half} ${hours == 1 && !half ? 'hour' : 'hours'}`;
}
