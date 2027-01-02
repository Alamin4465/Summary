// features.js — মাসিক বাজেট, লোন রিমাইন্ডার, অ্যাপ লক (PIN)
(function () {
  const PIN_KEY = 'appPinHash';
  const BIO_KEY = 'appBioId';
  const PAT_KEY = 'appPatternHash';
  const isLockOn = () => !!(localStorage.getItem(PIN_KEY) || localStorage.getItem(PAT_KEY));
  const removeLock = () => [PIN_KEY, PAT_KEY, BIO_KEY].forEach(k => localStorage.removeItem(k));
  let userRef = null, unsubs = [], budgets = {}, reminders = [], spent = {}, categories = [], view = null;
  const warned = new Set();

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bn = n => Number(n || 0).toLocaleString('bn-BD', { maximumFractionDigits: 2 });
  const today = () => new Date().toLocaleDateString('en-CA');
  const save = (field, value) => userRef.set({ [field]: value }, { mergeFields: [field] })
    .catch(e => alert('সেভ হয়নি: ' + e.message));

  const style = document.createElement('style');
  style.textContent = `
    .fx-back{position:fixed;inset:0;z-index:99990;background:var(--bg-gradient);display:flex;align-items:center;justify-content:center;padding:14px}
    .fx-box{background:var(--glass-bg);border:1px solid var(--glass-border);color:var(--text-primary);border-radius:16px;padding:24px 18px;width:100%;max-width:420px;max-height:90vh;overflow-y:auto;box-sizing:border-box;box-shadow:0 8px 32px rgba(0,0,0,.2);text-align:center}
    .fx-box .form-input,.fx-box .form-button{width:100%;margin:6px auto 0;box-sizing:border-box}
    .fx-bar{height:8px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden;margin:6px 0}.fx-bar i{display:block;height:100%}
    .fx-item{background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:10px;padding:10px;margin-bottom:10px;text-align:left}
    #fx-lock{z-index:100000;background:var(--bg-gradient)}
    .fx-switch-row{flex:1 1 100%;background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:10px;padding:10px 14px;color:var(--text-primary);font-weight:600;font-size:14px}
    .fx-switch-head{display:flex;align-items:center;justify-content:space-between}
    .fx-switch{position:relative;display:inline-block;width:46px;height:26px}.fx-switch input{opacity:0;width:0;height:0}
    .fx-switch span{position:absolute;inset:0;background:#4b5563;border-radius:26px;cursor:pointer;transition:.3s}
    .fx-switch span:before{content:"";position:absolute;width:20px;height:20px;left:3px;bottom:3px;background:#fff;border-radius:50%;transition:.3s}
    .fx-switch input:checked+span{background:#10b981}.fx-switch input:checked+span:before{transform:translateX(20px)}
    .fx-pad{display:grid;grid-template-columns:repeat(3,64px);gap:18px;justify-content:center;margin:12px 0;touch-action:none;user-select:none}
    .fx-pad i{width:64px;height:64px;border-radius:50%;border:2px solid var(--glass-border);background:var(--glass-bg);display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;color:#fff}
    .fx-pad i.on{background:#10b981}
    .fx-pad{position:relative;width:max-content;margin:12px auto}.fx-pad svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    #fx-toast{position:fixed;left:12px;right:12px;bottom:80px;z-index:99980;background:var(--danger-dark);color:#fff;padding:12px;border-radius:10px;white-space:pre-line;font-weight:600}`;
  document.head.appendChild(style);

  function toast(msg) {
    let t = document.getElementById('fx-toast');
    if (!t) {
      t = document.body.appendChild(document.createElement('div'));
      t.id = 'fx-toast';
      t.onclick = () => t.remove();
    }
    t.textContent += (t.textContent ? '\n' : '') + msg;
  }

  function modal(html) {
    close();
    view = document.body.appendChild(document.createElement('div'));
    view.className = 'fx-back';
    view.innerHTML = `<div class="fx-box">${html}<button type="button" class="form-button" data-close>বন্ধ করুন</button></div>`;
    view.querySelector('[data-close]').onclick = close;
    return view;
  }
  function close() { view?.remove(); view = null; }

  // ---------- মাসিক বাজেট ----------
  function showBudget() {
    const names = [...new Set([...categories, ...Object.keys(budgets)])];
    const m = modal('<h2 class="titel">মাসিক বাজেট</h2>' + (names.map((n, i) => {
      const limit = budgets[n] || 0, used = spent[n] || 0;
      const pct = limit ? used / limit * 100 : 0;
      const color = pct >= 100 ? '#ef4444' : pct >= 80 ? '#eab308' : '#22c55e';
      return `<div class="fx-item"><b>${esc(n)}</b><br><small>খরচ ${bn(used)} ৳${limit ? ` / ${bn(limit)} ৳, ${used > limit ? 'বেশি ' + bn(used - limit) : 'বাকি ' + bn(limit - used)} ৳` : ''}</small>
        <div class="fx-bar"><i style="width:${Math.min(pct, 100)}%;background:${color}"></i></div>
        <input class="form-input" type="number" min="0" data-i="${i}" value="${limit || ''}" placeholder="মাসের সীমা (৳)"></div>`;
    }).join('') || '<p>আগে ব্যয় ক্যাটাগরি যোগ করুন।</p>') + '<button type="button" class="form-button" data-save>সেভ করুন</button>');
    m.querySelector('[data-save]').onclick = () => {
      const next = {};
      m.querySelectorAll('[data-i]').forEach(el => { if (+el.value > 0) next[names[el.dataset.i]] = +el.value; });
      budgets = next; warned.clear(); save('budgets', next); close(); checkBudget();
    };
  }

  function checkBudget() {
    Object.entries(budgets).forEach(([name, limit]) => {
      const pct = (spent[name] || 0) / limit * 100;
      const level = pct > 100 ? 100 : pct >= 80 ? 80 : 0;
      if (!level || warned.has(name + level)) return;
      warned.add(name + level);
      toast(level === 100 ? `🚨 ${name}: বাজেট ছাড়িয়ে গেছে` : `⚠️ ${name}: বাজেটের ${bn(Math.round(pct))}% খরচ হয়েছে`);
    });
  }

  // ---------- লোন রিমাইন্ডার ----------
  const daysLeft = d => Math.round((new Date(d) - new Date(today())) / 86400000);
  const when = d => { const n = daysLeft(d); return n < 0 ? `${bn(-n)} দিন পার হয়ে গেছে` : n === 0 ? 'আজ' : `${bn(n)} দিন বাকি`; };

  function showReminders() {
    const m = modal(`<h2 class="titel">লোন রিমাইন্ডার</h2>
      ${reminders.map((r, i) => `<div class="fx-item"><b>${esc(r.name)}</b> — ${bn(r.amount)} ৳ (${r.type === 'pay' ? 'দিতে হবে' : 'পাবেন'})<br><small>${esc(r.date)}, ${when(r.date)}</small><button type="button" class="form-button btn-success" data-done="${i}">শোধ হয়েছে, সরান</button></div>`).join('')}
      <input class="form-input" id="fx-name" placeholder="কার নাম" autocomplete="off">
      <div id="fx-names"></div>
      <input class="form-input" id="fx-amt" type="number" min="1" placeholder="টাকার পরিমাণ">
      <select class="form-input" id="fx-type"><option value="pay">আমাকে দিতে হবে</option><option value="get">আমি পাবো</option></select>
      <input class="form-input" id="fx-date" type="date">
      <button type="button" class="form-button" data-add>রিমাইন্ডার যোগ করুন</button>`);
    suggestNames(m);
    const val = id => m.querySelector(id).value.trim();
    const update = list => { reminders = list.sort((a, b) => a.date.localeCompare(b.date)); save('loanReminders', reminders); showReminders(); };
    m.querySelectorAll('[data-done]').forEach(b => b.onclick = () => update(reminders.filter((_, i) => i !== +b.dataset.done)));
    m.querySelector('[data-add]').onclick = () => {
      const r = { name: val('#fx-name'), amount: +val('#fx-amt'), type: val('#fx-type'), date: val('#fx-date') };
      if (!r.name || !(r.amount > 0) || !r.date) return alert('সব ঘর পূরণ করুন।');
      update([...reminders, r]);
    };
  }

  // নামের ঘরে ক্লিক করলে আগের লোনের নাম আর বাকি টাকা দেখায়
  async function suggestNames(m) {
    const input = m.querySelector('#fx-name');
    const box = m.querySelector('#fx-names');
    let people = null;

    const show = () => {
      if (!people) return;
      const typed = input.value.trim().toLowerCase();
      box.innerHTML = '';
      people.filter(([name]) => name.toLowerCase().includes(typed)).forEach(([name, due]) => {
        const b = box.appendChild(document.createElement('button'));
        b.type = 'button';
        b.className = 'form-button';
        b.textContent = due > 0 ? `${name} — বাকি ${bn(due)} ৳` : name;
        b.onclick = () => {
          input.value = name;
          if (due > 0) {
            m.querySelector('#fx-amt').value = due;
            m.querySelector('#fx-type').value = 'pay';
          }
          box.innerHTML = '';
        };
      });
      if (!people.length) box.innerHTML = '<small>আগের কোনো লোনের নাম নেই, নিজে লিখুন।</small>';
    };
    input.onfocus = input.onclick = input.oninput = show;

    try {
      const snap = await userRef.collection('transactions').where('category', 'in', ['লোন গ্রহণ', 'লোন পরিশোধ']).get();
      const due = new Map();
      snap.forEach(d => {
        const t = d.data();
        const name = String(t.name || '').trim();
        if (!name) return;
        const amount = Number(t.amount) || 0;
        due.set(name, (due.get(name) || 0) + (t.category === 'লোন গ্রহণ' ? amount : -amount));
      });
      people = [...due].sort((a, b) => b[1] - a[1]);
      if (document.activeElement === input) show();
    } catch (e) {
      console.error('Loan names error:', e);
    }
  }

  function checkReminders() {
    reminders.filter(r => daysLeft(r.date) <= 3).forEach(r => {
      if (warned.has('r' + r.name + r.date)) return;
      warned.add('r' + r.name + r.date);
      toast(`🔔 ${r.name}: ${bn(r.amount)} ৳ ${r.type === 'pay' ? 'দিতে হবে' : 'পাবেন'} — ${when(r.date)}`);
    });
  }

  // ---------- অ্যাপ লক ----------
  async function hash(pin) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // ফোনের ফিঙ্গারপ্রিন্ট (WebAuthn): আঙুলের ছাপ ফোনেই থাকে, অ্যাপ পায় না
  const random = n => crypto.getRandomValues(new Uint8Array(n));

  async function enableFinger() {
    if (!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable()) {
      return alert('এই ফোন বা ব্রাউজারে ফিঙ্গারপ্রিন্ট পাওয়া যাচ্ছে না।');
    }
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: random(32),
        rp: { name: 'আয়-ব্যয় হিসাব' },
        user: { id: random(16), name: 'app-lock', displayName: 'অ্যাপ লক' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000
      } });
      localStorage.setItem(BIO_KEY, btoa(String.fromCharCode(...new Uint8Array(cred.rawId))));
      alert('ফিঙ্গারপ্রিন্ট চালু হয়েছে।');
    } catch (e) {
      alert('ফিঙ্গারপ্রিন্ট চালু হয়নি।');
    }
  }

  async function checkFinger() {
    const id = Uint8Array.from(atob(localStorage.getItem(BIO_KEY)), c => c.charCodeAt(0));
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: random(32),
        allowCredentials: [{ type: 'public-key', id }],
        userVerification: 'required',
        timeout: 60000
      } });
      document.getElementById('fx-lock')?.remove();
    } catch (e) { /* বাতিল করলে PIN দিয়ে খোলা যাবে */ }
  }

  // ৯ বিন্দুর প্যাটার্ন: আঙুল টেনে কমপক্ষে ৪টি বিন্দু
  function patternPad(onDone) {
    const pad = document.createElement('div');
    pad.className = 'fx-pad';
    pad.innerHTML = [...Array(9)].map((_, i) => `<i data-dot="${i}"></i>`).join('');
    let path = [], drawing = false, points = [];
    // আঙুলের পথে দাগ
    const svg = pad.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    const line = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'polyline'));
    Object.entries({ fill: 'none', stroke: '#10b981', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      .forEach(([k, v]) => line.setAttribute(k, v));
    const draw = e => {
      const box = pad.getBoundingClientRect();
      const tip = e ? [`${e.clientX - box.left},${e.clientY - box.top}`] : [];
      line.setAttribute('points', points.concat(points.length ? tip : []).join(' '));
    };
    const add = e => {
      const dot = document.elementFromPoint(e.clientX, e.clientY);
      if (!drawing || !dot || dot.parentNode !== pad || path.includes(dot.dataset.dot)) return;
      path.push(dot.dataset.dot);
      dot.className = 'on';
      points.push(`${dot.offsetLeft + dot.offsetWidth / 2},${dot.offsetTop + dot.offsetHeight / 2}`);
    };
    const end = () => {
      if (!drawing) return;
      drawing = false;
      const result = path.join('');
      pad.querySelectorAll('i').forEach(d => { d.className = ''; });
      points = []; draw();
      if (result) onDone(result, path.length);
    };
    pad.onpointerdown = e => {
      drawing = true; path = []; points = [];
      pad.setPointerCapture(e.pointerId);
      add(e); draw(e);
    };
    pad.onpointermove = e => { if (drawing) { add(e); draw(e); } };
    pad.onpointerup = pad.onpointercancel = end;
    return pad;
  }

  function lock() {
    if (!isLockOn() || document.getElementById('fx-lock')) return;
    const l = document.body.appendChild(document.createElement('div'));
    l.id = 'fx-lock';
    l.className = 'fx-back';
    l.innerHTML = `<div class="fx-box"><h2 class="titel">🔒 অ্যাপ লক</h2><div data-methods></div><p></p></div>`;
    const methods = l.querySelector('[data-methods]');
    const msg = l.querySelector('p');
    const button = (text, fn) => {
      const b = l.querySelector('.fx-box').appendChild(document.createElement('button'));
      b.type = 'button';
      b.className = 'form-button';
      b.textContent = text;
      b.onclick = fn;
    };

    if (localStorage.getItem(PIN_KEY)) {
      const input = methods.appendChild(document.createElement('input'));
      Object.assign(input, { type: 'password', inputMode: 'numeric', maxLength: 4, placeholder: 'PIN দিন', className: 'form-input' });
      input.oninput = async () => {
        if (input.value.length < 4) return;
        if (await hash(input.value) === localStorage.getItem(PIN_KEY)) return l.remove();
        input.value = '';
        msg.textContent = 'ভুল PIN';
      };
    }
    if (localStorage.getItem(PAT_KEY)) {
      methods.appendChild(patternPad(async p => {
        if (await hash(p) === localStorage.getItem(PAT_KEY)) return l.remove();
        msg.textContent = 'ভুল প্যাটার্ন';
      }));
    }
    if (localStorage.getItem(BIO_KEY)) {
      button('👆 ফিঙ্গারপ্রিন্ট দিয়ে খুলুন', checkFinger);
      checkFinger();
    }
    button('ভুলে গেছি (লগআউট)', async () => {
      await firebase.auth().signOut();
      removeLock();
      location.href = './login.html';
    });
  }

  // PIN বা প্যাটার্ন সেট হওয়ার পর একবার ফিঙ্গার যোগ করার সুযোগ
  function offerFinger() {
    const m = modal(`<h2 class="titel">অ্যাপ লক চালু হয়েছে</h2><p>ফিঙ্গারপ্রিন্টও যোগ করবেন? কাজ না করলে PIN বা প্যাটার্ন দিয়ে ঢোকা যাবে।</p>
      <button type="button" class="form-button" data-add>👆 ফিঙ্গার যোগ করুন</button>`);
    m.querySelector('[data-add]').onclick = async () => { await enableFinger(); close(); };
  }

  function setPin(done) {
    const m = modal(`<h2 class="titel">PIN সেট করুন</h2><input class="form-input" type="password" inputmode="numeric" maxlength="4" placeholder="৪ সংখ্যার PIN (ইংরেজি)">
      <button type="button" class="form-button" data-save>সেভ করুন</button>`);
    m.querySelector('[data-save]').onclick = async () => {
      const pin = m.querySelector('input').value;
      if (!/^\d{4}$/.test(pin)) return alert('৪টি সংখ্যা দিন (ইংরেজি)।');
      localStorage.setItem(PIN_KEY, await hash(pin)); close(); done();
    };
  }

  function setPattern(done) {
    const m = modal('<h2 class="titel">প্যাটার্ন সেট করুন</h2><p>কমপক্ষে ৪টি বিন্দু টানুন</p>');
    const msg = m.querySelector('p');
    let first = '';
    const pad = patternPad(async (p, count) => {
      if (count < 4) { msg.textContent = 'কমপক্ষে ৪টি বিন্দু লাগবে'; return; }
      if (!first) { first = p; msg.textContent = 'আবার একই প্যাটার্ন টানুন'; return; }
      if (p !== first) { first = ''; msg.textContent = 'মেলেনি, নতুন করে টানুন'; return; }
      localStorage.setItem(PAT_KEY, await hash(p)); close(); done();
    });
    msg.after(pad);
  }

  // সেটিংসের টগল সারি: চালু করলে PIN / প্যাটার্ন / ফিঙ্গার যোগ করা যায়
  function lockRow() {
    const row = document.createElement('div');
    row.className = 'fx-switch-row';
    row.innerHTML = `<div class="fx-switch-head"><span><i class="fas fa-lock"></i> অ্যাপ লক</span>
        <label class="fx-switch"><input type="checkbox"><span></span></label></div>
      <div data-options>
        <button type="button" class="form-button" data-pin></button>
        <button type="button" class="form-button" data-pattern></button>
        <button type="button" class="form-button" data-finger></button>
      </div>`;
    const toggle = row.querySelector('input');
    const q = sel => row.querySelector(sel);
    const refresh = () => {
      q('[data-pin]').textContent = localStorage.getItem(PIN_KEY) ? '✅ PIN বদলান' : 'PIN যোগ করুন';
      q('[data-pattern]').textContent = localStorage.getItem(PAT_KEY) ? '✅ প্যাটার্ন বদলান' : 'প্যাটার্ন যোগ করুন';
      q('[data-finger]').textContent = localStorage.getItem(BIO_KEY) ? '✅ ফিঙ্গার যোগ আছে' : 'ফিঙ্গার যোগ করুন';
      q('[data-options]').style.display = toggle.checked && !isLockOn() ? 'block' : 'none';
    };
    toggle.checked = isLockOn();
    toggle.onchange = () => {
      if (!toggle.checked) removeLock();
      refresh();
    };
    q('[data-pin]').onclick = () => setPin(() => { refresh(); offerFinger(); });
    q('[data-pattern]').onclick = () => setPattern(() => { refresh(); offerFinger(); });
    q('[data-finger]').onclick = async () => {
      if (!isLockOn()) return alert('আগে PIN বা প্যাটার্ন যোগ করুন।');
      await enableFinger();
      refresh();
    };
    refresh();
    return row;
  }

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 60000) lock();
  });
  lock();

  // ---------- সেটিংসে বাটন ----------
  new MutationObserver(() => {
    const before = document.getElementById('main-btn-profile');
    if (!before || document.getElementById('fx-btn-0')) return;
    [['মাসিক বাজেট', showBudget], ['লোন রিমাইন্ডার', showReminders]].forEach(([label, fn], i) => {
      const b = document.createElement('button');
      b.id = 'fx-btn-' + i;
      b.className = 'manage-tab-btn';
      b.innerHTML = `<i class="fas ${['fa-wallet', 'fa-bell'][i]}"></i> ${label}`;
      b.style.flex = before.style.flex = '1 1 45%';
      before.parentNode.style.flexWrap = 'wrap';
      b.onclick = () => userRef && fn();
      before.parentNode.insertBefore(b, before);
    });
    before.parentNode.insertBefore(lockRow(), before);
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- ডাটা ----------
  firebase.auth().onAuthStateChanged(user => {
    unsubs.forEach(u => u()); unsubs = []; warned.clear(); close();
    userRef = user ? firebase.firestore().collection('users').doc(user.uid) : null;
    if (!user) return;
    const onError = e => console.error(e);
    unsubs = [
      userRef.onSnapshot(d => {
        budgets = d.data()?.budgets || {};
        reminders = d.data()?.loanReminders || [];
        checkBudget(); checkReminders();
      }, onError),
      userRef.collection('categories').where('type', '==', 'expense')
        .onSnapshot(s => { categories = s.docs.map(d => d.data().name); }, onError),
      userRef.collection('transactions').where('date', '>=', today().slice(0, 8) + '01')
        .onSnapshot(s => {
          spent = {};
          s.forEach(d => {
            const t = d.data();
            if (t.type === 'expense' && t.date <= today().slice(0, 8) + '31') spent[t.category] = (spent[t.category] || 0) + (Number(t.amount) || 0);
          });
          checkBudget();
        }, onError)
    ];
  });
})();
