// التنقل بين الشاشات وربط الأحداث
const App = (() => {
  let pending = false, last = '';
  function where() {
    const h = decodeURIComponent(location.hash.slice(1)), i = h.indexOf('-');
    const route = i > 0 ? h.slice(0, i) : h, arg = i > 0 ? h.slice(i + 1) : '';
    if (Object.hasOwn(Staff.views, route)) return { route, arg, area: Staff, staff: true };
    if (Object.hasOwn(Customer.views, route)) return { route, arg, area: Customer };
    return { route: 'home', arg: '', area: Customer };
  }
  function chrome() {
    const w = where();
    $('#chrome-top').innerHTML = w.area.top(w.route);
    $('#chrome-bottom').innerHTML = w.staff ? '' : Customer.bottom(w.route);
    document.body.dataset.route = w.route;
    document.body.classList.toggle('staff', !!w.staff);
    document.body.classList.toggle('has-nav', !!$('.nav'));
  }
  // keep: نفس الشاشة بتتحدّث، فبنحافظ على مكان الصفحة والحقل المفتوح
  function render(keep) {
    const w = where(), a = document.activeElement, id = a && a.id, act = a && a.dataset && a.dataset.act ? { ...a.dataset } : null, y = scrollY;
    let caret = null; try { caret = a && a.selectionStart; } catch (e) { /* أنواع حقول مالهاش مؤشر */ }
    pending = false;
    // اللي اتكتب في الفورم ولسه ماتحفظش مايضيعش مع التحديث
    const dirty = keep === true ? [...document.querySelectorAll('#newp [id],#banner [id],#zones [id],#discount [id],#fee [id],#track [id],#login [id],#newstaff [id],#setup [id]')].filter((f) => (f.type === 'checkbox' ? f.checked !== f.defaultChecked : f.tagName === 'SELECT' ? true : f.value !== f.defaultValue)).map((f) => [f.id, f.type === 'checkbox' ? 'checked' : 'value', f.type === 'checkbox' ? f.checked : f.value]) : [];
    $('#view').innerHTML = w.area.views[w.route](w.arg);
    dirty.forEach(([i, k, v]) => { const f = document.getElementById(i); if (f) f[k] = v; });
    chrome();
    if (w.area.after) w.area.after(w.route);
    if (keep === true) {
      scrollTo(0, y);
      let el = id && id !== 'view' ? document.getElementById(id) : null;
      if (!el && act) el = [...document.querySelectorAll(`#view [data-act="${act.act}"]`)].find((b) => b.dataset.id === act.id && b.dataset.d === act.d);
      if (el) { el.focus({ preventScroll: true }); try { if (caret != null) el.setSelectionRange(caret, caret); } catch (e) { /* عادي */ } }
    }
  }
  const typing = () => { const a = document.activeElement; return a && $('#view').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'; };

  addEventListener('hashchange', () => {
    if (!Store.ready) { last = location.hash; return; }
    if (location.hash === last) return; last = location.hash;
    render(); scrollTo(0, 0); $('#view').focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'skip') { e.preventDefault(); $('#view').focus(); return; }
    const fn = Object.hasOwn(Staff.acts, act) ? Staff.acts[act] : Customer.acts[act];
    if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el); }
  });
  ['input', 'change'].forEach((t) => $('#view').addEventListener(t, (e) => where().area.input(e)));
  $('#view').addEventListener('submit', (e) => { e.preventDefault(); where().area.submit(e.target); });
  // تحديث جاي من تبويب تاني مايقطعش على حد بيكتب
  Store.on((src) => { if (!Store.ready) return; if (src === 'remote' && typing()) pending = true; else render(true); });
  $('#view').addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) render(true); }, 150));
  setInterval(() => document.querySelectorAll('[data-ago]').forEach((n) => { n.textContent = ago(Number(n.dataset.ago)); }), 30000);
  last = location.hash;
  async function start() {
    $('#view').innerHTML = '<div class="wrap"><div class="empty"><p>بنحمّل…</p></div></div>';
    if (await Store.boot()) { render(); return; }
    $('#view').innerHTML = '<div class="wrap"><div class="empty"><h2>مش قادرين نوصل للخدمة</h2><p>راجع الإنترنت وجرّب تاني، أو كلمنا على ' + HOTLINE + '</p><button class="btn" id="retry">جرّب تاني</button></div></div>';
    $('#retry').onclick = start;
  }
  start();
  return { render, chrome };
})();
