// UI wiring for Itemized Bill Splitter. Each item has one checkbox per person; the split is redone on every change.
import { $, money, readForm, writeForm, onInput, kpis, table, rowEditor, ready } from './ui.js';
import { splitBill, SAMPLE } from './calc.js';

const form = $('#inputs');
let people = [];
let items = [];

// Items as flat rows for rowEditor: one checkbox column per person ("in:<name>").
const toRows = (names, list) => list.map((it) => ({
  name: it.name,
  price: it.price,
  ...Object.fromEntries(names.map((p) => ['in:' + p, it.who.includes(p)])),
}));
const fromRows = (names, rows) => rows.map((r) => ({
  name: r.name, price: r.price, who: names.filter((p) => r['in:' + p]),
}));

function build() {
  items = fromRows(people, toRows(people, items));
  rowEditor($('#items'), {
    columns: [
      { key: 'name', label: 'Item', type: 'text', placeholder: 'e.g. Caesar salad' },
      { key: 'price', label: 'Price ($)', type: 'number', min: 0 },
      ...people.map((p) => ({ key: 'in:' + p, label: 'Had: ' + p, type: 'checkbox' })),
    ],
    rows: toRows(people, items),
    blank: { name: '', price: 0, ...Object.fromEntries(people.map((p) => ['in:' + p, false])) },
    addLabel: '+ Add item',
    onChange: (rows) => { items = fromRows(people, rows); render(); },
  });
}

function render() {
  const v = readForm(form);
  const names = [...new Set(String(v.people || '').split(',').map((x) => x.trim()))].filter(Boolean);
  if (names.join('|') !== people.join('|')) { people = names; build(); }

  const r = splitBill({ items, people, discount: v.discount, taxPct: v.tax, tipPct: v.tip, tipOn: v.tipOn });
  kpis($('#kpis'), [
    { label: 'Bill total', value: money(r.total), tone: 'main' },
    { label: 'Tax', value: money(r.tax) },
    { label: 'Tip', value: money(r.tip) },
    { label: 'Discount', value: money(r.discount) },
  ]);
  $('#verdict').textContent = r.unassigned > 0
    ? `Items worth ${money(r.unassigned)} have nobody ticked, so they are left out of the split.`
    : `The shares below add up to the bill total of ${money(r.total)}, to the cent.`;

  table($('#table'), ['Person', 'Food', 'Discount', 'Tax', 'Tip', 'Total'],
    r.rows.map((x) => [x.name, money(x.food), money(x.discount), money(x.tax), money(x.tip), money(x.total)]),
    { num: [1, 2, 3, 4, 5] });

  $('#summary').textContent = [
    ...r.rows.map((x) => `${x.name}: ${money(x.total)} (food ${money(x.food)}, discount ${money(x.discount)}, tax ${money(x.tax)}, tip ${money(x.tip)})`),
    `Bill total: ${money(r.total)}`,
  ].join('\n');
}

function start(data) {
  people = data.people;
  items = data.items;
  writeForm(form, { people: people.join(', ') });
  build();
}

$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('#summary').textContent);
    $('#msg').textContent = 'Summary copied.';
  } catch {
    $('#msg').textContent = 'Select the summary text and copy it.';
  }
});

$('#reset').addEventListener('click', () => {
  writeForm(form, { discount: SAMPLE.discount, tax: SAMPLE.taxPct, tip: SAMPLE.tipPct, tipOn: SAMPLE.tipOn });
  start(SAMPLE);
  $('#msg').textContent = '';
  render();
});

onInput(form, render);
start(SAMPLE);
render();
ready();
