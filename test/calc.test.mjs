import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitBill, SAMPLE } from '../js/calc.js';

const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const byName = (r) => Object.fromEntries(r.rows.map((x) => [x.name, x]));

// Spec: A has 30 of food, B has 20. Food is 50, tax 13% is 6.50, tip 15% of pre-tax food is 7.50.
// A's share is 60%: tax 3.90, tip 4.50, so A pays 30 + 3.90 + 4.50 = 38.40. B pays 20 + 2.60 + 3.00 = 25.60.
test('A 30, B 20, tax 13%, tip 15% before tax: A pays 38.40 and B pays 25.60', () => {
  const r = splitBill({
    items: [{ name: 'Striploin', price: 30, who: ['A'] }, { name: 'Pasta', price: 20, who: ['B'] }],
    people: ['A', 'B'], taxPct: 13, tipPct: 15, tipOn: 'pre',
  });
  near(byName(r).A.total, 38.40);
  near(byName(r).B.total, 25.60);
  near(r.total, 64.00);
});

// Hand check: 10 split three ways is 3.34 + 3.33 + 3.33 (first person takes the spare cent).
// Tax on 10 is 1.30 = 130 cents, split by 334 : 333 : 333 gives 43.42, 43.29, 43.29 in cents.
// Floors are 43, 43, 43, so one spare cent goes to the largest remainder, A: tax 0.44, 0.43, 0.43.
// Totals: A 3.78, B 3.76, C 3.76, which add to 11.30.
test('a shared item and its tax split to the cent: 3.78 + 3.76 + 3.76 = 11.30', () => {
  const r = splitBill({
    items: [{ name: 'Nachos', price: 10, who: ['A', 'B', 'C'] }],
    people: ['A', 'B', 'C'], taxPct: 13,
  });
  near(byName(r).A.food, 3.34, 1e-9);
  near(byName(r).A.tax, 0.44, 1e-9);
  near(byName(r).A.total, 3.78, 1e-9);
  near(byName(r).B.total, 3.76, 1e-9);
  near(byName(r).C.total, 3.76, 1e-9);
  near(r.rows.reduce((s, x) => s + x.total, 0), 11.30, 1e-9);
});

// Hand check (sample): food by person is Priya 21.50, Tom 44.45, Aaliyah 50.50, Gord 35.75 = 152.20.
// Discount 5 splits by food (71, 146, 166, 117 cents). Food after discount is 14720 cents.
// Tax 13% of 147.20 = 19.14. Tip 18% of 147.20 = 26.50 (before tax). Bill = 147.20 + 19.14 + 26.50 = 192.84.
// Totals: Priya 27.23, Tom 56.32, Aaliyah 63.98, Gord 45.31.
test('Windsor sample: bill is 192.84 and each person pays their hand-worked total', () => {
  const r = splitBill(SAMPLE);
  const b = byName(r);
  near(r.subtotal, 152.20, 1e-9);
  near(r.discount, 5, 1e-9);
  near(r.tax, 19.14, 1e-9);
  near(r.tip, 26.50, 1e-9);
  near(r.total, 192.84, 1e-9);
  near(b.Priya.total, 27.23, 1e-9);
  near(b.Tom.total, 56.32, 1e-9);
  near(b.Aaliyah.total, 63.98, 1e-9);
  near(b.Gord.total, 45.31, 1e-9);
  near(r.rows.reduce((s, x) => s + x.total, 0), 192.84, 1e-9);
});

test('an item nobody had is left out and reported', () => {
  const r = splitBill({ items: [{ name: 'Mystery', price: 8, who: [] }, { name: 'Soup', price: 10, who: ['A'] }], people: ['A'] });
  near(r.unassigned, 8, 1e-9);
  near(r.total, 10, 1e-9);
});

test('no items or people give zeros, never NaN', () => {
  const r = splitBill({});
  assert.deepEqual(r.rows, []);
  assert.equal(r.total, 0);
  assert.equal(r.tip, 0);
});
