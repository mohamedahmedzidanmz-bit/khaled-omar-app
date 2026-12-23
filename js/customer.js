// شاشات العميل
const Customer = (() => {
  const ui = { cat: 'all', q: '', qty: 1, note: '', pid: '', slide: 0, still: false, bq: '', track: null, trackErr: '' };
  const cartCount = () => Store.lines().reduce((a, l) => a + (byKilo(l.p) ? 1 : l.qty), 0);
  const visible = () => Store.db.products;
  const cats = () => CATS.filter((c) => visible().some((p) => p.cat === c.id));

  const titleBar = (t, sub, back) => `<div class="title">${back ? `<a class="icon-btn light" href="${back}" aria-label="رجوع">${icon('back')}</a>` : ''}<div><h1>${t}</h1>${sub ? `<p class="soft">${sub}</p>` : ''}</div></div>`;

  function card(p) {
    const cake = Store.branchOnly(p);
    return `<article class="prod${p.on ? '' : ' sold'}">
      <a class="pic" href="#product-${esc(p.id)}" tabindex="-1" aria-hidden="true"><img src="${photo(p)}" alt="" loading="lazy">${!p.on ? '<span class="tag">خلص النهارده</span>' : p.cut ? `<span class="tag red">خصم ${p.cut}%</span>` : p.badge ? `<span class="tag red">${esc(p.badge)}</span>` : p.fresh ? '<span class="tag goldbg">جديد</span>' : ''}</a>
      <div class="body"><h3><a href="#product-${esc(p.id)}">${esc(p.name)}</a></h3><span class="soft">${esc(p.unit)}</span>
      <div class="foot">${cake
        ? `${priceTag(p)}<a class="btn sm" href="#book-${esc(p.id)}">الحجز من الفرع</a>`
        : `<div class="between">${priceTag(p)}<button class="icon-btn" data-act="add" data-id="${esc(p.id)}" ${p.on ? '' : 'disabled'} aria-label="أضف ${esc(p.name)} للسلة">${icon('plus')}</button></div>`}</div></div></article>`;
  }

  function top(route) {
    const n = cartCount();
    const a = (r, t, extra = '') => `<a href="#${r}"${route === r ? ' aria-current="page"' : ''}>${t}${extra}</a>`;
    return `<header class="top"><div class="wrap"><a class="logo" href="#home" aria-label="الرئيسية"><img src="img/logo.png" alt="خالد عمر، محطة الحلويات" width="480" height="290"></a>
      <nav aria-label="القائمة">${a('home', 'الرئيسية')}${a('menu', 'المنيو')}${a('cart', 'السلة', n ? ` <span class="count">${n}</span>` : '')}${a('branches', 'الفروع')}${a('track', 'تتبع طلبك')}</nav>
      <a class="hot" href="tel:${HOTLINE}">الخط الساخن <b class="en" dir="ltr">${HOTLINE}</b></a></div></header>${Store.db.accepting && !Store.db.samplePrices ? '' : `<div class="demo"><div class="wrap">${Store.db.accepting ? 'الأسعار المعروضة تجريبية لسه.' : `التطبيق لسه تحت التجربة ومابيستقبلش طلبات، والأسعار مش نهائية. للطلب كلمنا على ${HOTLINE}.`}</div></div>`}`;
  }
  function bottom(route) {
    const n = cartCount();
    const a = (r, i, t, extra = '') => `<a href="#${r}"${route === r ? ' aria-current="page"' : ''}>${icon(i)}${t}${extra}</a>`;
    const nav = ['product', 'checkout', 'done', 'book'].includes(route) ? '' : `<nav class="nav" aria-label="التنقل الرئيسي">${a('home', 'home', 'الرئيسية')}${a('menu', 'menu', 'المنيو')}${a('cart', 'cart', 'السلة', n ? `<span class="count">${n}</span>` : '')}${a('branches', 'pin', 'الفروع')}</nav>`;
    const foot = ['home', 'branches', 'channels'].includes(route) ? `<footer class="foot-site"><div class="wrap"><strong>الحلواني خالد عمر، 24 فرع في إسكندرية</strong>
      <nav aria-label="روابط"><a href="#track">تتبع طلبك</a><a href="#channels">قنواتنا الرسمية</a><a href="#staff">دخول الموظفين</a></nav><span>الخط الساخن <b class="en" dir="ltr">${HOTLINE}</b></span></div></footer>` : '';
    return foot + nav;
  }

  const active = () => Store.mine().filter((o) => !['done', 'cancelled'].includes(o.status));

  // بانر الصور في أول الرئيسية
  function slider() {
    const b = Store.db.banner, all = slideItems().map((p) => ({ pic: photo(p), tag: p.best ? 'الأكثر مبيعًا' : 'جديد', cls: p.best ? 'goldbg' : 'red', title: esc(p.name), extra: `<span class="cost">${p.cut ? `<s>${money(p.price)}</s> ` : ''}<b>${money(p.now)}</b> <small>${esc(p.unit)}</small></span>`, go: Store.branchOnly(p) ? `<a class="btn on-red" href="#book-${esc(p.id)}">الحجز من الفرع</a>` : `<a class="btn on-red" href="#product-${esc(p.id)}">اطلبه</a>` }));
    if (b.on) all.unshift({ pic: b.cat === 'gateau' ? 'img/hero.jpg' : img((CATS.find((c) => c.id === b.cat) || CATS[1]).img), tag: esc(b.tag), cls: 'goldbg', title: esc(b.title), extra: '', go: `<button class="btn on-red" data-act="cat" data-id="${esc(b.cat)}">${b.cat === 'cake' ? 'شوف التورت' : 'شوف القسم'}</button>` });
    if (!all.length) return '';
    const many = all.length > 1; ui.slide = Math.min(ui.slide, all.length - 1);
    return `<section class="slider${many ? '' : ' one'}" aria-roledescription="carousel" aria-label="العروض والأكثر مبيعًا والجديد"><div class="reel" id="reel">${all.map((s, i) => `<article class="hero" role="group" aria-roledescription="slide" aria-label="${i + 1} من ${all.length}"><div class="shot"><img src="${s.pic}" alt="" ${i > 1 ? 'loading="lazy"' : ''}>${s.tag ? `<span class="tag ${s.cls}">${s.tag}</span>` : ''}</div><div class="txt"><h2>${s.title}</h2><div class="act">${s.extra}${s.go}</div></div></article>`).join('')}</div>
      ${many ? `<div class="dots"><button class="hold" data-act="hold" aria-label="${ui.still ? 'شغّل حركة البانر' : 'وقّف حركة البانر'}">${icon(ui.still ? 'play' : 'pause')}</button>${all.map((s, i) => `<button class="dot" data-act="slide" data-d="${i}" aria-label="الصورة ${i + 1}"${i === ui.slide ? ' aria-current="true"' : ''}></button>`).join('')}</div>` : ''}</section>`;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function goTo(i, jump) {
    const reel = $('#reel'); if (!reel || !reel.children[i]) return;
    const a = reel.getBoundingClientRect(), s = reel.children[i].getBoundingClientRect();
    reel.scrollBy({ left: s.left + s.width / 2 - a.left - a.width / 2, behavior: jump || calm.matches ? 'instant' : 'smooth' });
  }
  // بعد كل رسم للشاشة: نرجّع البانر لنفس الصورة، ونتابع السحب بالإيد
  function after(route) {
    const reel = route === 'home' && $('#reel'); if (!reel) return;
    if (ui.slide) goTo(ui.slide, true);
    reel.addEventListener('scroll', () => {
      const a = reel.getBoundingClientRect(), mid = a.left + a.width / 2; let at = 0, gap = Infinity;
      [...reel.children].forEach((c, i) => { const s = c.getBoundingClientRect(), d = Math.abs(s.left + s.width / 2 - mid); if (d < gap) { gap = d; at = i; } });
      if (at === ui.slide) return; ui.slide = at;
      document.querySelectorAll('.dot').forEach((d, i) => { if (i === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }, { passive: true });
    reel.addEventListener('pointerdown', () => { touched = Date.now(); });
  }
  let touched = 0;
  setInterval(() => {
    const box = $('.slider:not(.one)');
    if (!box || ui.still || calm.matches || document.hidden || Date.now() - touched < 10000 || box.matches(':hover') || box.contains(document.activeElement) || box.getBoundingClientRect().bottom < 0) return;
    goTo((ui.slide + 1) % $('#reel').children.length);
  }, 5000);
  const shelf = (title, items) => (items.length ? `<section class="stack"><div class="between"><h2>${title}</h2><button class="btn plain sm" data-act="cat" data-id="all">كل المنيو</button></div><div class="grid">${items.slice(0, 8).map(card).join('')}</div></section>` : '');

  const views = {
    home() {
      const live = active()[0], top = slider();
      return `<div class="wrap gap">
        ${top ? '<h1 class="sr">الحلواني خالد عمر</h1>' + top : '<h1>أهلًا بيك في محطة الحلويات</h1>'}
        ${live ? `<a class="live" href="#track">${icon('track')}<span class="grow"><b>طلبك رقم ${live.id}</b><br><span class="soft">${STATUS[live.status]}</span></span><span class="gold">تابعه</span></a>` : ''}
        <section class="stack"><h2>الأقسام</h2><div class="cats">${cats().map((c) => `<a href="#menu" data-act="cat" data-id="${c.id}"><img src="${img(c.img)}" alt="">${c.name}</a>`).join('')}</div></section>
        ${shelf('الأكثر مبيعًا', starred('best'))}
        ${shelf('وصل جديد', starred('fresh'))}
        <a class="cafe" ${cats().some((c) => c.id === "cafe") ? `href="#menu" data-act="cat" data-id="cafe"` : `href="#branches"`}><img src="img/cappuccino.jpg" alt=""><span class="grow"><span class="tag red">جديد</span><h2>خالد كافيه</h2><span>حاليًا في فرع الكيلو 21 بجانب زورو كافيه</span></span></a>
        <div class="links"><a class="card" href="#track">${icon('track')}تتبع طلبك</a><a class="card" href="#channels">${icon('shield')}قنواتنا الرسمية</a></div>
      </div>`;
    },
    menu() {
      return `<div class="wrap stack">${titleBar('المنيو')}
        <div class="menu stack"><aside class="stack"><label class="f" for="q">ابحث في المنيو<input id="q" type="search" value="${esc(ui.q)}" placeholder="بتدور على إيه؟" autocomplete="off"></label>
        <div class="chips" role="group" aria-label="الأقسام">${[{ id: 'all', name: 'الكل' }, ...cats()].map((c) => `<button data-act="filter" data-id="${c.id}" aria-pressed="${ui.cat === c.id}">${c.name}</button>`).join('')}</div></aside>
        <div id="results" aria-live="polite">${results()}</div></div></div>`;
    },
    product(id) {
      const p = Store.product(id);
      if (!p) return missing('الصنف ده مش موجود');
      if (ui.pid !== id) { ui.pid = id; ui.qty = 1; ui.note = Store.cart.notes[id] || ''; }
      const cake = Store.branchOnly(p), cat = CATS.find((c) => c.id === p.cat);
      return `<div class="wrap stack"><a class="icon-btn light" href="#menu" aria-label="رجوع للمنيو">${icon('back')}</a>
        <div class="pd"><img src="${photo(p)}" alt="${esc(p.name)}"><div class="stack">
          <span class="gold">${cat ? cat.name : ''}</span><h1>${esc(p.name)}</h1><p class="soft">${esc(p.unit)}</p><div style="font-size:28px">${priceTag(p)}</div>${p.cut ? `<span class="tag red" style="justify-self:start">خصم اليوم ${p.cut}%</span>` : ""}
          ${cake ? `<div class="note">التورت بتتحجز من الفرع نفسه، عشان تختار المقاس والكتابة وميعاد الاستلام مع زمايلنا هناك.${p.grp === "التورت المقاسات" ? "<br>إضافة صورة 75 ج.م، وحشو مكسرات 100 ج.م، والاتنين من غير خصم." : ""}</div>`
            : `<div class="between card"><b>${byKilo(p) ? "الكمية بالكيلو" : "الكمية"}</b><span class="qty"><button data-act="qty" data-d="1" aria-label="زوّد">+</button><b id="qty" aria-live="polite">${ui.qty}</b><button data-act="qty" data-d="-1" aria-label="قلّل">−</button></span></div>
            <label class="f" for="pnote">ملاحظات على الطلب<textarea id="pnote" rows="2" maxlength="200" placeholder="مثلًا: تغليف هدية">${esc(ui.note)}</textarea></label>`}
          <div class="buybar">${cake ? `<a class="btn big" href="#book-${esc(p.id)}">الحجز من الفرع</a>` : p.on ? `<button class="btn big" data-act="buy" data-id="${esc(p.id)}">أضف للسلة</button>` : '<button class="btn big" disabled>خلص النهارده</button>'}</div>
        </div></div></div>`;
    },
    book(id) {
      const p = Store.product(id);
      if (!p || !Store.branchOnly(p)) return missing('الصنف ده مش من أصناف الحجز');
      return `<div class="wrap stack">${titleBar('الحجز من الفرع', '', '#product-' + esc(p.id))}
        <div class="split stack"><div class="stack"><h2>اختار أقرب فرع ليك</h2><label class="f" for="bq">ابحث باسم الفرع<input id="bq" type="search" value="${esc(ui.bq)}" placeholder="مثلًا: سموحة" autocomplete="off"></label><div id="blist" class="stack">${branchList()}</div></div>
        <aside class="stack" style="order:-1"><div class="section stack"><img src="${photo(p)}" alt="" style="border-radius:24px;aspect-ratio:1.6;object-fit:cover;width:100%"><div class="between"><h3>${esc(p.name)}</h3>${priceTag(p)}</div>
          <p>روح للفرع اللي يناسبك، واختار المقاس والكتابة وميعاد الاستلام. الحجز والدفع المقدم جوه الفرع بس.</p>
          <a class="btn line" href="tel:${HOTLINE}">${icon('phone')}اسأل الأول على <span class="en" dir="ltr">${HOTLINE}</span></a></div>
          <p class="note">مابنطلبش أي تحويل فلوس لحجز تورتة. لو حد طلب منك كده، يبقى مش إحنا. <a href="#channels" style="color:var(--red);font-weight:700">قنواتنا الرسمية</a></p></aside></div></div>`;
    },
    cart() {
      const ls = Store.lines(), n = cartCount();
      if (!n) return `<div class="wrap">${titleBar('السلة')}<div class="empty">${icon('cart')}<h2>السلة فاضية</h2><p class="soft">اختار من المنيو وحلّي يومك</p><a class="btn" href="#menu">افتح المنيو</a></div></div>`;
      return `<div class="wrap stack">${titleBar('السلة', `${ls.length === 1 ? "صنف واحد" : ls.length === 2 ? "صنفين" : `${ls.length} ${ls.length > 10 ? "صنف" : "أصناف"}`} في السلة`)}
        <div class="split stack"><div class="stack">${ls.map(({ p, qty, note }) => `<div class="card line-item"><img src="${photo(p)}" alt=""><div><h3>${esc(p.name)}</h3><span class="soft">${p.cut ? `<s>${money(p.price)}</s> ` : ""}${money(p.now)}، ${esc(p.unit)}</span>${note ? `<br><span class="gold">${esc(note)}</span>` : ''}</div>
          <span class="qty"><button data-act="line" data-id="${esc(p.id)}" data-d="1" aria-label="زوّد ${esc(p.name)}">+</button><b>${qty}</b><button data-act="line" data-id="${esc(p.id)}" data-d="-1" aria-label="قلّل ${esc(p.name)}">−</button></span></div>`).join('')}</div>
        <aside class="stack">${summary('delivery', true)}<a class="btn big" href="#checkout">كمّل الطلب</a></aside></div></div>`;
    },
    checkout() {
      if (!cartCount()) return views.cart();
      const d = Store.cart.draft, mode = d.mode || 'delivery';
      const gone = mode === 'pickup' && d.branch ? Store.missing(d.branch, Store.lines().map((l) => l.p.id)) : [];
      return `<div class="wrap stack">${titleBar('تأكيد الطلب', '', '#cart')}
        <form id="checkout" class="split stack" novalidate><div class="stack">
          <h2>تستلم إزاي؟</h2><div class="pick2"><button type="button" class="opt" data-act="mode" data-id="delivery" aria-pressed="${mode === 'delivery'}">توصيل للبيت</button><button type="button" class="opt" data-act="mode" data-id="pickup" aria-pressed="${mode === 'pickup'}">استلام من الفرع</button></div>
          <label class="f">الاسم<input name="name" id="co-name" autocomplete="name" maxlength="60" value="${esc(d.name)}" placeholder="اسمك"><span class="err" data-err="name"></span></label>
          <label class="f">رقم الموبايل<input name="phone" id="co-phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" maxlength="20" value="${esc(d.phone)}" placeholder="01xxxxxxxxx"><span class="err" data-err="phone"></span></label>
          ${mode === 'delivery' ? `${zones().length ? `<label class="f">منطقة التوصيل<select name="zone" id="co-zone">${zoneOptions(d.zone)}</select><span class="err" data-err="zone"></span></label><p class="soft">منطقتك مش في القايمة؟ كلمنا على <b class="en" dir="ltr">${HOTLINE}</b>.</p>` : ""}<label class="f">العنوان<textarea name="address" id="co-address" rows="3" maxlength="300" autocomplete="street-address" placeholder="المنطقة، الشارع، رقم العمارة والدور">${esc(d.address)}</textarea><span class="err" data-err="address"></span></label>`
            : `<label class="f">الفرع<select name="branch" id="co-branch">${branchOptions(d.branch, 'اختار الفرع')}</select><span class="err" data-err="branch">${gone.length ? `خلص النهارده في الفرع ده: ${gone.map(esc).join('، ')}. اختار فرع تاني أو شيله من السلة.` : ''}</span></label>`}
          <h2>الدفع</h2><div class="opt row" style="border-color:var(--red);background:#fff">${icon('check')}<b>كاش عند الاستلام</b></div>
        </div><aside class="stack">${summary(mode)}<button class="btn big" ${Store.db.accepting ? "" : "disabled"}>${Store.db.accepting ? "اطلب دلوقتي" : "الطلب من التطبيق لسه مافتحش"}</button></aside></form></div>`;
    },
    done(id) {
      const o = Store.mine().find((x) => x.id === Number(id));
      if (!o) return missing('مش لاقيين الطلب ده على الجهاز');
      return `<div class="wrap"><section class="done"><span class="ok">${icon('check')}</span><h1>طلبك وصلنا!</h1>
        <p>${o.mode === 'pickup' ? `الطلب راح لـ${esc(branchName(o.branch))}، وهنكلمك أول ما يجهز.` : 'هنكلمك نأكد الطلب ونبعتهولك لحد البيت.'}</p><div><p>رقم الطلب</p><div class="num en">${o.id}</div></div><p>الإجمالي ${money(Store.total(o))} كاش عند الاستلام</p>
        <a class="btn on-red" href="#track">تابع طلبك</a><a class="btn line" href="#home">رجوع للرئيسية</a><a href="tel:${HOTLINE}" style="color:#fff">محتاج حاجة؟ كلمنا على <b class="en" dir="ltr">${HOTLINE}</b></a></section></div>`;
    },
    track() {
      const mine = Store.mine();
      const o = ui.track ? Store.tracked(ui.track.id) : mine[0];
      return `<div class="wrap stack">${titleBar('تتبع طلبك', '', '#home')}
        <div class="split stack"><div class="stack">${o ? orderTrack(o) : `<div class="empty">${icon('track')}<h2>اكتب بيانات الطلب</h2><p class="soft">رقم الطلب بيظهرلك أول ما تأكد الطلب</p></div>`}</div>
        <aside class="stack"><form id="track" class="section stack" novalidate><h2>دوّر على طلب</h2><label class="f">رقم الطلب<input name="oid" id="tr-id" inputmode="numeric" dir="ltr" style="text-align:right" value="${ui.track ? esc(ui.track.id) : ''}"></label><label class="f">الموبايل اللي طلبت بيه<input name="phone" id="tr-phone" type="tel" dir="ltr" style="text-align:right" value="${ui.track ? esc(ui.track.phone) : ''}"></label><span class="err" role="alert">${ui.trackErr}</span><button class="btn">اعرض الطلب</button></form>
        ${mine.length > 1 ? `<h2>طلباتك من الجهاز ده</h2>${mine.map((m) => `<button class="opt between" data-act="show" data-id="${m.id}" aria-pressed="${!!o && o.id === m.id}"><span>طلب ${m.id}</span>${statusTag(m)}</button>`).join('')}` : ''}</aside></div></div>`;
    },
    branches() {
      return `<div class="wrap stack">${titleBar('فروعنا', '24 فرع في إسكندرية')}<img src="img/store.jpg" alt="من جوه فرع خالد عمر" style="border-radius:24px;width:100%;height:clamp(170px,30vw,340px);object-fit:cover">
        <label class="f" for="bq">ابحث باسم الفرع<input id="bq" type="search" value="${esc(ui.bq)}" placeholder="مثلًا: سموحة" autocomplete="off"></label><div id="blist" class="stack brs">${branchList()}</div></div>`;
    },
    channels() {
      return `<div class="wrap stack narrow">${titleBar('قنواتنا الرسمية', 'دي القنوات الوحيدة اللي بنتواصل معاك منها', '#home')}
        ${CHANNELS.map((c) => `<a class="section row" href="${c.href}" ${c.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} style="text-decoration:none;color:inherit"><span class="icon-btn">${icon(c.icon)}</span><span class="grow"><h2>${c.name}</h2><span class="en" dir="ltr" style="color:var(--red);font-weight:700;overflow-wrap:anywhere">${c.value}</span><br><span class="soft">${c.note}</span></span></a>`).join('')}
        <section class="section stack" style="background:var(--red);border-color:var(--red);color:#fff"><div class="row">${icon('shield')}<h2>مابنطلبش أي تحويل فلوس</h2></div><p>لا فودافون كاش ولا إنستا باي ولا أي دفع أونلاين. الطلبات كاش عند الاستلام، وحجز التورت والدفع المقدم من جوه فروعنا بس.</p><p>لو حد طلب منك تحويل باسمنا، بلّغ عنه وكلمنا على <b class="en" dir="ltr">${HOTLINE}</b>.</p></section></div>`;
    }
  };

  const missing = (t) => `<div class="wrap"><div class="empty">${icon('menu')}<h2>${t}</h2><a class="btn" href="#menu">افتح المنيو</a></div></div>`;
  function results() {
    const q = norm(ui.q);
    const ps = visible().filter((p) => (ui.cat === 'all' || p.cat === ui.cat) && (!q || norm(p.name + " " + grpOf(p)).includes(q)));
    const gs = [...new Set(ps.map(grpOf))];
    return ps.length ? `<div class="gap">${gs.map((g) => `<section class="stack"><h2>${esc(g)}</h2><div class="grid">${ps.filter((p) => grpOf(p) === g).map(card).join('')}</div></section>`).join('')}</div>` : `<div class="empty"><h2>مفيش نتايج</h2><p class="soft">جرّب كلمة تانية أو قسم تاني</p><button class="btn line" data-act="clear">امسح البحث</button></div>`;
  }
  function branchList() {
    const q = ui.bq.trim().replace(/[أإآ]/g, 'ا');
    const bs = BRANCHES.filter((b) => !q || b.name.replace(/[أإآ]/g, 'ا').includes(q));
    if (!bs.length) return '<p class="soft">مفيش فرع بالاسم ده</p>';
    return bs.map((b) => { const shut = Store.db.closed.includes(b.id); return `<div class="card row"><span style="color:var(--red)">${icon('pin')}</span><div class="grow"><h3>${esc(b.name)}</h3>${b.hint ? `<span class="soft">${b.hint}</span><br>` : ''}${b.cafe ? '<span class="tag goldbg">فيه خالد كافيه</span>' : ''}${shut ? '<span class="tag off">مش بيستقبل طلبات دلوقتي</span>' : ''}${b.at ? '' : `<span class="soft">للعنوان كلمنا على ${HOTLINE}</span>`}</div>${b.at ? `<a class="btn line sm" href="https://www.google.com/maps?q=${b.at.join(',')}" target="_blank" rel="noopener" aria-label="موقع فرع ${esc(b.name)} على الخريطة">الموقع</a>` : `<a class="icon-btn" href="tel:${HOTLINE}" aria-label="اتصل بـ${HOTLINE}">${icon('phone')}</a>`}</div>`; }).join('');
  }
  function summary(mode, inCart) {
    const sub = Store.lines().reduce((a, l) => a + l.p.now * l.qty, 0), saved = Store.lines().reduce((a, l) => a + (l.p.price - l.p.now) * l.qty, 0), fee = feeFor(mode, Store.cart.draft.zone);
    return `<div class="sum"><div class="between"><span>المنتجات</span><b>${money(sub)}</b></div>${saved > 0 ? `<div class="between gold"><span>وفّرت من خصم اليوم</span><b>${money(saved)}</b></div>` : ""}<div class="between"><span>${inCart ? 'التوصيل (لو طلبت للبيت)' : 'التوصيل'}</span><b>${fee === null ? 'حسب المنطقة' : fee ? money(fee) : 'مفيش'}</b></div><div class="between t"><span>الإجمالي</span><span>${money(inCart ? sub : sub + fee)}</span></div>${inCart || fee === null ? '<span class="soft">من غير التوصيل</span>' : ''}</div>`;
  }
  function orderTrack(o) {
    const flow = FLOW[o.mode], at = flow.indexOf(o.status), stamp = (s) => { const l = o.log.find((x) => x.s === s); return l ? `<span class="soft">${time(l.t)}</span>` : ''; };
    const steps = o.status === 'cancelled' ? `<div class="note"><b>الطلب ده اتلغى</b>${o.reason ? `<br>السبب: ${esc(o.reason)}` : ''}<br>لو محتاج تطلب تاني كلمنا على ${HOTLINE}.</div>`
      : `<ol class="steps">${flow.map((s, i) => `<li class="${i < at || o.status === 'done' ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}><span>${s === 'done' && o.mode === 'pickup' ? 'استلمته' : s === 'ready' && o.mode === 'pickup' ? 'جاهز للاستلام' : STATUS[s]}</span>${stamp(s)}</li>`).join('')}</ol>`;
    return `<section class="section stack"><div class="between wrapx"><h2>طلب رقم ${o.id}</h2>${statusTag(o)}</div><p class="soft">${o.mode === 'pickup' ? `استلام من ${esc(branchName(o.branch))}` : `توصيل للبيت${o.branch ? ` من ${esc(branchName(o.branch))}` : ''}`}</p>${steps}
      <div class="order">${itemList(o)}<div class="between"><b>الإجمالي</b><span class="price">${money(Store.total(o))}</span></div></div><a class="btn line" href="tel:${HOTLINE}">${icon('phone')}كلمنا بخصوص الطلب</a></section>`;
  }

  const saveDraft = () => { const f = $('#checkout'); if (!f) return; ['name', 'phone', 'zone', 'address', 'branch'].forEach((k) => { if (f.elements[k]) Store.cart.draft[k] = f.elements[k].value; }); Store.saveCart(); };
  const acts = {
    cat(el) { ui.cat = el.dataset.id; ui.q = ''; if (location.hash === '#menu') App.render(); else location.hash = 'menu'; },
    slide(el) { touched = Date.now(); goTo(Number(el.dataset.d)); },
    hold(el) { ui.still = !ui.still; el.innerHTML = icon(ui.still ? 'play' : 'pause'); el.setAttribute('aria-label', ui.still ? 'شغّل حركة البانر' : 'وقّف حركة البانر'); },
    filter(el) { ui.cat = el.dataset.id; document.querySelectorAll('[data-act=filter]').forEach((b) => b.setAttribute('aria-pressed', b === el)); $('#results').innerHTML = results(); },
    clear() { ui.q = ''; ui.cat = 'all'; App.render(); },
    add(el) { addTo(el.dataset.id, 1); App.chrome(); },
    qty(el) { const p = Store.product(ui.pid); ui.qty = Math.max(step(p), bump(p, ui.qty, el.dataset.d)); $('#qty').textContent = ui.qty; },
    buy(el) { const id = el.dataset.id; if (ui.note.trim()) Store.cart.notes[id] = ui.note.trim(); else delete Store.cart.notes[id]; addTo(id, ui.qty); ui.pid = ''; location.hash = 'menu'; },
    line(el) { const c = Store.cart, id = el.dataset.id, n = bump(Store.product(id), c.lines[id] || 0, el.dataset.d); if (n > 0) c.lines[id] = n; else { delete c.lines[id]; delete c.notes[id]; } Store.saveCart(); App.render(true); },
    mode(el) { saveDraft(); Store.cart.draft.mode = el.dataset.id; Store.saveCart(); App.render(true); },
    show(el) { const id = Number(el.dataset.id); ui.track = { id, phone: Store.cart.mine.find((m) => m.id === id).phone }; ui.trackErr = ''; App.render(true); scrollTo(0, 0); }
  };
  function addTo(id, n) {
    const p = Store.product(id); if (!p || !p.on || Store.branchOnly(p)) return;
    Store.cart.lines[id] = Math.min(99, (Store.cart.lines[id] || 0) + n); Store.saveCart(); toast(`اتضاف ${byKilo(p) ? qtyText(n, p.unit) + " " : ""}${p.name} للسلة`);
  }
  function input(e) {
    if (e.target.id === 'q') { ui.q = e.target.value; $('#results').innerHTML = results(); }
    if (e.target.id === 'bq') { ui.bq = e.target.value; $('#blist').innerHTML = branchList(); }
    if (e.target.id === 'pnote') ui.note = e.target.value;
    if (e.target.closest('#checkout')) { saveDraft(); if (['branch', 'zone'].includes(e.target.name) && e.type === 'change') App.render(true); }
  }
  async function submit(f) {
    if (f.id === 'track') {
      const id = Number(latin(f.elements.oid.value).replace(/\D/g, '')), phone = cleanPhone(f.elements.phone.value);
      if (await Store.track(id, phone)) { ui.track = { id, phone }; ui.trackErr = ''; } else { ui.track = null; ui.trackErr = 'مفيش طلب بالرقم والموبايل دول. راجعهم وجرّب تاني.'; const v = [f.elements.oid.value, f.elements.phone.value]; App.render(true); $('#tr-id').value = v[0]; $('#tr-phone').value = v[1]; return; }
      App.render(true); return;
    }
    if (f.id === 'checkout') {
      saveDraft();
      const d = Store.cart.draft, mode = d.mode || 'delivery', phone = cleanPhone(d.phone), ls = Store.lines();
      const gone = mode === 'pickup' && d.branch ? Store.missing(d.branch, ls.map((l) => l.p.id)) : [];
      const shut = Store.db.closed.includes(d.branch);
      const ok = check(f, [...(mode === 'delivery' && feeFor(mode, d.zone) === null ? [['zone', true, 'اختار منطقتك عشان نحسب التوصيل']] : [['zone', false, '']]), ['name', (d.name || '').trim().length < 2, 'اكتب اسمك'], ['phone', !okPhone(phone), 'اكتب رقم موبايل مصري صحيح من 11 رقم'],
        mode === 'delivery' ? ['address', (d.address || '').trim().length < 8, 'اكتب العنوان بالتفصيل عشان نوصلك'] : ['branch', !d.branch || shut || gone.length > 0, gone.length ? `خلص النهارده في الفرع ده: ${gone.join('، ')}. اختار فرع تاني أو شيله من السلة.` : 'اختار الفرع اللي هتستلم منه']]);
      if (!ok || !ls.length) return;
      const btn = $('.btn.big', f); btn.disabled = true; btn.textContent = 'بنبعت الطلب…';
      const o = await Store.place({ sub: String(Math.round(ls.reduce((a, l) => a + l.p.now * l.qty, 0) * 100) / 100), fee: String(feeFor(mode, d.zone)), zone: mode === 'delivery' ? d.zone || '' : '', mode, name: d.name.trim(), phone, address: (d.address || '').trim(), branch: d.branch, items: ls.map((l) => ({ id: l.p.id, qty: l.qty, note: l.note })) });
      if (!o) { App.render(true); return; }
      const c = Store.cart; c.lines = {}; c.notes = {}; Store.saveCart();
      ui.track = null; ui.trackErr = ''; location.hash = 'done-' + o.id;
    }
  }
  return { views, top, bottom, acts, input, submit, after };
})();
