// Short codes used in the concatenated tracking code:  ORD-####-REF-PROD-SIZExQTY
//   ORD-0004-PY-RM-STDx50  = order #4, customer "Padada Youth...", product Ref Magnet, standard size, quantity 50
const words = s => String(s || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);

// Two letters from a name: initials of the first two words, or the first two letters of a single word
const abbr = name => {
  const w = words(name);
  if (!w.length) return 'XX';
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
};

// "4x8 ft" -> "4x8", "2x3 in" -> "2x3", empty -> "STD"
const sizeCode = size => String(size || '').replace(/\s*(ft|in|inch|inches|feet)\.?$/i, '').replace(/\s+/g, '') || 'STD';

const makeTrackCode = ({ id, customer, productCode, product, size, qty }) =>
  `ORD-${String(id).padStart(4, '0')}-${abbr(customer)}-${productCode || abbr(product)}-${sizeCode(size)}x${qty || 1}`;

module.exports = { abbr, makeTrackCode, sizeCode };
