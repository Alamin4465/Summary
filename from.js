// ============================================
// from.js — সম্পূর্ণ (Realtime + Loan Fix + 3টি ফিক্স)
// ✅ ওয়ালেট ব্যালেন্স দশমিকের পর ঠিক ২ ডিজিট (সব জায়গায়)
// ✅ লেনদেন সেভের পর সাইডবারের সঞ্চয় স্ট্যাটাস রিফ্রেশ
// ✅ transactions-এর জন্য একটাই লিসেনার (Firestore read ১/৩)
// ✅ সেভের পর টাইপ আগের মতো থাকে ও ক্যাটেগরি লিস্ট মিলে থাকে
// ✅ লোন নেম সিলেক্টে অপ্রয়োজনীয় Firestore reads বন্ধ (snapshot থেকে)
// ✅ লোন সাবমিটের পর অটো dropdown refresh (realtime listener থেকে)
// ============================================
//
// সূচিপত্র:
//  সেকশন ০১: গ্লোবাল ভ্যারিয়েবল ও লিসেনার হোল্ডার
//  সেকশন ০২: লিসেনার ক্লিনআপ
//  সেকশন ০৩: HTML এস্কেপ হেল্পার (XSS প্রতিরোধ)
//  সেকশন ০৪: নিজস্ব alert ডায়ালগ (fallback)
//  সেকশন ০৫: MAIN ENTRY — lonefrom()
//     ৫.১  HTML skeleton (৩টি ট্যাব)
//     ৫.২  Firestore রেফারেন্স + DOM এলিমেন্ট
//     ৫.৩  স্ট্যাটাস মেসেজ হেল্পার
//     ৫.৪  সংখ্যা ও তারিখ ফরম্যাটার
//     ৫.৫  সময় ও তুলনা হেল্পার
//     ৫.৬  ক্যাটেগরি লোড
//     ৫.৭  ওয়ালেট লোড
//     ৫.৮  লেনদেন রিয়েলটাইম লিসেনার (একটাই)
//     ৫.৯  লেনদেন ফর্ম সাবমিট
//     ৫.১০ সাম্প্রতিক লেনদেন টেবিল
//     ৫.১১ লোন সেকশন — ডাইনামিক নাম ইনপুট/সিলেক্ট
//     ৫.১২ লোন ফর্ম সাবমিট
//     ৫.১৩ লোন টেবিল ও সারসংক্ষেপ
//     ৫.১৪ ট্রান্সফার টেবিল
//     ৫.১৫ ট্রান্সফার ফর্ম সাবমিট
//     ৫.১৬ প্রাথমিক লোড
//  সেকশন ০৬: ট্যাব সুইচার
// ============================================


// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল ও লিসেনার হোল্ডার
// ============================================
let unsubFormsAuth = null;
let unsubFormsCategories = null;
let unsubFormsWallets = null;
let unsubFormsTransactions = null;


// ============================================
// 📌 সেকশন ০২: লিসেনার ক্লিনআপ
// ============================================
function cleanupFormListeners() {
  [unsubFormsCategories, unsubFormsWallets, unsubFormsTransactions].forEach(fn => {
    if (fn) { try { fn(); } catch (e) {} }
  });
  unsubFormsCategories = null;
  unsubFormsWallets = null;
  unsubFormsTransactions = null;
}


// ============================================
// 📌 সেকশন ০৩: HTML এস্কেপ হেল্পার (XSS প্রতিরোধ)
// ============================================
function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


// ============================================
// 📌 সেকশন ০৪: নিজস্ব alert ডায়ালগ (fallback)
// ============================================
if (typeof window.customAlert !== "function") {
  window.customAlert = function (message) {
    return new Promise((resolve) => {
      const old = document.querySelector(".app-dialog-backdrop");
      if (old) old.remove();

      const backdrop = document.createElement("div");
      backdrop.className = "app-dialog-backdrop";
      backdrop.style.cssText =
        "position:fixed;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;" +
        "justify-content:center;z-index:100000;padding:16px;";

      const box = document.createElement("div");
      box.style.cssText =
        "max-width:360px;width:100%;background:#1f2937;color:#fff;border:1px solid rgba(255,255,255,0.15);" +
        "border-radius:14px;padding:20px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.5);";

      const msg = document.createElement("p");
      msg.textContent = message;
      msg.style.cssText = "margin:0 0 16px;line-height:1.5;white-space:pre-line;";

      const btn = document.createElement("button");
      btn.textContent = "ঠিক আছে";
      btn.style.cssText =
        "width:100%;padding:10px 14px;border:none;border-radius:10px;color:#fff;font-weight:600;" +
        "cursor:pointer;background:#2563eb;";
      btn.addEventListener("click", () => { backdrop.remove(); resolve(true); });

      box.appendChild(msg);
      box.appendChild(btn);
      backdrop.appendChild(box);
      document.body.appendChild(backdrop);
    });
  };
}


// ============================================
// 📌 সেকশন ০৫: MAIN ENTRY — lonefrom()
// ============================================
function lonefrom() {
  if (unsubFormsAuth) {
    try { unsubFormsAuth(); } catch (e) {}
    unsubFormsAuth = null;
  }
  cleanupFormListeners();

  unsubFormsAuth = firebase.auth().onAuthStateChanged(user => {
    if (!user) return;
    const userRef = firebase.firestore().collection("users").doc(user.uid);

    const content = document.getElementById('content');
    if (!content) return;

    // --------------------------------------------
    // 📌 ৫.১) HTML skeleton — ৩টি ট্যাব
    // --------------------------------------------
    content.innerHTML = `
      <h2 class="titel">ফর্ম সেকশন</h2>
      <div class="tabs">
        <button class="tab-btn active" onclick="showFromTab(event, 'fromsaction')">লেনদেন ফর্ম</button>
        <button class="tab-btn" onclick="showFromTab(event, 'Lonesaction')">লোন ফর্ম</button>
        <button class="tab-btn" onclick="showFromTab(event, 'transferTab')">ওয়ালেট ট্রান্সফার</button>
      </div>

      <div id="fromsaction" class="tab-content active" style="display:block;">
        <div class="transaction-container">
          <form id="transactionForm" class="form-column">
            <input class="form-input" type="date" id="date" required>
            <select class="form-input" id="transType" required>
              <option value="">টাইপ নির্বাচন করুন</option>
              <option value="income">আয়</option>
              <option value="expense">ব্যয়</option>
            </select>
            <select class="form-input" id="category" required>
              <option value="">ক্যাটেগরি নির্বাচন করুন</option>
            </select>
            <select class="form-input" id="walletSelect">
              <option value="">ওয়ালেট নির্বাচন করুন</option>
            </select>
            <input class="form-input" type="number" id="amount" placeholder="টাকার পরিমাণ" required min="0.01" step="0.01">
            <button type="submit" class="form-button">সংরক্ষণ করুন</button>
          </form>
        </div>

        <div id="statusMsg"></div>
        <div id="recent-transactions"></div>
      </div>

      <div id="Lonesaction" class="tab-content" style="display: none;">
        <h2 class="titel">লোন গৃহীত ও পরিশোধ</h2>
        <form id="loanForm" class="form-column">
          <input class="form-input" type="date" id="loanDate" required>
          <select class="form-input" id="loanType" required>
            <option value="">ধরণ নির্বাচন করুন</option>
            <option value="loan">লোন গ্রহণ</option>
            <option value="repayment">লোন পরিশোধ</option>
          </select>
        <div id="loanNameContainer">
            <input type="text" placeholder="নাম লিখুন">
        </div>
          <select class="form-input" id="loanWalletSelect" required>
            <option value="">ওয়ালেট নির্বাচন করুন</option>
          </select>
          <input class="form-input" type="number" id="loanAmount" placeholder="উদাহরণ: 5000" required min="0.01" step="0.01">
          <button class="form-button btn-warning" type="submit" id="loanSubmitBtn">এন্ট্রি যুক্ত করুন</button>
        </form>

        <div id="loanStatusMsg" style="text-align:center; font-weight:600; min-height:20px; margin-top:10px;"></div>

        <div style="overflow-x:auto;">
          <table id="loanTable" class="transaction-table" style="margin-top:15px; width: 100%;">
            <thead>
              <tr><th>তারিখ</th><th>নাম</th><th>ধরণ</th><th>ওয়ালেট</th><th>টাকা</th></tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>

        <div id="loanSummary" class="loan-summary"></div>
      </div>

      <div id="transferTab" class="tab-content" style="display: none;">
        <h2 class="titel">ওয়ালেট টু ওয়ালেট ট্রান্সফার</h2>

        <form id="transferForm" class="form-column">
          <input class="form-input" type="date" id="transferDate" required>
          <select class="form-input" id="fromWalletSelect" required>
            <option value="">যে ওয়ালেট থেকে পাঠাবেন</option>
          </select>
          <select class="form-input" id="toWalletSelect" required>
            <option value="">যে ওয়ালেটে জমা হবে</option>
          </select>
          <input class="form-input" type="number" id="transferAmount" placeholder="টাকার পরিমাণ" min="1" step="0.01" required>
          <button type="submit" class="form-button btn-purple" id="transferSubmitBtn">ট্রান্সফার করুন</button>
        </form>

        <div id="transferStatusMsg" style="text-align:center; font-weight:600; min-height:20px; margin-top:10px;"></div>

        <div style="overflow-x:auto; margin-top:15px;">
          <table id="transferTable" class="transaction-table">
            <thead>
              <tr><th>তারিখ</th><th>থেকে</th><th>প্রতি</th><th>টাকা</th></tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    `;


    // --------------------------------------------
    // 📌 ৫.২) Firestore রেফারেন্স + DOM এলিমেন্ট
    // --------------------------------------------
    const db = firebase.firestore();
    const typeSelect = document.getElementById("transType");
    const categorySelect = document.getElementById("category");
    const walletSelect = document.getElementById("walletSelect");
    const statusMsg = document.getElementById("statusMsg");
    const loanStatusMsg = document.getElementById("loanStatusMsg");
    const loanWalletSelect = document.getElementById("loanWalletSelect");

    const transferDate       = document.getElementById("transferDate");
    const fromWalletSelect   = document.getElementById("fromWalletSelect");
    const toWalletSelect     = document.getElementById("toWalletSelect");
    const transferAmount     = document.getElementById("transferAmount");
    const transferStatusMsg  = document.getElementById("transferStatusMsg");

    const transSubmitBtn     = document.querySelector("#transactionForm button[type='submit']");
    const loanSubmitBtn      = document.getElementById("loanSubmitBtn");
    const transferSubmitBtn  = document.getElementById("transferSubmitBtn");

    // runtime state
    let allWallets = [];
    let lastTransactionsSnapshot = null;


    // --------------------------------------------
    // 📌 ৫.৩) স্ট্যাটাস মেসেজ হেল্পার
    // --------------------------------------------
    function setStatus(msg, isError = false) {
      if (!statusMsg) return;
      statusMsg.textContent = msg;
      statusMsg.style.color = isError ? "red" : "green";
      setTimeout(() => { if (statusMsg) statusMsg.textContent = ""; }, 3000);
    }

    function setLoanStatus(msg, isError = false) {
      if (!loanStatusMsg) return;
      loanStatusMsg.textContent = msg;
      loanStatusMsg.style.color = isError ? "red" : "green";
      setTimeout(() => { if (loanStatusMsg) loanStatusMsg.textContent = ""; }, 3000);
    }

    function setTransferStatus(msg, isError = false) {
      if (!transferStatusMsg) return;
      transferStatusMsg.textContent = msg;
      transferStatusMsg.style.color = isError ? "red" : "green";
      setTimeout(() => { if (transferStatusMsg) transferStatusMsg.textContent = ""; }, 3000);
    }


    // --------------------------------------------
    // 📌 ৫.৪) সংখ্যা ও তারিখ ফরম্যাটার
    // --------------------------------------------
    function formatBanglaNumber(number) {
      const engToBn = { 0: '০', 1: '১', 2: '২', 3: '৩', 4: '৪', 5: '৫', 6: '৬', 7: '৭', 8: '৮', 9: '৯' };
      return String(number).replace(/[0-9]/g, d => engToBn[d]);
    }

    // ✅ টাকার অঙ্ক: দশমিকের পর ঠিক ২ ডিজিট, বাংলা সংখ্যায়
    function formatBanglaMoney(number) {
      let n = Number(number);
      if (!Number.isFinite(n)) n = 0;
      n = Math.round(n * 100) / 100;
      if (Object.is(n, -0)) n = 0;
      return formatBanglaNumber(n.toFixed(2));
    }

    function formatDateToBangla(dateStr) {
      if (!dateStr) return "";
      const monthsBn = ["জানুয়ারী", "ফেব্রুয়ারী", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
      const parts = String(dateStr).split("-");
      if (parts.length !== 3) return dateStr;
      const year = formatBanglaNumber(parts[0]);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = formatBanglaNumber(parts[2]);
      if (monthIdx < 0 || monthIdx > 11 || isNaN(monthIdx)) return dateStr;
      return `${day} ${monthsBn[monthIdx]} ${year}`;
    }


    // --------------------------------------------
    // 📌 ৫.৫) সময় ও তুলনা হেল্পার
    // --------------------------------------------
    function timeValue(d) {
      if (d.createdAt) {
        const t = Date.parse(d.createdAt);
        if (!isNaN(t)) return t;
      }
      if (d.timestamp && typeof d.timestamp.toMillis === "function") return d.timestamp.toMillis();
      return 0;
    }

    function compareNewestFirst(a, b) {
      const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (dateCmp !== 0) return dateCmp;
      return timeValue(b) - timeValue(a);
    }


    // --------------------------------------------
    // 📌 ৫.৬) ক্যাটেগরি লোড
    // --------------------------------------------
    function loadCategories(type) {
      if (!type) return;
      if (unsubFormsCategories) { try { unsubFormsCategories(); } catch (e) {} unsubFormsCategories = null; }

      unsubFormsCategories = userRef.collection("categories")
        .where("type", "==", type)
        .onSnapshot(snapshot => {
          categorySelect.innerHTML = '<option value="">ক্যাটেগরি নির্বাচন করুন</option>';
          if (snapshot.empty) {
            categorySelect.innerHTML = '<option value="">কোনো ক্যাটেগরি নেই (সেটিংস থেকে যোগ করুন)</option>';
            return;
          }
          snapshot.docs
            .sort((a, b) => (a.data().name || '').localeCompare(b.data().name || '', 'bn-BD'))
            .forEach(doc => {
              const opt = document.createElement("option");
              opt.value = doc.data().name;
              opt.textContent = doc.data().name;
              opt.dataset.docId = doc.id;
              categorySelect.appendChild(opt);
            });
        }, err => console.error("ক্যাটেগরি লোডে সমস্যা: " + err.message));
    }

    typeSelect.addEventListener("change", () => loadCategories(typeSelect.value));


    // --------------------------------------------
    // 📌 ৫.৭) ওয়ালেট লোড
    // --------------------------------------------
    function loadWallets() {
      if (unsubFormsWallets) { try { unsubFormsWallets(); } catch (e) {} unsubFormsWallets = null; }

      unsubFormsWallets = userRef.collection("wallets")
        .onSnapshot(snapshot => {
          const prevWalletSel     = walletSelect.value;
          const prevLoanWalletSel = loanWalletSelect.value;
          const prevFromWalletSel = fromWalletSelect ? fromWalletSelect.value : "";
          const prevToWalletSel   = toWalletSelect ? toWalletSelect.value : "";
          allWallets = [];

          walletSelect.innerHTML     = '<option value="">ওয়ালেট নির্বাচন করুন</option>';
          loanWalletSelect.innerHTML = '<option value="">ওয়ালেট নির্বাচন করুন</option>';
          if (fromWalletSelect) fromWalletSelect.innerHTML = '<option value="">যে ওয়ালেট থেকে পাঠাবেন</option>';
          if (toWalletSelect)   toWalletSelect.innerHTML   = '<option value="">যে ওয়ালেটে জমা হবে</option>';

          snapshot.docs
            .sort((a, b) => (a.data().name || '').localeCompare(b.data().name || '', 'bn-BD'))
            .forEach(doc => {
              const data = doc.data();
              allWallets.push({ id: doc.id, ...data });

              // ✅ ব্যালেন্স দশমিকের পর ২ ডিজিট
              const label = `${data.name} (${formatBanglaMoney(data.balance)} ৳)`;

              const opt = document.createElement("option");
              opt.value = doc.id;
              opt.textContent = label;
              walletSelect.appendChild(opt);

              const opt3 = document.createElement("option");
              opt3.value = doc.id;
              opt3.textContent = label;
              loanWalletSelect.appendChild(opt3);

              if (fromWalletSelect) {
                const optFrom = document.createElement("option");
                optFrom.value = doc.id;
                optFrom.textContent = label;
                fromWalletSelect.appendChild(optFrom);
              }
              if (toWalletSelect) {
                const optTo = document.createElement("option");
                optTo.value = doc.id;
                optTo.textContent = label;
                toWalletSelect.appendChild(optTo);
              }
            });

          if (prevWalletSel && [...walletSelect.options].some(o => o.value === prevWalletSel))
            walletSelect.value = prevWalletSel;
          if (prevLoanWalletSel && [...loanWalletSelect.options].some(o => o.value === prevLoanWalletSel))
            loanWalletSelect.value = prevLoanWalletSel;
          if (prevFromWalletSel && fromWalletSelect && [...fromWalletSelect.options].some(o => o.value === prevFromWalletSel))
            fromWalletSelect.value = prevFromWalletSel;
          if (prevToWalletSel && toWalletSelect && [...toWalletSelect.options].some(o => o.value === prevToWalletSel))
            toWalletSelect.value = prevToWalletSel;

          renderTransactionsTable();
          renderLoans();
          renderTransfers();
        }, err => console.error("ওয়ালেট লোডে সমস্যা: " + err.message));
    }


    // --------------------------------------------
    // 📌 ৫.৮) লেনদেন রিয়েলটাইম লিসেনার (একটাই)
    // ✅ snapshot আপডেট হলে loan dropdown-ও রিফ্রেশ (৫.১২-এর জন্য)
    // --------------------------------------------
    function loadTransactionsRealtime() {
      if (unsubFormsTransactions) { try { unsubFormsTransactions(); } catch (e) {} unsubFormsTransactions = null; }

      unsubFormsTransactions = userRef.collection("transactions")
        .onSnapshot(snapshot => {
          lastTransactionsSnapshot = snapshot;
          renderTransactionsTable();
          renderLoans();
          renderTransfers();
          // ✅ loan নেম dropdown snapshot থেকে auto-refresh
          if (typeof updateLoanNamesFromSnapshot === 'function') {
            updateLoanNamesFromSnapshot();
          }
        }, err => console.error("Transactions realtime error:", err));
    }

    // placeholder — নিচে ৫.১১-এ define হবে
    let updateLoanNamesFromSnapshot = null;


    // --------------------------------------------
    // 📌 ৫.৯) লেনদেন ফর্ম সাবমিট
    // --------------------------------------------
    document.getElementById("transactionForm").addEventListener("submit", async e => {
      e.preventDefault();
      if (transSubmitBtn) transSubmitBtn.disabled = true;

      try {
        const date = document.getElementById("date").value;
        const type = typeSelect.value;
        const category = categorySelect.value;
        const amount = parseFloat(document.getElementById("amount").value);
        const walletId = walletSelect.value;

        if (!date || !type || !category || !Number.isFinite(amount) || amount <= 0) {
          return customAlert("সব ফিল্ড পূরণ করুন এবং সঠিক পরিমাণ দিন।");
        }
        if (!walletId) {
          return customAlert("ওয়ালেট নির্বাচন করুন!");
        }

        const wallet = allWallets.find(w => w.id === walletId);
        if (type === 'expense' && wallet) {
          const bal = Number(wallet.balance) || 0;
          if (bal < amount) {
            return customAlert(`পর্যাপ্ত ব্যালেন্স নেই! "${wallet.name}"-এ আছে ${formatBanglaMoney(bal)} ৳`);
          }
        }

        const batch = db.batch();
        const transRef = userRef.collection("transactions").doc();

        batch.set(transRef, {
          date, type, category, amount, walletId,
          createdAt: new Date().toISOString()
        });

        const walletRef = userRef.collection("wallets").doc(walletId);
        const delta = type === 'income' ? amount : -amount;
        batch.update(walletRef, { balance: firebase.firestore.FieldValue.increment(delta) });

        await batch.commit();

        // ফর্ম রিসেট — টাইপ আগের মতো রেখে ক্যাটেগরি লিস্ট মিলিয়ে দিই
        e.target.reset();
        typeSelect.value = type;
        loadCategories(type);

        setStatus("লেনদেন সংরক্ষিত হয়েছে ও ওয়ালেট ব্যালেন্স আপডেট হয়েছে");

        // ✅ সাইডবারের সঞ্চয় স্ট্যাটাস রিফ্রেশ
        if (typeof checkTodaySavingFromTransactions === 'function') {
          checkTodaySavingFromTransactions(user.uid);
        }
      } catch (err) {
        customAlert("লেনদেন সেভে সমস্যা: " + err.message);
      } finally {
        if (transSubmitBtn) transSubmitBtn.disabled = false;
      }
    });


    // --------------------------------------------
    // 📌 ৫.১০) সাম্প্রতিক লেনদেন টেবিল (১৫টি)
    // ✅ formatBanglaMoney ব্যবহার (২ দশমিক)
    // --------------------------------------------
    function renderTransactionsTable() {
      if (!lastTransactionsSnapshot) return;
      const container = document.getElementById("recent-transactions");
      if (!container) return;

      const validTypes = ["income", "expense", "transfer"];

      const recent = lastTransactionsSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(d => validTypes.includes(d.type))
        .sort(compareNewestFirst)
        .slice(0, 15);

      let html = `<table class="transaction-table"><thead><tr><th>তারিখ</th><th>টাইপ</th><th>ক্যাটেগরি</th><th>ওয়ালেট</th><th>পরিমাণ</th></tr></thead><tbody>`;

      if (recent.length === 0) {
        html += `<tr><td colspan="5" style="text-align:center; color:#6b7280;">কোনো লেনদেন নেই</td></tr>`;
      }

      recent.forEach(d => {
        let rowClass = "";
        let typeLabel = "";

        if (d.type === "income") { rowClass = "income-row"; typeLabel = "আয়"; }
        else if (d.type === "expense") { rowClass = "expense-row"; typeLabel = "ব্যয়"; }
        else { rowClass = "loan-row"; typeLabel = "ট্রান্সফার"; }

        let walletName = '—';
        if (d.walletId) {
          const w = allWallets.find(x => x.id === d.walletId);
          if (w) walletName = w.name;
        } else if (d.fromWalletName && d.toWalletName) {
          walletName = `${d.fromWalletName} ➔ ${d.toWalletName}`;
        }

        html += `<tr class="${rowClass}">
          <td>${formatDateToBangla(d.date)}</td>
          <td style="white-space:nowrap;">${typeLabel}</td>
          <td>${escapeHtml(d.category)}</td>
          <td>${escapeHtml(walletName)}</td>
          <td>${formatBanglaMoney(d.amount)} ৳</td>
        </tr>`;
      });

      html += "</tbody></table>";
      container.innerHTML = html;
    }


    // --------------------------------------------
    // 📌 ৫.১১) লোন সেকশন — ডাইনামিক নাম ইনপুট/সিলেক্ট
    // ✅ Firestore read ছাড়াই lastTransactionsSnapshot থেকে হিসাব
    // --------------------------------------------
    function renderLoanSection() {
      const container = document.getElementById('loanNameContainer');
      const typeSelectLoan = document.getElementById('loanType');
      const dateInput = document.getElementById('loanDate');
      const amountInput = document.getElementById('loanAmount');
      let nameInput = null;
      let nameSelect = null;

      function createNameInput() {
        container.innerHTML = '';
        nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'form-input';
        nameInput.id = 'loanName';
        nameInput.placeholder = 'নাম লিখুন';
        container.appendChild(nameInput);
        nameSelect = null;
      }

      function createNameSelect(options = []) {
        container.innerHTML = '';
        nameSelect = document.createElement('select');
        nameSelect.className = 'form-input';
        nameSelect.id = 'loanName';

        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'নাম নির্বাচন করুন';
        nameSelect.appendChild(defaultOption);

        if (options.length === 0) {
          const opt = document.createElement('option');
          opt.value = '';
          opt.textContent = 'অপর্যাপ্ত লোন অবশিষ্ট নেই';
          nameSelect.appendChild(opt);
          nameSelect.disabled = true;
        } else {
          options.forEach(name => {
            const opt = document.createElement('option');
            opt.value = name;
            opt.textContent = name;
            nameSelect.appendChild(opt);
          });
          nameSelect.disabled = false;
        }
        container.appendChild(nameSelect);
        nameInput = null;
      }

      function clearNameContainer() {
        container.innerHTML = '';
        nameInput = null;
        nameSelect = null;
      }

      // ✅ snapshot থেকে loan নাম বের করা (কোনো Firestore read নেই)
      function updateLoanNames() {
        const val = typeSelectLoan.value;
        if (val === 'loan') {
          createNameInput();
        } else if (val === 'repayment') {
          // snapshot না থাকলে অপেক্ষা — ৫.৮-এ onSnapshot আসলে auto-refresh হবে
          if (!lastTransactionsSnapshot) {
            createNameSelect([]);
            return;
          }

          const loanBalance = {};
          lastTransactionsSnapshot.forEach(doc => {
            const d = doc.data();
            if (!d.name) return;

            if (d.category === 'লোন গ্রহণ') {
              loanBalance[d.name] = (loanBalance[d.name] || 0) + (Number(d.amount) || 0);
            } else if (d.category === 'লোন পরিশোধ') {
              if (loanBalance[d.name] !== undefined) {
                loanBalance[d.name] -= (Number(d.amount) || 0);
              }
            }
          });

          const remainingNames = Object.keys(loanBalance).filter(n => loanBalance[n] > 0.004);
          createNameSelect(remainingNames);
        } else {
          clearNameContainer();
        }
      }

      // ৫.৮ থেকে auto-refresh হবে
      updateLoanNamesFromSnapshot = () => {
        // শুধু repayment mode-এ থাকলে রিফ্রেশ দরকার
        if (typeSelectLoan.value === 'repayment') {
          updateLoanNames();
        }
      };

      typeSelectLoan.addEventListener('change', updateLoanNames);


      // --------------------------------------------
      // 📌 ৫.১২) লোন ফর্ম সাবমিট
      // ✅ realtime listener (৫.৮) অটো dropdown refresh করবে
      // --------------------------------------------
      document.getElementById('loanForm').addEventListener('submit', async e => {
        e.preventDefault();
        if (loanSubmitBtn) loanSubmitBtn.disabled = true;

        try {
          const loanType = typeSelectLoan.value;
          let name = '';

          if (loanType === 'loan') {
            if (!nameInput) return customAlert("লোন গ্রহণ টাইপ নির্বাচন করুন!");
            name = nameInput.value.trim();
          } else if (loanType === 'repayment') {
            if (!nameSelect || nameSelect.disabled)
              return customAlert("লোন পরিশোধ টাইপ নির্বাচন করুন এবং নাম সিলেক্ট করুন!");
            name = nameSelect.value;
          } else {
            return customAlert("লোনের ধরণ নির্বাচন করুন!");
          }

          const amount = parseFloat(amountInput.value);
          const date = dateInput.value;
          const walletId = loanWalletSelect.value;

          if (!name || !Number.isFinite(amount) || amount <= 0 || !date)
            return customAlert("সব ফিল্ড পূরণ করুন");
          if (!walletId)
            return customAlert("কোন ওয়ালেটে লোন নিচ্ছেন/পরিশোধ করছেন সেটি নির্বাচন করুন!");

          const entryType = (loanType === 'loan') ? 'income' : 'expense';
          const category = (loanType === 'loan') ? 'লোন গ্রহণ' : 'লোন পরিশোধ';

          // লোন পরিশোধে ওয়ালেটের ব্যালেন্স চেক
          if (loanType === 'repayment') {
            const wallet = allWallets.find(w => w.id === walletId);
            if (wallet) {
              const bal = Number(wallet.balance) || 0;
              if (bal < amount) {
                return customAlert(`পর্যাপ্ত ব্যালেন্স নেই! "${wallet.name}"-এ আছে ${formatBanglaMoney(bal)} ৳`);
              }
            }
          }

          const batch = db.batch();
          const transRef = userRef.collection("transactions").doc();

          batch.set(transRef, {
            name, type: entryType, category, amount, date, walletId,
            createdAt: new Date().toISOString()
          });

          const walletRef = userRef.collection("wallets").doc(walletId);
          const delta = (loanType === 'loan') ? amount : -amount;
          batch.update(walletRef, { balance: firebase.firestore.FieldValue.increment(delta) });

          await batch.commit();
          dateInput.value = '';
          amountInput.value = '';
          setLoanStatus("লোন এন্ট্রি সংরক্ষিত হয়েছে ✅");

          // ✅ snapshot update হলে ৫.৮-এ updateLoanNamesFromSnapshot() auto call হবে
        } catch (err) {
          setLoanStatus("লোন এন্ট্রি সেভে সমস্যা: " + err.message, true);
        } finally {
          if (loanSubmitBtn) loanSubmitBtn.disabled = false;
        }
      });

      updateLoanNames();
    }


    // --------------------------------------------
    // 📌 ৫.১৩) লোন টেবিল ও সারসংক্ষেপ
    // ✅ formatBanglaMoney ব্যবহার (২ দশমিক)
    // --------------------------------------------
    function renderLoans() {
      if (!lastTransactionsSnapshot) return;
      const tbody = document.querySelector("#loanTable tbody");
      if (!tbody) return;
      tbody.innerHTML = '';

      const docsArray = lastTransactionsSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .sort(compareNewestFirst);

      let summaryByPerson = {};

      docsArray.forEach(d => {
        if (!["লোন গ্রহণ", "লোন পরিশোধ"].includes(d.category)) return;
        if (!d.name) return;

        const tr = document.createElement('tr');
        const displayDate = d.date ? formatDateToBangla(d.date) : '—';

        if (d.category === 'লোন গ্রহণ') {
          tr.classList.add('loan-taken');
          summaryByPerson[d.name] = summaryByPerson[d.name] || { taken: 0, repaid: 0 };
          summaryByPerson[d.name].taken += Number(d.amount) || 0;
        } else {
          tr.classList.add('loan-repaid');
          summaryByPerson[d.name] = summaryByPerson[d.name] || { taken: 0, repaid: 0 };
          summaryByPerson[d.name].repaid += Number(d.amount) || 0;
        }

        let walletName = '—';
        if (d.walletId) {
          const w = allWallets.find(x => x.id === d.walletId);
          if (w) walletName = w.name;
        }

        tr.innerHTML = `<td>${displayDate}</td><td>${escapeHtml(d.name)}</td><td>${escapeHtml(d.category)}</td><td>${escapeHtml(walletName)}</td><td>${formatBanglaMoney(d.amount || 0)} টাকা</td>`;
        tbody.appendChild(tr);
      });

      // লোন সারসংক্ষেপ
      const summaryDiv = document.getElementById("loanSummary");
      if (summaryDiv) {
        let html = `<h3>📊 লোন সারসংক্ষেপ</h3><table class="transaction-table" style="width:100%; border-collapse: collapse;"><thead><tr class="loan-repaid"><th>নাম</th><th>লোন গ্রহণ</th><th>পরিশোধ</th><th>অবশিষ্ট</th></tr></thead><tbody>`;
        const names = Object.keys(summaryByPerson);
        if (names.length === 0) {
          html += `<tr><td colspan="4" style="text-align:center;">কোনো লোন ডাটা নেই</td></tr>`;
        } else {
          names.forEach(name => {
            const taken = summaryByPerson[name].taken || 0;
            const repaid = summaryByPerson[name].repaid || 0;
            const remain = Math.max(taken - repaid, 0);
            const overPaid = (repaid > taken) ? (repaid - taken) : 0;

            const remainDisplay = remain > 0.004
              ? `${formatBanglaMoney(remain)} টাকা`
              : `<span style="color:#4caf50;font-weight:600;">✅ পরিশোধিত</span>`;

            html += `<tr>
              <td>${escapeHtml(name)}</td>
              <td>${formatBanglaMoney(taken)} টাকা</td>
              <td>${formatBanglaMoney(repaid)} টাকা${overPaid > 0.004 ? ` <small style="color:#f59e0b;">(+${formatBanglaMoney(overPaid)} বেশি)</small>` : ''}</td>
              <td>${remainDisplay}</td>
            </tr>`;
          });
        }
        html += '</tbody></table>';
        summaryDiv.innerHTML = html;
      }
    }


    // --------------------------------------------
    // 📌 ৫.১৪) ট্রান্সফার টেবিল
    // ✅ formatBanglaMoney ব্যবহার (২ দশমিক)
    // --------------------------------------------
    function renderTransfers() {
      const tbody = document.querySelector("#transferTable tbody");
      if (!tbody) return;
      tbody.innerHTML = "";

      if (!lastTransactionsSnapshot || lastTransactionsSnapshot.empty) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#6b7280;">কোনো ট্রান্সফার নেই</td></tr>`;
        return;
      }

      const transferList = lastTransactionsSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(d => d.type === "transfer" || d.category === "ওয়ালেট ট্রান্সফার")
        .sort(compareNewestFirst);

      if (transferList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#6b7280;">কোনো ট্রান্সফার নেই</td></tr>`;
        return;
      }

      transferList.forEach(d => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${formatDateToBangla(d.date)}</td>
          <td>${escapeHtml(d.fromWalletName || '—')}</td>
          <td>${escapeHtml(d.toWalletName || '—')}</td>
          <td>${formatBanglaMoney(Number(d.amount) || 0)} ৳</td>
        `;
        tbody.appendChild(tr);
      });
    }


    // --------------------------------------------
    // 📌 ৫.১৫) ট্রান্সফার ফর্ম সাবমিট
    // --------------------------------------------
    document.getElementById("transferForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (transferSubmitBtn) transferSubmitBtn.disabled = true;

      try {
        const date      = transferDate.value;
        const fromId    = fromWalletSelect.value;
        const toId      = toWalletSelect.value;
        const amount    = parseFloat(transferAmount.value);

        if (!date || !fromId || !toId || !Number.isFinite(amount) || amount <= 0) {
          return customAlert("সব ফিল্ড পূরণ করুন এবং সঠিক পরিমাণ দিন।");
        }
        if (fromId === toId) {
          return customAlert("একই ওয়ালেটে ট্রান্সফার করা যাবে না!");
        }

        const fromWallet = allWallets.find(w => w.id === fromId);
        const toWallet   = allWallets.find(w => w.id === toId);

        if (!fromWallet || !toWallet) {
          return customAlert("ওয়ালেট পাওয়া যায়নি!");
        }

        const fromBalance = Number(fromWallet.balance) || 0;
        if (fromBalance < amount) {
          return customAlert(`পর্যাপ্ত ব্যালেন্স নেই! "${fromWallet.name}"-এ আছে ${formatBanglaMoney(fromBalance)} ৳`);
        }

        const batch = db.batch();
        const transRef = userRef.collection("transactions").doc();

        batch.set(transRef, {
          date,
          type: "transfer",
          category: "ওয়ালেট ট্রান্সফার",
          fromWalletId: fromId,
          toWalletId: toId,
          fromWalletName: fromWallet.name,
          toWalletName: toWallet.name,
          amount,
          createdAt: new Date().toISOString()
        });

        const fromRef = userRef.collection("wallets").doc(fromId);
        batch.update(fromRef, { balance: firebase.firestore.FieldValue.increment(-amount) });

        const toRef = userRef.collection("wallets").doc(toId);
        batch.update(toRef, { balance: firebase.firestore.FieldValue.increment(amount) });

        await batch.commit();
        e.target.reset();
        setTransferStatus("✅ ট্রান্সফার সফল হয়েছে!");
      } catch (err) {
        setTransferStatus("ট্রান্সফারে সমস্যা: " + err.message, true);
      } finally {
        if (transferSubmitBtn) transferSubmitBtn.disabled = false;
      }
    });


    // --------------------------------------------
    // 📌 ৫.১৬) প্রাথমিক লোড
    // --------------------------------------------
    typeSelect.value = 'income';
    loadCategories('income');
    loadWallets();
    loadTransactionsRealtime();
    renderLoanSection();

  }); // ← onAuthStateChanged শেষ
} // ← lonefrom() শেষ


// ============================================
// 📌 সেকশন ০৬: ট্যাব সুইচার
// ============================================
function showFromTab(event, tabId) {
  document.querySelectorAll("#fromsaction, #Lonesaction, #transferTab").forEach(t => t.style.display = "none");
  document.querySelectorAll("#content .tab-btn").forEach(b => b.classList.remove("active"));

  const target = document.getElementById(tabId);
  if (target) target.style.display = "block";
  if (event && event.currentTarget) event.currentTarget.classList.add("active");
}