// Concatenated tracking codes that link Orders, Production, Print Queue and Delivery.
// Example: ORD-0042-RC-RM-2x3x50  (order id - customer initials - product code - size x quantity)
const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Initials of a name, e.g. "Rhea Cruz" -> RC, "Tarpaulin" -> TA
function initials(name, len = 2) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length === 1) return clean(words[0]).slice(0, len);
  return clean(words.slice(0, len).map(w => w[0]).join(''));
}

// Short product/service code, e.g. "Ref Magnets" -> RM
const abbr = (name, len = 2) => initials(name, len);

// Compact size for the code, e.g. "2x3 in" -> 2x3, "4 x 8 ft" -> 4x8
function sizeCode(size) {
  return String(size || '').toLowerCase().replace(/\s+/g, '')
    .replace(/(inches|inch|in|feet|foot|ft|cm|mm)\.?$/, '')
    .replace(/[^0-9a-z.]/g, '');
}

function makeTrackCode({ id, customer, productCode, product, size, qty }) {
  const order = 'ORD-' + String(id || 0).padStart(4, '0');
  const ref = clean(initials(customer)) || 'CU';
  const prod = clean(productCode) || clean(abbr(product)) || 'IT';
  const sz = sizeCode(size) || 'STD';
  const q = Math.max(0, Math.round(Number(qty) || 0));
  return `${order}-${ref}-${prod}-${sz}x${q}`.slice(0, 60);
}

module.exports = { initials, abbr, sizeCode, makeTrackCode };
