/* =====================================================
   DATA.JS — settings, constants and billing maths.
   All real data (menu, tables, orders, customers) now lives in the
   MySQL database and is fetched through the backend API (see api.js).
   Only the customer's own visit (table, cart, name/phone) is kept in the browser.
   ===================================================== */
const RESTAURANT = {
  name: 'FoodieHub',
  tagline: 'Fire-kissed flavours, served fresh at your table',
  address: '12, Assi Ghat Road, Varanasi, UP 221005',
  phone: '+91 98765 43210',
  email: 'hello@foodiehub.example',
  gstin: '09ABCDE1234F1Z5'
};
const TAX_RATE = 0.05; // 5% GST (the server calculates the real totals; this is for display in the cart)
/* Loyalty tokens — same numbers as backend/lib/util.js (the server is the one that really checks them) */
const TOKEN = { earnPerRs: 10, value: 2.5, maxPct: 25 };   // 1 token per Rs10 paid · 1 token = Rs2.5 · max 25% of a dish price
const tokenCap = price => Math.floor(price * TOKEN.maxPct / 100 / TOKEN.value);   // max tokens on ONE unit of a dish
const STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served'];
const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved', 'Cleaning'];
const TABLE_AREAS = ['Indoor', 'Outdoor', 'Family', 'VIP'];

/* Customer's visit: table, scan time, cart, name+phone, last order */
const Store = {
  session() {
    try { const v = localStorage.getItem('rqr_session'); if (v) return JSON.parse(v); } catch (e) {}
    return { table: null, scannedAt: null, cart: [], customer: null, lastOrderId: null };
  },
  setSession(v) { try { localStorage.setItem('rqr_session', JSON.stringify(v)); } catch (e) {} }
};

function calc(items, discount = 0) {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const taxable = Math.max(0, subtotal - discount);
  const tax = +(taxable * TAX_RATE).toFixed(2);
  return { subtotal, discount, tax, total: +(taxable + tax).toFixed(2) };
}
