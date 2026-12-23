// طبقة البيانات: قاعدة Supabase بتاعة التطبيق (منفصلة عن أي نظام تاني).
// المفتاح ده عام ومصمم يظهر في المتصفح. الحماية الفعلية في صلاحيات القاعدة (db/001_schema.sql).
const Store = (() => {
  const URL_ = 'https://iajdywnpebbiayenbnmm.supabase.co', KEY = 'sb_publishable_zn5H7M8u7h8aFgqnGdkUdw_pGybm9dd';
  const CART = 'ko-cart-v2', MENU = 'ko-menu-v3', DOMAIN = '@staff.khaledomar.invalid';
  // لو الشبكة علّقت النداء بنقطعه ونعيده. الإعادة للقراءة، وللطلبات اللي ليها مفتاح بيمنع التكرار بس.
  const SAFE = /\/rpc\/(place_order|phone_order|track_order|admin_stats)$/;
  async function steady(url, opt = {}) {
    const again = !opt.method || opt.method === 'GET' || SAFE.test(String(url)), waits = again ? [4000, 8000, 15000] : [25000];
    for (let i = 0; ; i++) {
      const c = new AbortController(), timer = setTimeout(() => c.abort(), waits[i]);
      try { return await fetch(url, { ...opt, signal: c.signal }); } catch (e) { if (i >= waits.length - 1) throw e; } finally { clearTimeout(timer); }
    }
  }
  const sb = supabase.createClient(URL_, KEY, { global: { fetch: steady } });
  const subs = new Set(), emit = (src) => subs.forEach((f) => f(src));
  const db = { fee: 0, samplePrices: true, accepting: false, banner: { on: false }, discount: { on: false, all: 0, cats: {}, until: null }, products: [], zones: [], closed: [], out: {}, orders: [] };
  const state = { ready: false, me: null, staff: [], stats: {}, tracked: {} };
  let cart, channel, seen = '';
  const readCart = () => { try { cart = JSON.parse(localStorage.getItem(CART)); } catch (e) { cart = null; } if (!cart) cart = { lines: {}, notes: {}, draft: {}, mine: [] }; };
  const saveCart = () => { try { localStorage.setItem(CART, JSON.stringify(cart)); } catch (e) { /* التخزين مقفول: السلة هتفضل لحد ما الصفحة تتقفل */ } };
  readCart();
  addEventListener('storage', (e) => { if (e.key === CART) { readCart(); emit('remote'); } });

  // رسايل القاعدة بالعربي بتظهر زي ما هي، وأي حاجة تانية رسالة عامة
  const say = (e) => toast(/[\u0600-\u06ff]/.test((e && e.message) || '') ? e.message : 'الاتصال فيه مشكلة، جرّب تاني');
  async function run(q) { try { const { data, error } = await q; if (error) { say(error); return { ok: false }; } return { ok: true, data }; } catch (e) { say(e); return { ok: false }; } }

  async function loadCatalog() {
    // لو الرد اتأخر ثانيتين بنبعت نداء تاني وناخد اللي يوصل الأول
    const ask = async () => { const { data, error } = await sb.rpc('catalog', {}, { get: true }); if (error) throw error; return data; };
    let timer; const first = ask(), second = new Promise((ok, no) => { timer = setTimeout(() => ask().then(ok, no), 2000); first.catch(() => { clearTimeout(timer); ask().then(ok, no); }); });
    const got = await Promise.any([first, second]); clearTimeout(timer);
    const { settings: s, products: p, zones, closed, out: o } = got, out = {};
    o.forEach((x) => { (out[x.branch_id] = out[x.branch_id] || []).push(x.product_id); });
    const next = { fee: Number(s.fee), samplePrices: s.sample_prices, accepting: s.accepting, banner: s.banner, discount: s.discount, products: p.map(({ active, sort, ...x }) => ({ ...x, price: Number(x.price), now: Number(x.now), on: active })), zones: zones.map((z) => ({ ...z, fee: Number(z.fee) })), closed, out };
    const changed = Object.keys(next).some((k) => JSON.stringify(next[k]) !== JSON.stringify(db[k]));
    Object.assign(db, next); try { localStorage.setItem(MENU, JSON.stringify(next)); } catch (e) { /* عادي */ } return changed;
  }
  const order = (r) => ({ id: r.id, created: Date.parse(r.created_at), src: r.src, mode: r.mode, name: r.name || '', phone: r.phone || '', address: r.address || '', zone: r.zone || '', branch: r.branch_id || '', status: r.status, reason: r.reason || '', items: r.items, fee: Number(r.fee), total: Number(r.total), log: r.log.map((l) => ({ s: l.s, t: Date.parse(l.t) })) });
  function merge(rows) { rows.forEach((r) => { if (r.updated_at > seen) seen = r.updated_at; const o = order(r), i = db.orders.findIndex((x) => x.id === o.id); if (i < 0) db.orders.push(o); else db.orders[i] = o; }); }

  // المفتوح كله، واللي خلص من أول امبارح
  async function loadOrders() {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - 1);
    const [a, b] = await Promise.all([run(sb.from('orders').select('*').not('status', 'in', '(done,cancelled)').order('id', { ascending: false }).limit(1000)), run(sb.from('orders').select('*').in('status', ['done', 'cancelled']).gte('created_at', day.toISOString()).order('id', { ascending: false }).limit(1000))]);
    if (a.ok && b.ok) { db.orders = []; merge([...a.data, ...b.data]); }
  }
  function listen() {
    if (channel) sb.removeChannel(channel);
    channel = sb.channel('orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => sync()).subscribe();
  }
  // بنسأل عن اللي اتغير بس. بيشتغل مع التحديث اللحظي، وكل دقيقة لو الاتصال اللحظي وقع.
  let busy = false, more = false;
  async function sync() {
    if (!state.me) return; if (busy) { more = true; return; } busy = true;
    const { data, error } = await sb.from('orders').select('*').gte('updated_at', seen || new Date(Date.now() - 864e5).toISOString()).order('updated_at').limit(500);
    busy = false;
    if (!error && data) { const before = JSON.stringify(db.orders); merge(data); if (JSON.stringify(db.orders) !== before) { state.stats = {}; emit('remote'); } }
    if (more) { more = false; sync(); }
  }
  async function enter() {
    const { data: { session } } = await sb.auth.getSession(); state.me = null; db.orders = []; state.staff = []; state.stats = {}; seen = '';
    if (!session) return false;
    const r = await run(sb.from('staff').select('*').eq('user_id', session.user.id).maybeSingle());
    if (!r.ok || !r.data || !r.data.active) return false;
    state.me = { id: r.data.user_id, name: r.data.name, role: r.data.role, branch: r.data.branch_id };
    await loadOrders(); listen(); return true;
  }
  async function boot() {
    let old = null; try { old = JSON.parse(localStorage.getItem(MENU)); } catch (e) { /* أول زيارة */ }
    const fresh = loadCatalog();
    if (old && Array.isArray(old.products) && old.products.length) { Object.assign(db, old); fresh.then((c) => c && emit('remote'), () => { /* التحديث الدوري هيجرب تاني */ }); }
    else { try { await fresh; } catch (e) { return false; } }
    await enter(); state.ready = true;
    refreshMine().then(() => cart.mine.length && emit('remote')); return true;
  }
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && state.me) { state.me = null; db.orders = []; if (channel) { sb.removeChannel(channel); channel = null; } emit('local'); } });

  async function track(id, phone) {
    const { data, error } = await sb.rpc('track_order', { p_id: id, p_phone: phone });
    if (error) throw error;
    if (data) state.tracked[id] = order({ ...data, phone }); return data ? state.tracked[id] : null;
  }
  const openMine = () => cart.mine.slice(-5).filter((m) => { const o = state.tracked[m.id]; return !o || !['done', 'cancelled'].includes(o.status); });
  async function refreshMine() { await Promise.all(openMine().map((m) => track(m.id, m.phone).catch(() => null))); }

  const EVERY = 20000; let tick = 0;
  setInterval(async () => {
    if (!state.ready || document.hidden) return; tick++;
    const before = JSON.stringify(state.tracked); await refreshMine();
    let changed = JSON.stringify(state.tracked) !== before;
    if (tick % 3 === 0) { sync(); try { changed = (await loadCatalog()) || changed; } catch (e) { /* هنجرب المرة الجاية */ } }
    if (changed) emit('remote');
  }, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.ready) sync(); });

  // نفس الطلب لو اتبعت مرتين (نت بطيء) بيتسجل مرة واحدة
  const keyFor = (slot, p) => { const sig = JSON.stringify(p); if (!cart[slot] || cart[slot].sig !== sig) { cart[slot] = { sig, key: crypto.randomUUID() }; saveCart(); } return cart[slot].key; };
  async function place(p) {
    const r = await run(sb.rpc('place_order', { p, p_key: keyFor('sendApp', p) }));
    if (!r.ok) { try { await loadCatalog(); } catch (e) { /* عادي */ } return null; }
    delete cart.sendApp; cart.mine.push({ id: r.data.id, phone: r.data.phone }); cart.mine = cart.mine.slice(-20); saveCart();
    try { await track(r.data.id, r.data.phone); } catch (e) { /* هيتحمّل في التحديث الجاي */ }
    return r.data;
  }
  async function phoneOrder(p) { const r = await run(sb.rpc('phone_order', { p, p_key: keyFor('sendPhone', p) })); if (!r.ok) return null; delete cart.sendPhone; saveCart(); await sync(); return r.data; }
  async function move(id, from, to, extra = {}) { const r = await run(sb.rpc('move_order', { p_id: id, p_from: from, p_to: to, p_branch: extra.branch || null, p_reason: extra.reason || '' })); await sync(); return r.ok ? r.data : null; }

  // أي تعديل من الإدارة أو الفرع: يتبعت، وبعدها نقرا الموجود فعلًا في القاعدة
  async function edit(q) { const r = await run(q); const ok = r.ok && (!Array.isArray(r.data) || r.data.length > 0); if (r.ok && !ok) toast('التعديل ماتحفظش، صلاحيتك ماتسمحش'); try { await loadCatalog(); } catch (e) { /* عادي */ } emit('local'); return ok; }
  const COL = { on: 'active' };
  const setProduct = (id, k, v) => edit(sb.from('products').update({ [COL[k] || k]: v }).eq('id', id).select('id'));
  const addProduct = (p) => edit(sb.from('products').insert(p));
  // الصورة بتتصغّر على جهاز الإدارة قبل الرفع عشان التطبيق يفضل خفيف
  async function setPhoto(id, file) {
    let blob = null;
    try {
      const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      for (const q of [0.85, 0.7, 0.5]) { blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); if (blob && blob.size <= 1000000) break; }
    } catch (e) { blob = null; }
    if (!blob) { toast('الملف ده مش صورة نقدر نفتحها. جرّب JPG أو PNG'); return false; }
    const name = crypto.randomUUID() + '.jpg', up = await run(sb.storage.from('products').upload(name, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
    return up.ok && setProduct(id, 'photo', name);
  }
  const setSettings = (p) => edit(sb.from('settings').update(p).eq('id', 1).select('id'));
  const setZone = (id, p) => edit(sb.from('zones').update(p).eq('id', id).select('id'));
  const saveZones = (rows) => edit(sb.from('zones').upsert(rows, { onConflict: 'name' }));
  const setClosed = (id, v) => edit(sb.from('branches').update({ closed: v }).eq('id', id).select('id'));
  const setOut = (b, p, v) => edit(v ? sb.from('branch_out').insert({ branch_id: b, product_id: p }) : sb.from('branch_out').delete().eq('branch_id', b).eq('product_id', p).select('product_id'));

  async function login(user, password) {
    const u = user.trim().toLowerCase(), { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + DOMAIN, password });
    if (error) return error.status === 400 ? 'اسم الدخول أو كلمة السر غلط' : 'الدخول ماتمش، جرّب تاني بعد شوية';
    if (await enter()) return ''; await sb.auth.signOut({ scope: 'local' }); return 'الحساب ده مالوش صلاحية، أو متوقف. كلم الإدارة.';
  }
  async function logout() { state.me = null; db.orders = []; if (channel) { sb.removeChannel(channel); channel = null; } await sb.auth.signOut({ scope: 'local' }); emit('local'); }
  async function loadStaff() { const r = await run(sb.from('staff').select('user_id,username,name,role,branch_id,active').order('created_at')); if (r.ok) { state.staff = r.data; emit('remote'); } }
  async function staffAdmin(body) {
    const { error } = await sb.functions.invoke('staff-admin', { body });
    if (error) { let m = ''; try { m = (await error.context.json()).error; } catch (e) { /* مفيش رد مفهوم */ } return m || 'الاتصال فيه مشكلة، جرّب تاني'; }
    await loadStaff(); return '';
  }
  // أول حساب إدارة، برابط بيشتغل مرة واحدة
  async function firstAdmin(body) {
    const { error } = await sb.functions.invoke('first-admin', { body });
    if (!error) return { ok: true };
    let m = ''; try { m = (await error.context.json()).error; } catch (e) { /* مفيش رد مفهوم */ }
    return { ok: false, dead: !!m && error.context.status === 403, error: m || 'الاتصال فيه مشكلة، جرّب تاني' };
  }
  async function loadStats(range) {
    const d = new Date(); d.setHours(0, 0, 0, 0); if (range === 'week') d.setDate(d.getDate() - 6);
    state.stats[range] = state.stats[range] || 'loading'; const r = await run(sb.rpc('admin_stats', { p_from: d.toISOString() }));
    state.stats[range] = r.ok ? r.data : 'error'; emit('remote');
  }
  // طلب قديم مش متحمّل: ندوّر عليه في القاعدة برقمه أو بالموبايل
  async function lookup(q) { if (!/^\d{4,}$/.test(q)) return; const r = await run(q.length === 11 && q[0] === '0' ? sb.from('orders').select('*').eq('phone', q).order('id', { ascending: false }).limit(30) : sb.from('orders').select('*').eq('id', q)); if (r.ok && r.data.length) { const s = seen; merge(r.data); seen = s; } }

  const product = (id) => db.products.find((p) => p.id === id);
  const branchOnly = (p) => (CATS.find((c) => c.id === p.cat) || {}).order === 'branch';
  return {
    db, get cart() { return cart; }, get ready() { return state.ready; }, get me() { return state.me; }, get staff() { return state.staff; }, get stats() { return state.stats; },
    on: (f) => subs.add(f), boot, saveCart, product, branchOnly, track, place, phoneOrder, move, setProduct, setPhoto, photos: URL_ + '/storage/v1/object/public/products/', addProduct, setSettings, setZone, saveZones, setClosed, setOut, login, logout, loadStaff, staffAdmin, firstAdmin, loadStats, lookup,
    branch: (id) => BRANCHES.find((b) => b.id === id),
    lines: () => Object.keys(cart.lines).map((id) => ({ p: product(id), qty: byKilo(product(id)) ? cart.lines[id] : Math.ceil(cart.lines[id]), note: cart.notes[id] || '' })).filter((l) => l.p && l.p.on && !branchOnly(l.p)),
    total: (o) => o.total,
    missing: (b, ids) => ids.filter((id) => (db.out[b] || []).includes(id)).map((id) => (product(id) || {}).name).filter(Boolean),
    next: (o) => FLOW[o.mode][FLOW[o.mode].indexOf(o.status) + 1],
    tracked: (id) => state.tracked[id] || null, mine: () => cart.mine.map((m) => state.tracked[m.id]).filter(Boolean).reverse()
  };
})();
