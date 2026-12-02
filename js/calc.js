// Itemized bill split: each item goes to the people who had it, then discount, tax and tip are shared
// in proportion to each person's food. Everything is in whole cents, so the shares add up to the bill. No DOM.
import { splitCents } from './fin.js';

const toC = (x) => Math.round((Number(x) || 0) * 100);

/** Split a whole number of cents by weights. Largest-remainder rounding, so the parts sum exactly. */
function allocate(totalC, weights) {
  return splitCents(totalC / 100, weights).map(toC);
}

/**
 * items: [{ name, price, who: [names] }]. An item with nobody assigned is left out and reported.
 * discount: dollars off the food before tax. taxPct and tipPct are percents.
 * tipOn: 'pre' tips on food after discount, 'post' tips on food plus tax.
 * Returns each person's food, discount, tax, tip and total, plus bill totals. Dollars throughout.
 */
export function splitBill({ items = [], people = [], discount = 0, taxPct = 0, tipPct = 0, tipOn = 'pre' }) {
  const food = Object.create(null);
  for (const p of people) food[p] = 0;
  let unassignedC = 0;
  for (const it of items) {
    const price = Math.max(0, toC(it.price));
    const who = (it.who || []).filter((p) => p in food);
    if (!who.length) { unassignedC += price; continue; }
    allocate(price, who.map(() => 1)).forEach((c, i) => { food[who[i]] += c; });
  }

  const foodC = people.map((p) => food[p]);
  const S = foodC.reduce((s, c) => s + c, 0);
  const D = Math.min(Math.max(0, toC(discount)), S);
  const discPart = allocate(D, foodC);
  const netC = foodC.map((c, i) => c - discPart[i]);
  const N = S - D;
  const taxC = Math.round((N * Math.max(0, taxPct)) / 100);
  const tipC = Math.round(((tipOn === 'post' ? N + taxC : N) * Math.max(0, tipPct)) / 100);
  const tax = allocate(taxC, netC), tip = allocate(tipC, netC);

  const d = (c) => c / 100;
  return {
    rows: people.map((name, i) => ({
      name,
      food: d(foodC[i]),
      discount: d(discPart[i]),
      tax: d(tax[i]),
      tip: d(tip[i]),
      total: d(netC[i] + tax[i] + tip[i]),
    })),
    subtotal: d(S),
    discount: d(D),
    tax: d(taxC),
    tip: d(tipC),
    total: d(N + taxC + tipC),
    unassigned: d(unassignedC),
  };
}

/** Windsor dinner for four, Ontario HST at 13%. */
export const SAMPLE = {
  people: ['Priya', 'Tom', 'Aaliyah', 'Gord'],
  items: [
    { name: 'Caesar salad', price: 14.5, who: ['Priya'] },
    { name: 'Chicken souvlaki', price: 24.95, who: ['Tom'] },
    { name: 'Steak frites', price: 31, who: ['Aaliyah'] },
    { name: 'Pasta primavera', price: 22.75, who: ['Gord'] },
    { name: 'Nachos to share', price: 16, who: ['Priya', 'Tom', 'Aaliyah', 'Gord'] },
    { name: 'House red, two glasses', price: 19, who: ['Tom', 'Aaliyah'] },
    { name: 'Sparkling water', price: 6, who: ['Priya', 'Gord'] },
    { name: 'Tiramisu to share', price: 18, who: ['Tom', 'Aaliyah', 'Gord'] },
  ],
  discount: 5,
  taxPct: 13,
  tipPct: 18,
  tipOn: 'pre',
};
