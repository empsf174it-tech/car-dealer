/* ==========================================================================
   TVA Motors — trade-in estimator
   Live indicative valuation. The payment builder on this page is handled by
   the shared [data-emi] widget in interactive.js.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('trade-form');
  if (!form) return;

  const vehicleInput = document.getElementById('trade-vehicle');
  const yearInput = document.getElementById('trade-year');
  const mileageInput = document.getElementById('trade-mileage');

  const valueOut = document.getElementById('trade-value');
  const noteOut = document.getElementById('trade-note');

  const meters = {
    age: { bar: document.getElementById('trade-age-meter'), label: document.getElementById('trade-age-label') },
    miles: { bar: document.getElementById('trade-miles-meter'), label: document.getElementById('trade-miles-label') },
    cond: { bar: document.getElementById('trade-cond-meter'), label: document.getElementById('trade-cond-label') },
  };

  // Rough segment base values, so a Porsche does not estimate like a hatchback.
  const SEGMENTS = [
    { match: /(lamborghini|ferrari|mclaren|bentley|rolls)/i, base: 240000, label: 'Exotic' },
    { match: /(porsche|aston|maserati|r8|gt3|gt4)/i, base: 130000, label: 'Sports' },
    { match: /(amg|\bm[2-8]\b|rs[0-9]|\bs-?class\b|\bs5[0-9]{2}\b)/i, base: 110000, label: 'Performance' },
    { match: /(bmw|mercedes|audi|lexus|jaguar|land ?rover|volvo)/i, base: 72000, label: 'Premium' },
  ];

  let condition = 1;
  let history = 1.04;

  // Round to the nearest $100 — an estimate should not pretend to be exact.
  const money = (n) => '$' + (Math.round(n / 100) * 100).toLocaleString('en-US');

  function segmentFor(text) {
    for (const seg of SEGMENTS) {
      if (seg.match.test(text)) return seg;
    }
    return { base: 42000, label: 'Mainstream' };
  }

  function setMeter(key, pct, label) {
    const m = meters[key];
    if (!m) return;
    if (m.bar) m.bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if (m.label) m.label.textContent = label;
  }

  function recalc() {
    const name = (vehicleInput.value || '').trim();
    const year = parseInt(yearInput.value, 10);
    const mileage = parseInt(mileageInput.value, 10);

    const ready = name && !Number.isNaN(year) && !Number.isNaN(mileage) && mileage >= 0;
    if (!ready) {
      valueOut.textContent = 'Enter your details';
      noteOut.textContent = 'Fill in make, year and mileage to see a range.';
      ['age', 'miles', 'cond'].forEach((k) => setMeter(k, 0, '—'));
      return;
    }

    const segment = segmentFor(name);
    const thisYear = new Date().getFullYear();
    const age = Math.max(0, Math.min(30, thisYear - year));

    // Depreciation: steep early, flattening out. Floors at ~18% of base.
    const ageFactor = Math.max(0.18, Math.pow(0.87, age));
    // Mileage: penalty scaled to segment, capped so high-mile cars stay sane.
    const mileageFactor = Math.max(0.35, 1 - (mileage / 100000) * 0.42);

    const value = segment.base * ageFactor * mileageFactor * condition * history;
    const low = value * 0.93;
    const high = value * 1.07;

    valueOut.textContent = money(low) + ' – ' + money(high);
    noteOut.textContent =
      segment.label + ' segment · ' + (age === 0 ? 'current model year' : age + ' yr old') +
      ' · ' + mileage.toLocaleString('en-US') + ' mi';

    setMeter('age', ageFactor * 100, age === 0 ? 'New' : '−' + Math.round((1 - ageFactor) * 100) + '%');
    setMeter('miles', mileageFactor * 100, '−' + Math.round((1 - mileageFactor) * 100) + '%');

    const combined = condition * history;
    setMeter('cond', Math.min(100, (combined / 1.17) * 100),
      (combined >= 1 ? '+' : '−') + Math.round(Math.abs(1 - combined) * 100) + '%');
  }

  [vehicleInput, yearInput, mileageInput].forEach((el) => {
    if (el) el.addEventListener('input', recalc);
  });

  function chipGroup(attr, onPick) {
    const chips = Array.from(form.querySelectorAll('[' + attr + ']'));
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        onPick(parseFloat(chip.getAttribute(attr)));
        recalc();
      });
    });
  }

  chipGroup('data-trade-condition', (v) => { condition = v; });
  chipGroup('data-trade-history', (v) => { history = v; });

  recalc();
});
