// أدوات مشتركة بين شاشات العميل والموظفين
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })} ج.م`;
// أرقام عربية (٠-٩) تتحول لإنجليزية قبل أي فحص
const latin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.');
// بحث بالعربي من غير ما الهمزات والتاء المربوطة تفرق
const norm = (s) => String(s || '').trim().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const grpOf = (p) => p.grp || (CATS.find((c) => c.id === p.cat) || {}).name || '';
const cleanPhone = (s) => { let p = latin(s).replace(/\D/g, ''); if (p.startsWith('0020')) p = p.slice(3); else if (p.startsWith('20') && p.length === 12) p = p.slice(1); return p; };
const okPhone = (p) => /^01[0125]\d{8}$/.test(p);
// السعر الأصلي مشطوب وجنبه سعر اليوم. الحساب نفسه في القاعدة (discount_of)
const priceTag = (p) => (p.cut ? `<span class="price"><s class="was"><span class="sr">بدل </span>${money(p.price)}</s> ${money(p.now)}</span>` : `<span class="price">${money(p.price)}</span>`);
const time = (t) => new Date(t).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'دلوقتي' : m < 60 ? `من ${m} دقيقة` : m < 1440 ? `من ${Math.floor(m / 60)} س${m % 60 ? ` و${m % 60} د` : ''}` : `من ${Math.floor(m / 1440)} يوم`; };
const img = (name) => `img/${/^[\w-]+$/.test(name) ? name : 'milky'}.jpg`;
// صورة مرفوعة من الإدارة، وإلا صورة الصنف اللي مع التطبيق، وإلا صورة القسم
const bundled = (id) => TRIAL_PHOTOS.includes(id) || PRODUCTS.some((x) => x.id === id);
const ownPhoto = (p) => !!p.photo || bundled(p.id);
const photo = (p) => (p.photo ? Store.photos + encodeURIComponent(p.photo) : img(bundled(p.id) ? p.id : (CATS.find((c) => c.id === p.cat) || CATS[1]).img));
// بانر أول الصفحة: واحد من الأكثر مبيعًا وواحد من الجديد بالتبادل، لحد 4 من كل نوع، وبصورة خاصة بس
const starred = (k) => Store.db.products.filter((p) => p[k] && p.on);
function slideItems() {
  const best = starred('best').filter(ownPhoto).slice(0, 4), fresh = starred('fresh').filter(ownPhoto).slice(0, 4), out = [];
  for (let i = 0; i < 4; i++) [best[i], fresh[i]].forEach((p) => { if (p && !out.includes(p)) out.push(p); });
  return out;
}

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z"/>',
  menu: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  cart: '<path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
  back: '<path d="m9 18 6-6-6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  track: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  shield: '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  page: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 13h6M7 16h4"/>',
  play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M9 5v14M15 5v14"/>',
  staff: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
const statusTag = (o) => `<span class="tag ${o.status === 'new' ? 'red' : o.status === 'cancelled' ? 'off' : o.status === 'done' ? '' : 'goldbg'}">${STATUS[o.status]}</span>`;
// أصناف الكيلو بتتطلب بنص كيلو، والباقي بالعدد
const KILO = 'بالكيلو', byKilo = (p) => !!p && p.unit === KILO, step = (p) => (byKilo(p) ? 0.5 : 1);
const bump = (p, now, d) => Math.min(99, Math.max(0, now + Number(d) * step(p)));
const qtyText = (q, unit) => { if (unit !== KILO) return `${q}×`; const n = Math.floor(q), half = q % 1 ? 'نص' : ''; return !n ? 'نص كيلو' : `${n === 1 ? 'كيلو' : `${n} كيلو`}${half ? ' ونص' : ''}`; };
const itemList = (o) => `<ul>${o.items.map((i) => `<li><b>${qtyText(i.qty, i.unit)}</b><span>${esc(i.name)}${i.note ? `<br><small>ملاحظة: ${esc(i.note)}</small>` : ''}</span></li>`).join('')}</ul>`;
const branchName = (id) => { const b = Store.branch(id); return b ? (b.name.startsWith('فرع') ? b.name : `فرع ${b.name}`) : ''; };
const openBranches = () => BRANCHES.filter((b) => !Store.db.closed.includes(b.id));
const branchOptions = (sel, first) => `<option value="">${first}</option>` + openBranches().map((b) => `<option value="${b.id}"${b.id === sel ? ' selected' : ''}>${esc(b.name)}</option>`).join('');
// المناطق ورسومها. لو مفيش مناطق لسه، بنستعمل الرسوم الثابتة
const zones = () => Store.db.zones.filter((z) => z.active);
const zoneOf = (id) => zones().find((z) => String(z.id) === String(id || ''));
const feeFor = (mode, id) => (mode !== 'delivery' ? 0 : !zones().length ? Store.db.fee : zoneOf(id) ? zoneOf(id).fee : null);
const zoneOptions = (sel) => '<option value="">اختار المنطقة</option>' + zones().map((z) => `<option value="${z.id}"${String(z.id) === String(sel || '') ? ' selected' : ''}>${esc(z.name)}، ${z.fee ? money(z.fee) : 'توصيل مجاني'}</option>`).join('');
// بيحط رسالة الخطأ تحت الحقل ويوقف عند أول واحد غلط
function check(form, rules) {
  let first = null;
  rules.forEach(([name, bad, msg]) => {
    const el = form.elements[name], e = $(`[data-err="${name}"]`, form);
    if (e) e.textContent = bad ? msg : '';
    if (el && el.setAttribute) el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (bad && !first) first = el && el.focus ? el : e;
  });
  if (first) { if (first.focus && first.name) first.focus(); else first.scrollIntoView({ block: 'center' }); }
  return !first;
}
