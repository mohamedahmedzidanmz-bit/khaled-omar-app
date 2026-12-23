// لوحة الفروع، الكول سنتر، والإدارة
const Staff = (() => {
  let savedBranch = ''; try { savedBranch = localStorage.getItem('ko-branch') || ''; } catch (e) { /* عادي */ }
  const ui = { branch: savedBranch || 'smouha', tab: 'new', q: '', phone: false, po: null, cancel: 0, assign: {}, admin: 'overview', range: 'today', loginErr: '', staffErr: '', pass: '', f: { po: '', out: '', menu: '' } };
  // بحث سريع في قوايم الأصناف الطويلة
  const off = (k, p, keep) => (ui.f[k] && !keep && !norm(p.name + ' ' + grpOf(p)).includes(norm(ui.f[k])) ? ' hidden' : '');
  const finder = (k) => `<label class="f" for="f-${k}">دوّر على صنف<input id="f-${k}" type="search" data-find="${k}" value="${esc(ui.f[k])}" autocomplete="off"></label>`;
  const blankPo = () => ({ name: '', phone: '', address: '', zone: '', mode: 'delivery', branch: '', lines: {}, note: '' });
  ui.po = blankPo();
  const orders = () => Store.db.orders;
  const LIVE = ['confirmed', 'preparing', 'ready', 'out'];

  const ALLOW = { admin: ['staff', 'branch', 'callcenter', 'admin'], callcenter: ['staff', 'callcenter'], branch: ['staff', 'branch'] };
  const can = (r) => !!Store.me && ALLOW[Store.me.role].includes(r);
  const myBranch = () => (Store.me && Store.me.role === 'branch' ? Store.me.branch : ui.branch);
  const ROLES = { admin: 'إدارة', callcenter: 'كول سنتر', branch: 'فرع' };
  function top(route) {
    const n = orders().filter((o) => o.status === 'new').length;
    const a = (r, t, c) => `<a href="#${r}"${route === r ? ' aria-current="page"' : ''}>${t}${c ? ` <span class="count">${c}</span>` : ''}</a>`;
    return `<header class="top"><div class="wrap"><a class="logo" href="#staff" aria-label="لوحات الموظفين"><img src="img/logo.png" alt="خالد عمر، محطة الحلويات" width="480" height="290"></a>
      <nav aria-label="اللوحات">${can('branch') ? a('branch', 'الفرع') : ''}${can('callcenter') ? a('callcenter', 'الكول سنتر', n) : ''}${can('admin') ? a('admin', 'الإدارة') : ''}</nav>${Store.me ? '<button class="btn line sm" data-act="logout">خروج</button>' : '<a class="btn line sm" href="#home">تطبيق العميل</a>'}</div></header>
      ${!Store.me ? '' : `<div class="demo"><div class="wrap">أهلًا ${esc(Store.me.name)}.${Store.db.accepting ? '' : ' التطبيق لسه مابيستقبلش طلبات من العملاء.'}${Store.db.samplePrices ? ' الأسعار لسه تجريبية.' : ''}</div></div>`}`;
  }

  const head = (o) => `<div class="between"><span class="id">${o.id}</span><span class="soft ${['new', 'confirmed'].includes(o.status) && Date.now() - o.created > 6e5 ? 'late' : ''}" data-ago="${o.created}">${ago(o.created)}</span></div>
    <div class="row wrapx"><span class="tag">${o.mode === 'pickup' ? 'استلام' : 'توصيل'}</span>${o.src === 'phone' ? '<span class="tag">من التليفون</span>' : ''}</div>`;
  const who = (o) => `<div><b>${esc(o.name)}</b><br><a class="tel" dir="ltr" href="tel:${esc(o.phone)}">${esc(o.phone)}</a>${o.zone ? `<br><b>${esc(o.zone)}</b>` : ""}${o.address ? `<br><span>${esc(o.address)}</span>` : ''}</div>`;
  const pay = (o) => `<div class="between"><span class="soft">يتحصّل كاش</span><span class="price">${money(Store.total(o))}</span></div>`;

  const NEXT = { confirmed: 'ابدأ التحضير', preparing: 'جهز', ready: (o) => (o.mode === 'pickup' ? 'العميل استلم' : 'خرج للتوصيل'), out: 'اتسلّم للعميل' };
  const branchCard = (o) => { const t = NEXT[o.status]; return `<article class="card order">${head(o)}${itemList(o)}${who(o)}${pay(o)}<button class="btn" data-act="next" data-id="${o.id}" data-from="${o.status}">${typeof t === 'function' ? t(o) : t}</button></article>`; };

  function ccCard(o) {
    const ids = o.items.map((i) => i.id), sel = ui.assign[o.id] || '', gone = sel ? Store.missing(sel, ids) : [];
    const canCancel = !['done', 'cancelled', 'out'].includes(o.status);
    return `<article class="card order">${head(o)}${statusTag(o)}${itemList(o)}${who(o)}${o.branch ? `<span class="gold">${esc(branchName(o.branch))}</span>` : ''}${o.reason ? `<span class="soft">سبب الإلغاء: ${esc(o.reason)}</span>` : ''}${pay(o)}
      ${o.status === 'new' ? `<label class="f">الفرع اللي هيجهّز<select data-assign="${o.id}" id="as-${o.id}">${branchOptions(sel, 'اختار الفرع')}</select></label>${gone.length ? `<span class="err">خلص في الفرع ده: ${gone.map(esc).join('، ')}</span>` : ''}<button class="btn" data-act="confirm" data-id="${o.id}">أكّد وابعت للفرع</button>` : ''}
      ${!canCancel ? '' : ui.cancel === o.id ? `<label class="f">سبب الإلغاء<select id="why">${CANCEL_REASONS.map((r) => `<option>${r}</option>`).join('')}</select></label><div class="pick2"><button class="btn sm" data-act="cancelGo" data-id="${o.id}" data-from="${o.status}">الغي الطلب</button><button class="btn line sm" data-act="cancelNo">رجوع</button></div>` : `<button class="btn plain sm" data-act="cancelAsk" data-id="${o.id}">إلغاء الطلب</button>`}</article>`;
  }
  function ccList() {
    const q = latin(ui.q.trim());
    const list = orders().filter((o) => q ? String(o.id).includes(q) || o.phone.includes(q) || o.name.includes(q) : ui.tab === 'new' ? o.status === 'new' : ui.tab === 'live' ? LIVE.includes(o.status) : ['done', 'cancelled'].includes(o.status));
    list.sort((a, b) => (ui.tab === 'new' && !q ? a.created - b.created : b.created - a.created));
    return list.length ? `<div class="board three">${list.slice(0, 60).map(ccCard).join('')}</div>` : `<div class="empty">${icon('check')}<h2>${q ? 'مفيش طلب بالبيانات دي' : ui.tab === 'new' ? 'مفيش طلبات مستنية تأكيد' : 'مفيش طلبات هنا'}</h2></div>`;
  }
  function poForm() {
    const p = ui.po, ps = Store.db.products.filter((x) => x.on && !Store.branchOnly(x));
    const sub = Object.keys(p.lines).reduce((a, id) => a + (Store.product(id) || { now: 0 }).now * p.lines[id], 0), fee = feeFor(p.mode, p.zone);
    return `<form id="po" class="section stack" novalidate><div class="between"><h2>طلب من التليفون</h2><button type="button" class="btn plain sm" data-act="poClose">إقفل</button></div>
      <div class="half stack"><div class="stack"><div class="pick2"><button type="button" class="opt" data-act="poMode" data-id="delivery" aria-pressed="${p.mode === 'delivery'}">توصيل</button><button type="button" class="opt" data-act="poMode" data-id="pickup" aria-pressed="${p.mode === 'pickup'}">استلام</button></div>
        <label class="f">اسم العميل<input name="name" id="po-name" maxlength="60" value="${esc(p.name)}"><span class="err" data-err="name"></span></label>
        <label class="f">الموبايل<input name="phone" id="po-phone" type="tel" dir="ltr" style="text-align:right" maxlength="20" value="${esc(p.phone)}"><span class="err" data-err="phone"></span></label>
        ${p.mode === 'delivery' ? `${zones().length ? `<label class="f">منطقة التوصيل<select name="zone" id="po-zone">${zoneOptions(p.zone)}</select><span class="err" data-err="zone"></span></label>` : ""}<label class="f">العنوان<textarea name="address" id="po-address" rows="2" maxlength="300">${esc(p.address)}</textarea><span class="err" data-err="address"></span></label>` : ''}
        <label class="f">${p.mode === 'delivery' ? 'الفرع اللي هيجهّز' : 'فرع الاستلام'}<select name="branch" id="po-branch">${branchOptions(p.branch, 'اختار الفرع')}</select><span class="err" data-err="branch"></span></label>
        <label class="f">ملاحظات<input name="note" id="po-note" maxlength="200" value="${esc(p.note)}"></label></div>
      <div class="stack"><h3>الأصناف</h3>${finder("po")}<span class="err" data-err="items"></span><div class="stack picks">${ps.map((x) => `<div class="between" data-in="po" data-n="${esc(x.name + " " + grpOf(x))}"${p.lines[x.id] ? " data-keep" : ""}${off("po", x, p.lines[x.id])}><span>${esc(x.name)} <span class="soft">${esc(x.unit)}، ${x.cut ? `<s>${money(x.price)}</s> ` : ""}${money(x.now)}</span></span><span class="qty"><button type="button" data-act="poQty" data-id="${esc(x.id)}" data-d="1" aria-label="زوّد ${esc(x.name)}">+</button><b>${p.lines[x.id] || 0}</b><button type="button" data-act="poQty" data-id="${esc(x.id)}" data-d="-1" aria-label="قلّل ${esc(x.name)}">−</button></span></div>`).join('')}</div>
        <p class="note">التورت بتتحجز من الفرع. وجّه العميل لأقرب فرع ليه.</p><div class="sum"><div class="between t" style="border:0;padding:0"><span>الإجمالي</span><span>${money(sub ? sub + (fee || 0) : 0)}</span></div>${fee === null ? `<span class="soft">من غير التوصيل، اختار المنطقة</span>` : fee ? `<span class="soft">منهم ${money(fee)} توصيل</span>` : ""}</div><button class="btn big">سجّل الطلب</button></div></div></form>`;
  }

  const bars = (rows, fmt) => { const max = Math.max(1, ...rows.map((r) => r[1])); return rows.length ? rows.map((r, i) => `<div class="bar${i ? '' : ' first'}"><span>${esc(r[0])}</span><i style="width:${(r[1] / max) * 100}%"></i><b>${fmt(r[1])}</b></div>`).join('') : '<p class="soft">لسه مفيش طلبات في الفترة دي</p>'; };
  const adminViews = {
    overview() {
      const d = Store.stats[ui.range]; if (!d) Store.loadStats(ui.range);
      const chips = `<div class="chips" role="group" aria-label="الفترة"><button data-act="range" data-id="today" aria-pressed="${ui.range === 'today'}">النهارده</button><button data-act="range" data-id="week" aria-pressed="${ui.range === 'week'}">آخر 7 أيام</button></div>`;
      if (!d || d === 'loading') return chips + '<p class="soft">بنحمّل الأرقام…</p>';
      if (d === 'error') return chips + '<p class="soft">الأرقام ماتحمّلتش.</p><button class="btn line" data-act="range" data-id="' + ui.range + '">جرّب تاني</button>';
      return `${chips}
        <div class="kpis"><div>قيمة الطلبات<b>${money(d.sales)}</b>من غير الملغي</div><div>عدد الطلبات<b>${d.count}</b><span class="soft">${d.done} اتسلّموا</span></div><div>متوسط الطلب<b>${money(d.count ? Math.round(d.sales / d.count) : 0)}</b></div><div>اتلغى<b>${d.all - d.count}</b><span class="soft">من ${d.all}</span></div></div>
        <div class="half gap"><section class="section stack"><h2>قيمة الطلبات بالفرع</h2>${bars(d.branches.map(([b, v]) => [branchName(b), Number(v)]), money)}</section>
        <section class="section stack"><h2>أكتر الأصناف طلبًا (بالكمية)</h2>${bars(d.items.map(([n, v]) => [n, Number(v)]), (n) => n)}</section></div>
        <section class="section stack"><h2>الطلبات المفتوحة دلوقتي</h2>${bars(['new', ...LIVE].map((s) => [STATUS[s], d.open[s] || 0]).filter((r) => r[1]), (n) => n)}</section>`;
    },
    staff() {
      return `<section class="section stack"><h2>الموظفين</h2>${Store.staff.length ? '' : '<p class="soft">بنحمّل…</p>'}${Store.staff.map((s) => `<div class="card stack"><div class="between wrapx"><div><h3>${esc(s.name)}</h3><span class="soft"><span class="en" dir="ltr">${esc(s.username)}</span>، ${ROLES[s.role]}${s.branch_id ? `، ${esc(branchName(s.branch_id))}` : ''}</span></div>${s.active ? '' : '<span class="tag off">متوقف</span>'}</div>
          ${ui.pass === s.user_id ? `<form id="newpass" class="stack" novalidate><label class="f">كلمة السر الجديدة<input name="password" id="ps-new" type="password" autocomplete="new-password" dir="ltr"><span class="err" data-err="password"></span></label><div class="pick2"><button class="btn sm">احفظها</button><button type="button" class="btn line sm" data-act="passNo">رجوع</button></div></form>`
            : `<div class="row wrapx"><button class="btn line sm" data-act="passAsk" data-id="${s.user_id}">غيّر كلمة السر</button>${s.user_id === Store.me.id ? '' : `<button class="btn plain sm" data-act="staffOn" data-id="${s.user_id}" data-d="${s.active ? 0 : 1}">${s.active ? 'وقّف الحساب' : 'رجّع الحساب'}</button>`}</div>`}</div>`).join('')}</section>
        <form id="newstaff" class="section stack" novalidate><h2>موظف جديد</h2><div class="half stack"><label class="f">الاسم<input name="name" id="st-name" maxlength="60" autocomplete="off"><span class="err" data-err="name"></span></label><label class="f">اسم الدخول (إنجليزي)<input name="username" id="st-user" maxlength="30" dir="ltr" autocomplete="off" autocapitalize="none" placeholder="smouha1"><span class="err" data-err="username"></span></label>
          <label class="f">الدور<select name="role" id="st-role"><option value="branch">فرع</option><option value="callcenter">كول سنتر</option><option value="admin">إدارة</option></select></label><label class="f">الفرع (لدور الفرع بس)<select name="branch" id="st-branch"><option value="">اختار الفرع</option>${BRANCHES.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select><span class="err" data-err="branch"></span></label>
          <label class="f">كلمة السر (8 حروف أو أكتر)<input name="password" id="st-password" type="password" autocomplete="new-password" dir="ltr"><span class="err" data-err="password"></span></label></div><span class="err" role="alert">${esc(ui.staffErr)}</span><button class="btn">اعمل الحساب</button></form>`;
    },
    menu() {
      return `${Store.db.samplePrices ? '<div class="note between wrapx"><span>الأسعار الحالية تجريبية. عدّلها بالأسعار الفعلية وبعدها دوس «راجعت الأسعار».</span><button class="btn sm" data-act="pricesOk">راجعت الأسعار</button></div>' : ''}
        <section class="section"><h2>الأصناف</h2>${finder("menu")}${Store.db.products.map((p) => `<div class="prow" data-in="menu" data-n="${esc(p.name + " " + grpOf(p))}"${off("menu", p)}><img src="${photo(p)}" alt=""><div><h3>${esc(p.name)}</h3><span class="soft">${esc(grpOf(p))}، ${esc(p.unit)}${Store.branchOnly(p) ? '، حجز من الفرع' : ''}</span></div>
          <div class="ctl"><label>السعر<input type="text" inputmode="decimal" dir="ltr" id="pr-${esc(p.id)}" data-price="${esc(p.id)}" value="${p.price}"></label><label>خصم %<input type="text" inputmode="numeric" dir="ltr" id="of-${esc(p.id)}" data-cut="${esc(p.id)}" value="${p.off ?? ""}" placeholder="زي القسم"></label><label><input type="checkbox" id="on-${esc(p.id)}" data-flag="on" data-id="${esc(p.id)}" ${p.on ? 'checked' : ''}>متاح</label><label><input type="checkbox" id="be-${esc(p.id)}" data-flag="best" data-id="${esc(p.id)}" ${p.best ? 'checked' : ''}>الأكثر مبيعًا</label><label><input type="checkbox" id="fr-${esc(p.id)}" data-flag="fresh" data-id="${esc(p.id)}" ${p.fresh ? 'checked' : ''}>جديد</label><label class="btn line sm pick">${ownPhoto(p) ? 'غيّر الصورة' : 'ضيف صورة'}<input type="file" class="sr" accept="image/*" id="ph-${esc(p.id)}" data-photo="${esc(p.id)}" aria-label="صورة ${esc(p.name)}"></label></div></div>`).join('')}</section>
        <form id="newp" class="section stack" novalidate><h2>صنف جديد</h2><div class="half stack"><label class="f">الاسم<input name="name" id="np-name" maxlength="60"><span class="err" data-err="name"></span></label><label class="f">القسم<select name="cat" id="np-cat">${CATS.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select></label><label class="f">الوحدة<input name="unit" id="np-unit" maxlength="30" placeholder="بالكيلو، بالقطعة"><span class="err" data-err="unit"></span></label><label class="f">السعر<input name="price" id="np-price" inputmode="decimal" dir="ltr" style="text-align:right"><span class="err" data-err="price"></span></label></div><p class="soft">الصنف بيظهر بصورة القسم لحد ما ترفع صورته من القايمة اللي فوق.</p><button class="btn">ضيف الصنف</button></form>`;
    },
    branches() {
      return `<section class="section stack"><h2>الطلب من التطبيق</h2><label class="row"><input type="checkbox" id="accepting" ${Store.db.accepting ? 'checked' : ''}><b>التطبيق بيستقبل طلبات من العملاء</b></label><p class="soft">وهو مقفول العميل بيشوف المنيو بس، والكول سنتر يقدر يسجّل طلبات التليفون.</p></section>
        <section class="section stack"><h2>الفروع اللي بتستقبل طلبات</h2><p class="soft">الفرع المقفول مابيظهرش للعميل ولا للكول سنتر في الطلبات الجديدة.</p><div class="checks">${BRANCHES.map((b) => `<label><input type="checkbox" id="br-${b.id}" data-open="${b.id}" ${Store.db.closed.includes(b.id) ? '' : 'checked'}>${esc(b.name)}</label>`).join('')}</div></section>
        <section class="section stack"><h2>رسوم التوصيل حسب المنطقة</h2>${Store.db.zones.length ? Store.db.zones.map((z) => `<div class="between wrapx"><b>${esc(z.name)}</b><span class="row"><label class="row">الرسوم<input type="text" inputmode="decimal" dir="ltr" style="width:90px" id="zf-${z.id}" data-zfee="${z.id}" value="${z.fee}"></label><label class="row"><input type="checkbox" id="zo-${z.id}" data-zon="${z.id}" ${z.active ? "checked" : ""}>بنوصّلها</label></span></div>`).join("") : "<p class=\"soft\">لسه مفيش مناطق. لحد ما تضيفها، كل الطلبات بتتحسب بالرسوم الثابتة اللي تحت.</p>"}
          <form id="zones" class="stack" novalidate><label class="f">ضيف مناطق، كل منطقة في سطر وبعدها الرسوم<textarea name="list" id="zn-list" rows="5" placeholder="سموحة 25&#10;العجمي 40"></textarea><span class="err" data-err="list"></span></label><p class="soft">لو كتبت منطقة موجودة برقم جديد، رسومها هتتعدّل.</p><button class="btn">احفظ المناطق</button></form></section>
        <form id="fee" class="section stack" novalidate ${zones().length ? "hidden" : ""}><h2>رسوم ثابتة لكل المناطق</h2><label class="f">المبلغ بالجنيه<input name="fee" id="fee-v" inputmode="decimal" dir="ltr" style="text-align:right" value="${Store.db.fee}"><span class="err" data-err="fee"></span></label><button class="btn">احفظ الرسوم</button></form>`;
    },
    offer() {
      const b = Store.db.banner, d = Store.db.discount, over = d.on && d.until && Date.parse(d.until) <= Date.now();
      return `<form id="discount" class="section stack" novalidate><h2>خصم اليوم</h2>${over ? `<p class="note">الخصم اللي فات خلص وقته، والعملاء شايفين السعر الأصلي. لو عايز خصم جديد احفظ من تاني.</p>` : ""}<label class="row"><input type="checkbox" name="on" id="dc-on" ${d.on && !over ? "checked" : ""}><b>الخصم شغال</b></label>
        <label class="f">النسبة على كل المنيو %<input name="all" id="dc-all" inputmode="numeric" dir="ltr" style="text-align:right" value="${d.all}"><span class="err" data-err="all"></span></label>
        <h3>نسبة مختلفة لقسم</h3><p class="soft">سيب الخانة فاضية لو القسم ماشي على النسبة العامة، أو اكتب 0 لو مالوش خصم. ولصنف لوحده، من «المنيو والأسعار».</p>
        <div class="half stack">${CATS.map((c) => `<label class="f">${c.name} %<input name="c-${c.id}" id="dc-${c.id}" inputmode="numeric" dir="ltr" style="text-align:right" value="${d.cats[c.id] ?? ""}"><span class="err" data-err="c-${c.id}"></span></label>`).join("")}</div>
        <label class="f">الخصم يقف إمتى؟<select name="until" id="dc-until"><option value="day"${d.on && !d.until ? "" : " selected"}>لوحده، الساعة 12 بالليل</option><option value="off"${d.on && !d.until ? " selected" : ""}>لما أوقفه بنفسي</option></select></label><button class="btn">احفظ الخصم</button></form>
        <section class="section stack"><h2>صور أول الصفحة</h2><p class="soft">البانر بياخد لحد 4 أصناف من «الأكثر مبيعًا» و4 من «جديد». علّم عليهم وارفع صورهم من «المنيو والأسعار».</p>${[['best', 'الأكثر مبيعًا'], ['fresh', 'جديد']].map(([k, t]) => `<div><h3>${t}</h3>${starred(k).map((p) => `<div class="between"><span>${esc(p.name)}</span><span class="tag ${slideItems().includes(p) ? 'goldbg' : 'off'}">${slideItems().includes(p) ? 'في البانر' : ownPhoto(p) ? 'تحت في الصفحة بس' : 'محتاج صورة'}</span></div>`).join('') || '<p class="soft">لسه مفيش أصناف متعلّم عليها.</p>'}</div>`).join('')}</section>
        <form id="banner" class="section stack" novalidate><h2>بانر العرض في الرئيسية</h2><label class="row"><input type="checkbox" name="on" id="bn-on" ${b.on ? 'checked' : ''}><b>البانر ظاهر</b></label><label class="f">الكلمة الصغيرة<input name="tag" id="bn-tag" maxlength="30" value="${esc(b.tag)}"></label><label class="f">العنوان<input name="title" id="bn-title" maxlength="70" value="${esc(b.title)}"><span class="err" data-err="title"></span></label><label class="f">الزرار يفتح قسم<select name="cat" id="bn-cat">${CATS.map((c) => `<option value="${c.id}"${c.id === b.cat ? ' selected' : ''}>${c.name}</option>`).join('')}</select></label><button class="btn">احفظ البانر</button></form>`;;
    }
  };

  const views = {
    staff() {
      if (Store.me.role !== 'admin') return views[Store.me.role]();
      const c = (r, t, d) => `<a class="section stack" href="#${r}" style="text-decoration:none;color:inherit"><h2 style="color:var(--red)">${t}</h2><p>${d}</p></a>`;
      return `<div class="wrap stack"><h1>لوحات الموظفين</h1><div class="board three">${c('branch', 'لوحة الفرع', 'طلبات الفرع من أول ما توصل لحد ما تتسلّم، والأصناف اللي خلصت.')}${c('callcenter', 'الكول سنتر', 'تأكيد طلبات التوصيل وتوزيعها على الفروع، وتسجيل طلبات التليفون.')}${c('admin', 'الإدارة', 'الأرقام، الأصناف والأسعار، الفروع، وبانر العرض.')}</div></div>`;
    },
    branch() {
      const mine = orders().filter((o) => o.branch === myBranch()), out = Store.db.out[myBranch()] || [];
      const cols = [['confirmed', 'جديد'], ['preparing', 'بيتحضر'], ['ready', 'جاهز'], ['out', 'في الطريق']];
      const day = new Date().toDateString(), done = mine.filter((o) => o.status === 'done' && new Date(o.log[o.log.length - 1].t).toDateString() === day);
      return `<div class="wrap gap"><div class="between wrapx"><h1>${esc(branchName(myBranch()))}</h1>${Store.me.role === 'branch' ? '' : `<label class="f">الفرع<select id="my-branch">${BRANCHES.map((b) => `<option value="${b.id}"${b.id === ui.branch ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>`}</div>
        <p class="soft">اتسلّم النهارده ${done.length} طلب بقيمة ${money(done.reduce((a, o) => a + Store.total(o), 0))}</p>
        <div class="board four">${cols.map(([s, t]) => { const l = mine.filter((o) => o.status === s).sort((a, b) => a.created - b.created); return `<section class="col"><header><h2>${t}</h2><span class="count">${l.length}</span></header>${l.map(branchCard).join('') || '<p class="soft">مفيش طلبات</p>'}</section>`; }).join('')}</div>
        <section class="section stack"><h2>إيه اللي خلص في الفرع؟</h2><p class="soft">علّم على الصنف اللي خلص. العميل مش هيقدر يستلمه من عندك، والكول سنتر هيظهرله تنبيه.</p>${finder("out")}<div class="checks">${Store.db.products.filter((p) => !Store.branchOnly(p)).map((p) => `<label data-in="out" data-n="${esc(p.name + " " + grpOf(p))}"${out.includes(p.id) ? " data-keep" : ""}${off("out", p, out.includes(p.id))}><input type="checkbox" id="out-${esc(p.id)}" data-out="${esc(p.id)}" ${out.includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('')}</div></section></div>`;
    },
    callcenter() {
      const n = (f) => orders().filter(f).length;
      const tab = (id, t, c) => `<button data-act="tab" data-id="${id}" aria-pressed="${ui.tab === id}">${t} (${c})</button>`;
      return `<div class="wrap stack"><div class="between wrapx"><h1>الكول سنتر</h1>${ui.phone ? '' : '<button class="btn" data-act="poOpen">طلب جديد من التليفون</button>'}</div>${ui.phone ? poForm() : ''}
        <label class="f" for="ccq">ابحث برقم الطلب أو الموبايل أو الاسم<input id="ccq" type="search" value="${esc(ui.q)}" autocomplete="off"></label>
        <div class="chips" role="group" aria-label="حالة الطلب">${tab('new', 'محتاج تأكيد', n((o) => o.status === 'new'))}${tab('live', 'شغّال', n((o) => LIVE.includes(o.status)))}${tab('end', 'خلص', n((o) => ['done', 'cancelled'].includes(o.status)))}</div><div id="cclist">${ccList()}</div></div>`;
    },
    admin() {
      const t = [['overview', 'نظرة عامة'], ['menu', 'المنيو والأسعار'], ['branches', 'الفروع والتوصيل'], ['offer', 'الخصم والبانر'], ['staff', 'الموظفين']];
      return `<div class="wrap stack"><h1>الإدارة</h1><div class="menu stack"><aside><div class="chips" role="group" aria-label="أقسام الإدارة">${t.map(([id, n]) => `<button data-act="admin" data-id="${id}" aria-pressed="${ui.admin === id}">${n}</button>`).join('')}</div></aside><div class="gap">${adminViews[ui.admin]()}</div></div></div>`;
    }
  };

  const login = () => `<div class="wrap narrow"><form id="login" class="section stack" novalidate><h1>دخول الموظفين</h1><label class="f">اسم الدخول<input name="user" id="lg-user" dir="ltr" autocomplete="username" autocapitalize="none" maxlength="100"></label><label class="f">كلمة السر<input name="password" id="lg-password" type="password" dir="ltr" autocomplete="current-password"></label><span class="err" role="alert">${esc(ui.loginErr)}</span><button class="btn big">ادخل</button><p class="soft">نسيت كلمة السر؟ الإدارة تقدر تغيّرهالك.</p></form></div>`;
  const gated = Object.fromEntries(Object.entries(views).map(([r, f]) => [r, (arg) => (!Store.me ? login() : can(r) ? f(arg) : views[Store.me.role]())]));
  // إنشاء أول حساب إدارة: #setup-الكود
  const link = { code: '', state: '', err: '' };
  async function checkLink() { link.state = 'wait'; const r = await Store.firstAdmin({ action: 'check', code: link.code }); link.state = r.ok ? 'ok' : r.dead ? 'dead' : 'net'; link.err = r.error || ''; again(); }
  gated.setup = (code) => {
    if (Store.me) return gated.staff('');
    if (link.code !== code || !link.state) { link.code = code; checkLink(); }
    const box = (h, p, b) => `<div class="wrap narrow"><div class="section stack"><h1>${h}</h1><p>${p}</p>${b}</div></div>`;
    if (link.state === 'wait') return box('حساب الإدارة', 'بنراجع الرابط…', '');
    if (link.state === 'net') return box('حساب الإدارة', esc(link.err), '<button class="btn" data-act="linkAgain">جرّب تاني</button>');
    if (link.state === 'dead') return box('الرابط مش شغال', esc(link.err) + '. لو عملت حسابك خلاص، ادخل بيه.', '<a class="btn" href="#staff">دخول الموظفين</a>');
    return `<div class="wrap narrow"><form id="setup" class="section stack" novalidate><h1>إنشاء حساب الإدارة</h1><p class="soft">الرابط ده بيشتغل مرة واحدة. بعد كده هتدخل بالإيميل وكلمة السر من «دخول الموظفين».</p>
      <label class="f">اسمك<input name="name" id="su-name" maxlength="60" autocomplete="name"><span class="err" data-err="name"></span></label>
      <label class="f">الإيميل<input name="email" id="su-email" type="email" dir="ltr" maxlength="100" autocomplete="username" autocapitalize="none"><span class="err" data-err="email"></span></label>
      <label class="f">كلمة السر (8 حروف أو أكتر)<input name="password" id="su-password" type="password" dir="ltr" maxlength="72" autocomplete="new-password"><span class="err" data-err="password"></span></label>
      <label class="f">اكتب كلمة السر تاني<input name="again" id="su-again" type="password" dir="ltr" maxlength="72" autocomplete="new-password"><span class="err" data-err="again"></span></label>
      <span class="err" role="alert"></span><button class="btn big">إنشاء الحساب</button></form></div>`;
  };
  const again = () => App.render(true);
  const moved = (ok, msg) => { again(); if (ok !== null) toast(ok ? msg : 'الطلب ده حالته اتغيرت من مكان تاني'); };
  const acts = {
    linkAgain() { checkLink(); again(); },
    logout() { ui.po = blankPo(); ui.admin = 'overview'; Store.logout(); },
    passAsk(el) { ui.pass = el.dataset.id; again(); $('#ps-new').focus(); }, passNo() { ui.pass = ''; again(); },
    async staffOn(el) { el.disabled = true; const e = await Store.staffAdmin({ action: 'active', user_id: el.dataset.id, active: el.dataset.d === '1' }); toast(e || 'اتحفظ'); again(); },
    async next(el) { el.disabled = true; const o = orders().find((x) => x.id === Number(el.dataset.id)); if (!o) return; const to = Store.next({ ...o, status: el.dataset.from }); moved(await Store.move(o.id, el.dataset.from, to), `طلب ${o.id}: ${STATUS[to]}`); },
    async confirm(el) {
      const id = Number(el.dataset.id), b = ui.assign[id], o = orders().find((x) => x.id === id);
      if (!b || Store.db.closed.includes(b)) { toast('اختار الفرع الأول'); $('#as-' + id).focus(); return; }
      if (Store.missing(b, o.items.map((i) => i.id)).length) { toast('فيه صنف خلص في الفرع ده، اختار فرع تاني'); return; }
      el.disabled = true; const ok = await Store.move(id, 'new', 'confirmed', { branch: b }); if (ok) delete ui.assign[id]; moved(ok, `طلب ${id} راح لـ${branchName(b)}`);
    },
    cancelAsk(el) { ui.cancel = Number(el.dataset.id); again(); }, cancelNo() { ui.cancel = 0; again(); },
    async cancelGo(el) { el.disabled = true; const id = Number(el.dataset.id), why = $('#why').value; ui.cancel = 0; moved(await Store.move(id, el.dataset.from, 'cancelled', { reason: why }), `طلب ${id} اتلغى`); },
    tab(el) { ui.tab = el.dataset.id; ui.q = ''; ui.cancel = 0; again(); },
    poOpen() { ui.phone = true; again(); $('#po-name').focus(); }, poClose() { ui.phone = false; again(); },
    poMode(el) { ui.po.mode = el.dataset.id; again(); },
    poQty(el) { const l = ui.po.lines, id = el.dataset.id, n = bump(Store.product(id), l[id] || 0, el.dataset.d); if (n > 0) l[id] = n; else delete l[id]; again(); },
    admin(el) { ui.admin = el.dataset.id; ui.pass = ''; ui.staffErr = ''; if (ui.admin === 'staff') Store.loadStaff(); again(); }, range(el) { ui.range = el.dataset.id; delete Store.stats[ui.range]; again(); },
    async pricesOk() { if (await Store.setSettings({ sample_prices: false })) toast('تمام، الأسعار اتعلّم عليها إنها متراجعة'); }
  };
  const num = (v) => { const s = latin(v).trim(); return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN; };
  const pct = (s) => /^\d{1,2}$/.test(s) && Number(s) <= 90;
  let finding;
  function input(e) {
    const t = e.target, d = t.dataset;
    if (d.find) { ui.f[d.find] = t.value; const q = norm(t.value); document.querySelectorAll('[data-in=' + d.find + ']').forEach((n) => { n.hidden = !!q && !n.hasAttribute('data-keep') && !norm(n.dataset.n).includes(q); }); return; }
    if (t.id === 'ccq') { ui.q = t.value; $('#cclist').innerHTML = ccList(); clearTimeout(finding); const q = latin(ui.q.trim()); finding = setTimeout(async () => { await Store.lookup(q); if ($('#cclist') && latin(ui.q.trim()) === q) $('#cclist').innerHTML = ccList(); }, 500); return; }
    if (t.closest('#po') && t.name) ui.po[t.name] = t.value;
    if (e.type !== 'change') return;
    if (t.id === 'po-zone') again();
    if (d.zfee) { const n = num(t.value); if (!(n >= 0)) { toast('اكتب رقم، أو صفر لو مجاني'); t.value = Store.db.zones.find((z) => z.id === Number(d.zfee)).fee; return; } Store.setZone(Number(d.zfee), { fee: n }).then((ok) => ok && toast('رسوم المنطقة اتحفظت')); }
    if (d.zon) Store.setZone(Number(d.zon), { active: t.checked });
    if (t.id === 'my-branch') { ui.branch = t.value; try { localStorage.setItem('ko-branch', t.value); } catch (x) { /* عادي */ } again(); }
    if (d.assign) { ui.assign[d.assign] = t.value; again(); }
    if (d.out) Store.setOut(myBranch(), d.out, t.checked);
    if (t.id === 'accepting') Store.setSettings({ accepting: t.checked });
    if (d.open) Store.setClosed(d.open, !t.checked);
    if (d.photo) { const file = t.files[0], box = t.closest('label'); if (!file) return; box.firstChild.data = 'بنرفع…'; t.disabled = true; Store.setPhoto(d.photo, file).then((ok) => { if (ok) toast('الصورة اتحفظت'); else again(); }); return; }
    if (d.flag) Store.setProduct(d.id, d.flag, t.checked);
    if (d.cut) { const s = latin(t.value).trim(); if (s && !pct(s)) { toast('الخصم رقم من 0 لـ90'); t.value = Store.product(d.cut).off ?? ''; return; } Store.setProduct(d.cut, 'off', s ? Number(s) : null).then((ok) => ok && toast(s ? 'خصم الصنف اتحفظ' : 'الصنف ماشي على خصم القسم')); }
    if (d.price) { const v = num(t.value); if (!(v > 0)) { toast('السعر لازم يكون رقم أكبر من صفر'); t.value = Store.product(d.price).price; return; } Store.setProduct(d.price, 'price', v).then((ok) => ok && toast('السعر اتحفظ')); }
  }
  async function submit(f) {
    const v = (n) => f.elements[n].value.trim(), btn = $('button:not([type=button])', f);
    if (f.id === 'login') { btn.disabled = true; ui.loginErr = await Store.login(v('user'), f.elements.password.value); if (ui.loginErr) { btn.disabled = false; $('[role=alert]', f).textContent = ui.loginErr; } else App.render(); return; }
    if (f.id === 'setup') {
      const pw = f.elements.password.value, email = v('email');
      if (!check(f, [['name', v('name').length < 2, 'اكتب اسمك'], ['email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'اكتب الإيميل صح'], ['password', pw.length < 8, '8 حروف على الأقل'], ['again', pw !== f.elements.again.value, 'كلمة السر مش زي اللي فوق']])) return;
      btn.disabled = true; $('[role=alert]', f).textContent = '';
      const r = await Store.firstAdmin({ action: 'create', code: link.code, name: v('name'), email, password: pw });
      if (!r.ok) { if (r.dead) { link.state = 'dead'; link.err = r.error; App.render(); } else { btn.disabled = false; $('[role=alert]', f).textContent = r.error; } return; }
      link.code = ''; link.state = ''; ui.loginErr = await Store.login(email, pw); if (!ui.loginErr) toast('حساب الإدارة اتعمل'); else ui.loginErr = 'الحساب اتعمل. ادخل بالإيميل وكلمة السر.';
      history.replaceState(null, '', '#staff'); dispatchEvent(new Event('hashchange')); return;
    }
    if (f.id === 'newpass') {
      if (!check(f, [['password', f.elements.password.value.length < 8, '8 حروف على الأقل']])) return; btn.disabled = true;
      const e = await Store.staffAdmin({ action: 'password', user_id: ui.pass, password: f.elements.password.value }); if (!e) ui.pass = ''; again(); toast(e || 'كلمة السر اتغيرت'); return;
    }
    if (f.id === 'newstaff') {
      const role = v('role'), pw = f.elements.password.value;
      if (!check(f, [['name', v('name').length < 2, 'اكتب اسم الموظف'], ['username', !/^[a-zA-Z0-9._-]{3,30}$/.test(v('username')), 'حروف إنجليزي وأرقام، من 3 لـ30'], ['branch', role === 'branch' && !v('branch'), 'اختار الفرع'], ['password', pw.length < 8, '8 حروف على الأقل']])) return;
      btn.disabled = true; const name = v('name'); ui.staffErr = await Store.staffAdmin({ action: 'create', name, username: v('username'), role, branch: v('branch'), password: pw });
      if (ui.staffErr) { btn.disabled = false; $('[role=alert]', f).textContent = ui.staffErr; } else { const n = $('#newstaff'); if (n) n.remove(); again(); toast(`حساب ${name} اتعمل`); } return;
    }
    if (f.id === 'po') {
      const p = ui.po, phone = cleanPhone(p.phone), ids = Object.keys(p.lines), gone = p.branch ? Store.missing(p.branch, ids) : [];
      const rules = [['name', p.name.trim().length < 2, 'اكتب اسم العميل'], ['phone', !okPhone(phone), 'رقم الموبايل لازم 11 رقم ويبدأ بـ01'], ['branch', !p.branch || gone.length > 0, gone.length ? `خلص في الفرع ده: ${gone.join('، ')}` : 'اختار الفرع'], ['items', !ids.length, 'ضيف صنف واحد على الأقل']];
      if (p.mode === 'delivery') rules.splice(2, 0, ['zone', feeFor(p.mode, p.zone) === null, 'اختار المنطقة'], ['address', p.address.trim().length < 8, 'اكتب العنوان بالتفصيل']);
      if (!check(f, rules)) return;
      btn.disabled = true; const id = await Store.phoneOrder({ mode: p.mode, name: p.name.trim(), phone, address: p.address.trim(), zone: p.mode === 'delivery' ? p.zone : '', fee: String(feeFor(p.mode, p.zone)), branch: p.branch, items: ids.map((id, i) => ({ id, qty: p.lines[id], note: i ? '' : p.note.trim() })) });
      if (!id) { btn.disabled = false; return; } ui.po = blankPo(); ui.phone = false; ui.tab = 'live'; again(); toast(`طلب ${id} اتسجّل وراح للفرع`);
    }
    if (f.id === 'newp') {
      const price = num(v('price'));
      if (!check(f, [['name', v('name').length < 2, 'اكتب اسم الصنف'], ['unit', !v('unit'), 'اكتب الوحدة'], ['price', !(price > 0), 'اكتب السعر بالأرقام']])) return;
      const p = { id: 'p' + Date.now(), cat: v('cat'), name: v('name'), unit: v('unit'), price, badge: 'جديد' };
      btn.disabled = true; if (!(await Store.addProduct(p))) return; const n = $('#newp'); if (n) n.reset(); toast(`${p.name} اتضاف للمنيو`);
    }
    if (f.id === 'zones') {
      const rows = new Map(), bad = [];
      latin(f.elements.list.value).split('\n').map((s) => s.trim()).filter(Boolean).forEach((s) => { const m = s.match(/^(.*?)[\s:=،,\-]+(\d+(?:\.\d{1,2})?)\s*(?:ج|جنيه|ج\.م)?$/), n = m && m[1].replace(/\s+/g, ' ').trim(); if (n && n.length >= 2 && n.length <= 50) rows.set(n, { name: n, fee: Number(m[2]), active: true }); else bad.push(s); });
      if (!check(f, [['list', !rows.size || bad.length > 0, bad.length ? `السطر ده ناقص الاسم أو الرسوم: ${bad[0]}` : 'اكتب منطقة واحدة على الأقل']])) return;
      btn.disabled = true; const ok = await Store.saveZones([...rows.values()]); btn.disabled = false; if (ok) { const a = $('#zn-list'); if (a) a.value = ''; toast('المناطق اتحفظت'); } return;
    }
    if (f.id === 'fee') { const n = num(v('fee')); if (!check(f, [['fee', !(n >= 0), 'اكتب رقم، أو صفر لو مجاني']])) return; if (await Store.setSettings({ fee: n })) toast('الرسوم اتحفظت'); }
    if (f.id === 'discount') {
      const g = (n) => latin(v(n)), on = f.elements.on.checked, cats = {};
      if (!check(f, [['all', !pct(g('all')), 'رقم من 0 لـ90'], ...CATS.map((c) => ['c-' + c.id, !!g('c-' + c.id) && !pct(g('c-' + c.id)), 'رقم من 0 لـ90'])])) return;
      CATS.forEach((c) => { if (g('c-' + c.id)) cats[c.id] = Number(g('c-' + c.id)); });
      const end = new Date(); end.setHours(24, 0, 0, 0); btn.disabled = true;
      const ok = await Store.setSettings({ discount: { on, all: Number(g('all')), cats, until: on && v('until') === 'day' ? end.toISOString() : null } }); btn.disabled = false;
      if (ok) toast(on ? 'الخصم اشتغل للعملاء' : 'الخصم وقف'); return;
    }
    if (f.id === 'banner') { if (!check(f, [['title', f.elements.on.checked && !v('title'), 'اكتب عنوان البانر']])) return; if (await Store.setSettings({ banner: { on: f.elements.on.checked, tag: v('tag'), title: v('title'), cat: v('cat') } })) toast('البانر اتحدّث في الرئيسية'); }
  }
  return { views: gated, top, acts, input, submit };
})();
