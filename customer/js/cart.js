/* =====================================================
   CART.JS — quantities, remove, totals, place order
   ===================================================== */
Customer.boot('cart', ['menu'], () => {
  $('#footer').innerHTML = Customer.footer();
  const root = $('#cart-root');
  let note = '';
  const use = {};   // dish id -> how many tokens the customer wants to spend on it

  /* keep token choices inside the rules: per-dish cap and the balance */
  function fixUse() {
    let left = Tokens.balance || 0;
    for (const i of Cart.items()) {
      const max = Math.min(tokenCap(i.price) * i.qty, left), n = Math.max(0, Math.min(use[i.id] || 0, max));
      if (n) use[i.id] = n; else delete use[i.id]; left -= n;
    }
    for (const id of Object.keys(use)) if (!Cart.qtyOf(id)) delete use[id];
  }
  const usedTotal = () => Object.values(use).reduce((a, b) => a + b, 0);

  function render() {
    fixUse();
    const items = Cart.items(), tk = usedTotal(), tkDisc = tk * TOKEN.value, t = calc(items, tkDisc), left = (Tokens.balance || 0) - tk;
    $('#cart-sub').textContent = items.length ? `Table ${Store.session().table} · ${Cart.count()} item${Cart.count() > 1 ? 's' : ''}` : '';
    if (!items.length) {
      root.innerHTML = `<div class="card empty"><i class="fa-solid fa-bag-shopping"></i><h3>Your cart is empty</h3><p>Add something delicious from the menu.</p>
        <a class="btn btn-primary" href="menu.html" style="margin-top:16px"><i class="fa-solid fa-utensils"></i> Browse menu</a></div>`;
      return;
    }
    root.innerHTML = `<div class="cart-layout">
      <div class="card">${items.map((i, k) => `
        <div class="cart-item" data-id="${i.id}" style="animation-delay:${k * 50}ms">
          <div class="thumb">${foodImg(i)}</div>
          <div><h4>${esc(i.name)}</h4><div class="muted small">${moneyShort(i.price)} each</div>
            <div class="small" style="margin-top:4px"><span class="veg-dot ${i.veg ? '' : 'non'}"></span></div>
            ${Tokens.balance > 0 && tokenCap(i.price) >= 1 ? `<div class="tk-line">🪙 Tokens:
              <div class="qty"><button data-tk="dec" aria-label="Fewer tokens"><i class="fa-solid fa-minus"></i></button><span>${use[i.id] || 0}</span><button data-tk="inc" aria-label="More tokens"><i class="fa-solid fa-plus"></i></button></div>
              ${use[i.id] ? `<span>− ${moneyShort(use[i.id] * TOKEN.value)}</span>` : `<span class="muted">max ${Math.min(tokenCap(i.price) * i.qty, Tokens.balance)}</span>`}</div>` : ''}</div>
          <div class="ctl"><div class="line-total">${moneyShort(i.price * i.qty)}</div>
            <div class="qty"><button data-act="dec" aria-label="Decrease"><i class="fa-solid fa-minus"></i></button><span>${i.qty}</span><button data-act="inc" aria-label="Increase"><i class="fa-solid fa-plus"></i></button></div>
            <button class="link-danger" data-act="rm"><i class="fa-regular fa-trash-can"></i> Remove</button></div>
        </div>`).join('')}
        <div style="padding:14px 16px;display:flex;justify-content:space-between;border-top:1px solid var(--line)">
          <a class="btn btn-ghost btn-sm" href="menu.html"><i class="fa-solid fa-plus"></i> Add more items</a>
          <button class="btn btn-ghost btn-sm" id="clear" style="color:var(--red)"><i class="fa-regular fa-trash-can"></i> Clear cart</button></div>
      </div>
      <aside class="card card-pad summary">
        <h3 style="margin-bottom:12px">Order Summary</h3>
        <div class="field" style="margin-bottom:12px"><label>Special instructions (optional)</label>
          <textarea class="textarea" id="note" maxlength="140" placeholder="Less spicy, no onion, etc.">${esc(note)}</textarea></div>
        <div class="token-box"><h4>🪙 Reward tokens</h4>${
          Tokens.balance === null ? `<p class="small muted" style="margin:0 0 8px">See your tokens and use them to get a discount.</p><button class="btn btn-outline btn-sm" id="tk-check">Check my tokens</button>`
          : Tokens.balance === 0 ? `<p class="small muted" style="margin:0">You have 0 tokens. Pay this bill at the counter and you will earn <b>${Math.floor(t.total / TOKEN.earnPerRs)}</b>!</p>`
          : `<p class="small" style="margin:0">You have <b>${Tokens.balance}</b> tokens (${left} left). Use the 🪙 buttons under a dish to pay less. 1 token = ₹${TOKEN.value}.</p>`}</div>
        <div class="sum-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
        ${tk ? `<div class="sum-row" style="color:#8a5a00"><span>Token discount (${tk})</span><span>− ${money(tkDisc)}</span></div>` : ''}
        <div class="sum-row"><span>GST (${TAX_RATE * 100}%)</span><span>${money(t.tax)}</span></div>
        <div class="sum-row total"><span>Grand Total</span><span>${money(t.total)}</span></div>
        <button class="btn btn-primary btn-lg btn-block" id="place" style="margin-top:16px"><i class="fa-solid fa-paper-plane"></i> Place Order</button>
        <p class="muted tiny text-center" style="margin-top:10px"><i class="fa-solid fa-lock"></i> Pay at the counter after your meal.<br>🪙 You will earn about ${Math.floor(t.total / TOKEN.earnPerRs)} tokens once you pay.</p>
      </aside></div>`;
  }

  root.addEventListener('input', e => { if (e.target.id === 'note') note = e.target.value; });
  root.addEventListener('click', e => {
    const tkBtn = e.target.closest('[data-tk]'), row0 = e.target.closest('.cart-item');
    if (tkBtn && row0) { const id = row0.dataset.id; use[id] = (use[id] || 0) + (tkBtn.dataset.tk === 'inc' ? 1 : -1); render(); return; }
    if (e.target.closest('#tk-check')) return Tokens.askPhone(render);
    const row = e.target.closest('.cart-item'), act = e.target.closest('[data-act]')?.dataset.act;
    if (row && act) {
      const id = row.dataset.id;
      if (act === 'inc') Cart.setQty(id, Cart.qtyOf(id) + 1);
      if (act === 'dec') Cart.setQty(id, Cart.qtyOf(id) - 1);
      if (act === 'rm') { Cart.remove(id); Toast.show('Item removed', 'info'); }
      render();
    }
    if (e.target.closest('#clear')) Modal.confirm({ title: 'Clear cart?', message: 'All items will be removed from your cart.', okText: 'Clear', danger: true }).then(ok => { if (ok) { Cart.clear(); render(); } });
    if (e.target.closest('#place')) placeOrder();
  });

  function askDetails(next) {
    const o = Modal.open({ title: 'Almost done — who is ordering?', size: 'sm', body: `<form id="who" novalidate>
      <div class="field"><label>Your name <span class="req">*</span></label><input class="input" name="name" autocomplete="name" placeholder="e.g. Purnima Yadav"><small class="err"></small></div>
      <div class="field"><label>Mobile number <span class="req">*</span></label><input class="input" name="phone" inputmode="numeric" maxlength="10" autocomplete="tel" placeholder="10-digit mobile number"><small class="err"></small></div>
      <button class="btn btn-primary btn-block">Continue &amp; place order</button></form>` });
    const form = $('#who', o); Form.clearOnInput(form);
    form.onsubmit = e => {
      e.preventDefault();
      const v = Form.validate(form, {
        name: v => !v ? 'Please enter your name' : v.length < 2 ? 'Name is too short' : !/^[A-Za-z .'-]+$/.test(v) ? 'Use letters only' : '',
        phone: v => !v ? 'Please enter your mobile number' : !isPhone(v) ? 'Enter a valid 10-digit mobile number' : ''
      });
      if (!v) return;
      const s2 = Store.session(); s2.customer = { name: v.name, phone: v.phone.replace(/\s/g, '') }; Store.setSession(s2);
      Modal.close(true);
      Tokens.refresh().then(() => { render(); next(); });   // balance of the number just entered (tokens chosen earlier are re-checked)
    };
  }

  let placing = false;
  async function placeOrder() {
    const items = Cart.items(); if (!items.length) return Toast.show('Your cart is empty', 'error');
    const s = Store.session(), cust = Customer.currentCustomer();
    if (!cust) return askDetails(placeOrder);   // direct-entry guests give name + phone only when ordering
    if (placing) return; placing = true;
    const btn = $('#place'); if (btn) btn.disabled = true;
    let order;
    try {
      // the server checks the menu and calculates prices + GST itself
      order = await API.post('/orders', { tableNumber: s.table, customer: cust, note: note.trim(), items: items.map(i => ({ id: i.id, qty: i.qty })), tokens: use });
    } catch (e) { placing = false; if (btn) btn.disabled = false; return Toast.show(e.message, 'error'); }
    const id = order.id;
    const s2 = Store.session(); s2.cart = []; s2.lastOrderId = id; Store.setSession(s2); Customer.updateBadge();
    Modal.open({ title: 'Order placed! 🎉', size: 'sm',
      body: `<div class="text-center"><div class="scan-frame done" style="width:110px;height:110px"><i class="fa-solid fa-circle-check" style="font-size:3.4rem"></i></div>
        <p class="muted">Your order ID</p><h2 style="color:var(--brand);margin:4px 0 8px">${id}</h2><p class="small muted">We're confirming it now. Track live status on the next screen.</p></div>`,
      footer: `<a class="btn btn-primary btn-block" href="orders.html?id=${id}">Track my order</a>`, onClose: () => location.href = 'orders.html?id=' + id });
  }
  render();
  Tokens.refresh().then(render);
});
