/* =====================================================
   API.JS — talks to the backend and keeps a small in-memory cache
   so the pages can keep using simple Store.menu(), Store.orders() ... reads.
   Writes always go through API calls.
   ===================================================== */
const API = {
  token: () => sessionStorage.getItem('rqr_admin_token'),
  async req(method, path, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const t = API.token();
    if (t && path.startsWith('/admin')) headers.Authorization = 'Bearer ' + t;
    let res;
    try { res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }); }
    catch (e) { throw new Error('Cannot reach the server. Is the backend running?'); }
    let data = null; try { data = await res.json(); } catch (e) {}
    if (res.status === 401 && path.startsWith('/admin') && path !== '/admin/login') {
      sessionStorage.removeItem('rqr_admin_token'); sessionStorage.removeItem('rqr_admin');
      location.replace('login.html'); throw new Error('Session expired — please log in again');
    }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ')');
    return data;
  },
  get: p => API.req('GET', p),
  post: (p, b) => API.req('POST', p, b === undefined ? {} : b),
  put: (p, b) => API.req('PUT', p, b),
  patch: (p, b) => API.req('PATCH', p, b === undefined ? {} : b),
  del: p => API.req('DELETE', p)
};

const Cache = { categories: [], menu: [], tables: [], customers: [], orders: [], myOrders: [] };
const Data = {
  async load(...names) {
    const paths = { categories: '/categories', menu: '/menu', tables: '/tables', customers: '/admin/customers', orders: '/admin/orders' };
    await Promise.all(names.map(async n => {
      if (n === 'mine') return Data.loadMine();
      Cache[n] = await API.get(paths[n]);
    }));
    if (names.includes('orders') && window.Admin && Admin.updateBadge) Admin.updateBadge();
  },
  /* the current customer's own orders (found by phone number) */
  async loadMine() {
    const c = Store.session().customer;
    Cache.myOrders = c ? await API.get('/my-orders?phone=' + encodeURIComponent(c.phone)) : [];
  }
};
Object.assign(Store, {
  categories: () => Cache.categories, menu: () => Cache.menu, tables: () => [...Cache.tables],
  customers: () => Cache.customers, orders: () => Cache.orders
});

/* shows a friendly error box instead of a blank page */
function showLoadError(e, target) {
  const el = target || document.querySelector('main') || document.body;
  el.insertAdjacentHTML('afterbegin', `<div class="card empty" style="margin-bottom:16px"><i class="fa-solid fa-plug-circle-xmark" style="color:var(--red)"></i><h3>Something went wrong</h3><p>${esc(e.message)}</p><button class="btn btn-outline" onclick="location.reload()" style="margin-top:12px">Try again</button></div>`);
}

/* ---------- loyalty tokens (balance is found by phone number) ---------- */
const Tokens = {
  balance: null,          // null = we do not know the phone yet
  phone() { const s = Store.session(); return (s.customer && s.customer.phone) || s.tokenPhone || null; },
  async refresh() {
    const p = this.phone(); if (!p) { this.balance = null; return; }
    try { this.balance = (await API.get('/tokens?phone=' + encodeURIComponent(p))).tokens; } catch (e) { this.balance = null; }
  },
  askPhone(done) {
    const o = Modal.open({ title: 'Check your tokens', size: 'sm', body: `<form id="tk" novalidate>
      <p class="muted small" style="margin-bottom:10px">Enter the mobile number you order with to see your reward tokens.</p>
      <div class="field"><label>Mobile number</label><input class="input" name="phone" inputmode="numeric" maxlength="10" placeholder="10-digit mobile number"><small class="err"></small></div>
      <button class="btn btn-primary btn-block">Show my tokens</button></form>` });
    const f = $('#tk', o); Form.clearOnInput(f);
    f.onsubmit = async e => { e.preventDefault();
      const v = Form.validate(f, { phone: v => isPhone(v) ? '' : 'Enter a valid 10-digit mobile number' }); if (!v) return;
      const s = Store.session(); s.tokenPhone = v.phone.replace(/\s/g, ''); Store.setSession(s);
      await Tokens.refresh(); Modal.close(true); done && done();
    };
  }
};
