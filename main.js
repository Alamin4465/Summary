// ============================================
// main.js — সম্পূর্ণ (Fixed Version + Final Polish)
//
// 🆕 নতুন ফিচার:
//  ✅ সেটিংসে ২টি মূল বাটন: [ক্যাটাগরি / ওয়ালেট] ও [সঞ্চয় প্ল্যান]
//     (শুরুতে কোনো অংশ খোলা থাকে না; ক্লিকে খোলে, আবার ক্লিকে বন্ধ)
//  ✅ সঞ্চয় প্ল্যানের দিন ইনপুট (যেমন ৮০/১০০) + ১…N দিনের গ্রিড, ট্যাপ করে টিক (Firestore-এ সেভ)
//  ✅ প্ল্যানের দিন পূর্ণ হলে ওয়ালেট ট্রান্সফার অপশন (আগে ১০০ ফিক্সড ছিল)
//
// 🛡️ ফিক্স (সেকশন অনুযায়ী):
//  সেকশন ০১: expenseAlertInterval ও গ্রিড debounce ভ্যারিয়েবল
//  সেকশন ০২: setInterval leak — পুরনো interval clear + সবসময় ফ্রেশ uid + ট্যাব হিডেনে স্কিপ; লগআউটে state রিসেট
//  সেকশন ০৩: সেকশনের নাম escapeHtml (XSS)
//  সেকশন ০৫: setCategoryType — রঙ inline style দিয়ে, .active শুধু অবস্থা চিহ্ন
//  সেকশন ০৬: নাম escape (XSS), এডিটে ডুপ্লিকেট চেক, ডিলিটে সারাংশ সহ সতর্কতা (লেনদেন/ওয়ালেট অক্ষুণ্ণ),
//            বাটন disable, null-check
//  সেকশন ০৭: নাম/অ্যাকাউন্ট escape, ব্যালেন্স ২ দশমিকে, ডিলিটে ব্যালেন্স সতর্কতা,
//            এডিটে ডুপ্লিকেট চেক ও Cancel করলে পুরো এডিট বাতিল
//  সেকশন ০৮: গ্রিড debounce (২৫০ms); প্ল্যান কমালে প্ল্যানের বাইরের টিক বাদ
//  সেকশন ০৯: ট্রান্সফারের সময় ফ্রেশ ব্যালেন্স পড়া; ✅ { once: true } সরানো — ব্যর্থ হলে বাটন আবার কাজ করে
//  সেকশন ১১: escapeHtml, টাকা ২ দশমিকে দেখানোর হেল্পার formatTaka()
// ============================================
//
// সূচিপত্র:
//  সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
//  সেকশন ০২: AUTH CHECK & INITIALIZATION
//  সেকশন ০৩: SECTION ACTIVATION
//  সেকশন ০৪: 🔧 SETTINGS PAGE (Button Based)
//     ৪.১  loadSettingsPage()      — ২টি মূল বাটন + ম্যানেজ অংশ + সঞ্চয় প্ল্যান অংশের HTML
//     ৪.২  showSettingsMain()      — 🆕 মূল ২টি বাটনের সুইচার (ক্লিকে খোলে/বন্ধ)
//     ৪.৩  showSettingsTab()       — 🔧 ক্যাটাগরি/ওয়ালেট সাব-বাটনের সুইচার (ক্লিকে খোলে/বন্ধ)
//  সেকশন ০৫: TAB & TYPE SWITCHER (আয়/ব্যয় ক্যাটাগরি টাইপ)
//  সেকশন ০৬: CATEGORY FUNCTIONS (Add, Edit, Delete)
//  সেকশন ০৭: WALLET FUNCTIONS (Add, Edit, Delete)
//  সেকশন ০৮: 🆕 SAVINGS PLAN SETTINGS (সঞ্চয় প্ল্যানের দিন)
//     ৮.১  getSavingsPlanDays()    — প্ল্যানের দিন (না থাকলে ডিফল্ট ১০০)
//     ৮.২  renderSavingsDayGrid()  — ১…N দিনের গ্রিড আঁকা
//     ৮.৩  toggleSavingsDay()      — ট্যাপে টিক দেওয়া/তোলা + Firestore সেভ (savingsPlanTicks)
//     ৮.৪  loadSavingsPlanPanel()  — প্ল্যান ও টিক লোড, সম্পন্ন/বাকি দিন দেখানো
//     ৮.৫  saveSavingsPlan()       — দিন সংরক্ষণ (savingsPlanDays)
//  সেকশন ০৯: 🔧 SAVINGS SETTINGS (সাইডবার সঞ্চয় স্ট্যাটাস, ট্রান্সফার মাইলফলক প্ল্যানের দিন অনুযায়ী)
//  সেকশন ১০: SMART DAILY EXPENSE ALERT (গত ৭ দিনের অপ্রয়োজনীয় খরচের গড় তুলনা)
//  সেকশন ১১: UTILITY FUNCTIONS
// ============================================


// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
// ============================================
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;
let expenseAlertInterval = null;    // interval track (leak রোধ)
let _savingsGridDebounce = null;    // গ্রিড রেন্ডার debounce টাইমার
window.currentCategoryList = [];
window.currentWalletList = [];


// ============================================
// 📌 সেকশন ০২: AUTH CHECK & INITIALIZATION
// ============================================
firebase.auth().onAuthStateChanged(user => {
  // লগআউট → সব interval ও state পরিষ্কার
  if (!user) {
    if (expenseAlertInterval) {
      clearInterval(expenseAlertInterval);
      expenseAlertInterval = null;
    }
    savingsSettingsLoadedFor = null;
    currentUser = null;
    window.location.href = "login.html";
    return;
  }
  currentUser = user;

  const initDashboard = () => {
    const dashBtn = document.getElementById('nav-dashboard');
    if (dashBtn && typeof activate === 'function') {
      activate(dashBtn, 'ড্যাশবোর্ড');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard, { once: true });
  } else {
    initDashboard();
  }

  showUserName(user);
  loadSavingsSettings(user.uid);

  // পুরনো interval clear করে নতুন সেট (duplicate হয় না)
  if (expenseAlertInterval) {
    clearInterval(expenseAlertInterval);
    expenseAlertInterval = null;
  }
  checkMonthlyExpenseAlert(user.uid);
  expenseAlertInterval = setInterval(() => {
    // সবসময় বর্তমান ইউজারের uid; ট্যাব হিডেন থাকলে query নয়
    if (currentUser && !document.hidden) {
      checkMonthlyExpenseAlert(currentUser.uid);
    }
  }, 60000);
});

document.addEventListener('DOMContentLoaded', function () {
  const cards = document.querySelectorAll('.summary-card');
  cards.forEach((card, index) => {
    setTimeout(() => {
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, 300 * index);
  });

  const navMap = {
    'nav-dashboard': 'ড্যাশবোর্ড',
    'nav-forms': 'ফর্মস',
    'nav-submit': 'ট্রানজেকশন',
    'nav-filter': 'ফিল্টার',
    'nav-settings': 'সেটিংস'
  };
  Object.keys(navMap).forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', function () {
        activate(this, navMap[id]);
      });
    }
  });

  document.getElementById('user-name')?.addEventListener('click', () => {
    document.querySelectorAll('.menu-button').forEach(btn => btn.classList.remove('active'));
    const content = document.getElementById('content');
    if (content) content.innerHTML = `<h2 class="titel">প্রোফাইল তথ্য</h2><p>লোড হচ্ছে...</p>`;
    if (typeof loadProfileInfo === 'function') loadProfileInfo();
  });
});


// ============================================
// 📌 সেকশন ০৩: SECTION ACTIVATION
// ============================================
function activate(button, sectionName) {
  document.querySelectorAll('.menu-button').forEach(btn => btn.classList.remove('active'));
  if (button) button.classList.add('active');

  const content = document.getElementById('content');
  if (!content) return;
  content.innerHTML = `<h2 class="titel">${escapeHtml(sectionName)}</h2><p>লোড হচ্ছে...</p>`;

  switch (sectionName) {
    case 'প্রোফাইল তথ্য':
      if (typeof loadProfileInfo === 'function') loadProfileInfo();
      break;
    case 'ড্যাশবোর্ড':
      if (typeof loadDashboardSummary === 'function') loadDashboardSummary();
      break;
    case 'ফর্মস':
      if (typeof lonefrom === 'function') lonefrom();
      break;
    case 'ফিল্টার':
      if (typeof transactionFilter === 'function') transactionFilter();
      break;
    case 'ট্রানজেকশন':
      if (typeof loadTransactions === 'function') loadTransactions();
      break;
    case 'সেটিংস':
      loadSettingsPage();
      break;
    default:
      content.innerHTML = `<h2 class="titel">${escapeHtml(sectionName)}</h2><p>এই অংশটি এখনো তৈরি হয়নি।</p>`;
  }
}


// ============================================
// 📌 সেকশন ০৪: 🔧 SETTINGS PAGE (Button Based)
// ============================================

// --------------------------------------------
// 📌 ৪.১) loadSettingsPage — ২টি মূল বাটন + দুই অংশের HTML
// --------------------------------------------
function loadSettingsPage() {
  const content = document.getElementById('content');
  if (!content) return;

  content.innerHTML = `
    <h2 class="titel">সেটিংস</h2>

    <div class="settings-section">

      <!-- মূল ২টি বাটন -->
      <div class="manage-tabs">
        <button class="manage-tab-btn" id="main-btn-manage" onclick="showSettingsMain('manage')">
          <i class="fas fa-sliders-h"></i> ক্যাটাগরি / ওয়ালেট
        </button>
        <button class="manage-tab-btn" id="main-btn-savings" onclick="showSettingsMain('savings')">
          <i class="fas fa-piggy-bank"></i> সঞ্চয় প্ল্যান
        </button>
      </div>

      <!-- ১ম বাটনের অংশ: ক্যাটাগরি / ওয়ালেট ম্যানেজ -->
      <div id="settings-manage-panel" style="display: none;">
        <div class="settings-title">
          <i class="fas fa-cog"></i> সেটিংস ম্যানেজমেন্ট
        </div>

        <div class="manage-tabs">
          <button class="manage-tab-btn" id="tab-btn-category" onclick="showSettingsTab('category')">
            <i class="fas fa-folder-open"></i> ক্যাটাগরি
          </button>
          <button class="manage-tab-btn" id="tab-btn-wallet" onclick="showSettingsTab('wallet')">
            <i class="fas fa-wallet"></i> ওয়ালেট
          </button>
        </div>

        <div id="manage-category-area" style="display: none;">
          <div class="manage-tabs" style="margin-top: 10px;">
            <button class="manage-tab-btn active" id="btn-cat-income" onclick="setCategoryType('income')">আয়</button>
            <button class="manage-tab-btn" id="btn-cat-expense" onclick="setCategoryType('expense')">ব্যয়</button>
          </div>

          <input type="text" id="newCategoryInput" class="form-input" placeholder="নতুন ক্যাটাগরির নাম..." />
          <div class="btn-row">
            <button id="addCategoryBtn" onclick="addNewCategory()" style="background: var(--success-dark);"><i class="fas fa-plus"></i> যোগ করুন</button>
          </div>

          <div id="categoryListContainer" class="settings-list"></div>
        </div>

        <div id="manage-wallet-area" style="display: none;">
          <input type="text" id="newWalletInput" class="form-input" placeholder="নতুন ওয়ালেটের নাম (যেমন: Bkash)..." />
          <input type="text" id="newWalletAccountInput" class="form-input" placeholder="অ্যাকাউন্ট নম্বর (যেমন: 01712345678)..." />
          <div class="btn-row">
            <button id="addWalletBtn" onclick="addNewWallet()" style="background: var(--success-dark);"><i class="fas fa-plus"></i> ওয়ালেট যোগ করুন</button>
          </div>

          <div id="walletListContainer" class="settings-list"></div>
        </div>
      </div>

      <!-- ২য় বাটনের অংশ: সঞ্চয় প্ল্যান -->
      <div id="settings-savings-panel" style="display: none;">
        <div class="settings-title">
          <i class="fas fa-piggy-bank"></i> সঞ্চয় প্ল্যান
        </div>

        <input type="number" id="savingsPlanDaysInput" class="form-input" min="1" max="1000" step="1" placeholder="কত দিনের সঞ্চয় প্ল্যান? (যেমন: 80)" />
        <div class="btn-row">
          <button id="saveSavingsPlanBtn" onclick="saveSavingsPlan()" style="background: var(--success-dark);"><i class="fas fa-save"></i> সংরক্ষণ করুন</button>
        </div>

        <div id="savingsPlanInfo" style="margin-top: 12px; text-align: center; line-height: 1.7;"></div>

        <div id="savingsTickInfo" style="margin-top: 14px; text-align: center; font-weight: 600;"></div>
        <div id="savingsDayGrid" style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top:8px;"></div>
      </div>

      <p id="statusMsg"></p>
    </div>
  `;

  showSettingsMain('none');
  showSettingsTab('none');
  loadCategoriesToSelect();
  loadWalletsToSelect();
}

// --------------------------------------------
// 📌 ৪.২) 🆕 মূল ২টি বাটনের সুইচার
// ক্লিকে খোলে; খোলা অবস্থায় আবার ক্লিকে বন্ধ; 'none' হলে দুটোই বন্ধ
// --------------------------------------------
window.showSettingsMain = function(which) {
  const manageBtn = document.getElementById('main-btn-manage');
  const savingsBtn = document.getElementById('main-btn-savings');
  const managePanel = document.getElementById('settings-manage-panel');
  const savingsPanel = document.getElementById('settings-savings-panel');
  if (!manageBtn || !savingsBtn || !managePanel || !savingsPanel) return;

  const showManage = (which === 'manage') && managePanel.style.display !== 'block';
  const showSavings = (which === 'savings') && savingsPanel.style.display !== 'block';

  manageBtn.classList.toggle('active', showManage);
  savingsBtn.classList.toggle('active', showSavings);
  managePanel.style.display = showManage ? 'block' : 'none';
  savingsPanel.style.display = showSavings ? 'block' : 'none';

  // ম্যানেজ অংশ বন্ধ হলে ভেতরের ক্যাটাগরি/ওয়ালেট অংশও বন্ধ
  if (!showManage) showSettingsTab('none');
  if (showSavings) loadSavingsPlanPanel();
};

// --------------------------------------------
// 📌 ৪.৩) 🔧 ক্যাটাগরি/ওয়ালেট সাব-বাটনের সুইচার
// --------------------------------------------
window.showSettingsTab = function(type) {
  const catBtn = document.getElementById('tab-btn-category');
  const walBtn = document.getElementById('tab-btn-wallet');
  const catArea = document.getElementById('manage-category-area');
  const walArea = document.getElementById('manage-wallet-area');
  if (!catBtn || !walBtn || !catArea || !walArea) return;

  const showCat = (type === 'category') && catArea.style.display !== 'block';
  const showWal = (type === 'wallet') && walArea.style.display !== 'block';

  catBtn.classList.toggle('active', showCat);
  walBtn.classList.toggle('active', showWal);
  catArea.style.display = showCat ? 'block' : 'none';
  walArea.style.display = showWal ? 'block' : 'none';
};


// ============================================
// 📌 সেকশন ০৫: TAB & TYPE SWITCHER
// ============================================
window.setCategoryType = function (type) {
  currentManageType = type;

  // .active ক্লাস = শুধু অবস্থা চিহ্ন
  document.getElementById('btn-cat-income')?.classList.toggle('active', type === 'income');
  document.getElementById('btn-cat-expense')?.classList.toggle('active', type === 'expense');

  // রঙ inline style দিয়ে (আয় = সবুজ, ব্যয় = লাল) — inline style-ই চূড়ান্ত রঙ ঠিক করে
  const btnIncome = document.getElementById('btn-cat-income');
  const btnExpense = document.getElementById('btn-cat-expense');
  if (btnIncome) btnIncome.style.background = (type === 'income') ? '#4caf50' : 'rgba(255,255,255,0.1)';
  if (btnExpense) btnExpense.style.background = (type === 'expense') ? '#ef4444' : 'rgba(255,255,255,0.1)';

  loadCategoriesToSelect();
};


// ============================================
// 📌 সেকশন ০৬: CATEGORY FUNCTIONS (Add, Edit, Delete)
// ============================================
async function loadCategoriesToSelect() {
  const container = document.getElementById('categoryListContainer');
  if (!container || !currentUser) return;

  container.innerHTML = '<p style="color:#aaa; text-align:center;">লোড হচ্ছে...</p>';

  try {
    const snapshot = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("categories")
      .where("type", "==", currentManageType)
      .get();

    window.currentCategoryList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    window.currentCategoryList.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));

    container.innerHTML = '';
    if (window.currentCategoryList.length === 0) {
      container.innerHTML = '<p style="color:#aaa; text-align:center;">কোনো ক্যাটাগরি নেই।</p>';
      return;
    }

    window.currentCategoryList.forEach(cat => {
      const div = document.createElement('div');
      div.style.cssText = "display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.1); padding: 10px; border-radius: 8px;";
      // escapeHtml — XSS protection
      div.innerHTML = `
        <span style="color: white; font-size: 16px;">${escapeHtml(cat.name)}</span>
        <div style="display: flex; gap: 8px;">
          <button onclick="editCategory('${escapeHtml(cat.id)}')" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button onclick="deleteCategory('${escapeHtml(cat.id)}')" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
        </div>
      `;
      container.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:red; text-align:center;">লোড করতে সমস্যা হয়েছে।</p>';
  }
}

async function addNewCategory() {
  if (!currentUser) return;
  const input = document.getElementById('newCategoryInput');
  const statusEl = document.getElementById('statusMsg');
  const addBtn = document.getElementById('addCategoryBtn');
  if (!input) return;
  const name = input.value.trim();
  if (!name) return alert('ক্যাটাগরির নাম দিন!');

  if (addBtn) addBtn.disabled = true;
  try {
    const existing = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("categories")
      .where("type", "==", currentManageType)
      .where("name", "==", name)
      .get();

    if (!existing.empty) {
      if (statusEl) {
        statusEl.textContent = '⚠️ এই নামে ক্যাটাগরি আছে!';
        statusEl.style.color = '#f59e0b';
      }
      return;
    }

    await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("categories")
      .add({
        name: name,
        type: currentManageType,
        createdAt: new Date().toISOString(),
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

    input.value = '';
    if (statusEl) {
      statusEl.textContent = '✅ ক্যাটাগরি যোগ হয়েছে।';
      statusEl.style.color = '#10b981';
      setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 3000);
    }
    loadCategoriesToSelect();
  } catch (err) {
    console.error(err);
    alert('সমস্যা হয়েছে!');
  } finally {
    if (addBtn) addBtn.disabled = false;
  }
}

async function editCategory(id) {
  const cat = window.currentCategoryList.find(c => c.id === id);
  if (!cat) return;

  const newName = prompt('নতুন নাম লিখুন:', cat.name);
  if (newName === null || newName.trim() === '' || newName.trim() === cat.name) return;

  // ডুপ্লিকেট নাম চেক
  const trimmed = newName.trim();
  const duplicate = window.currentCategoryList.some(c =>
    c.id !== id && c.name && c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    alert('এই নামে অন্য ক্যাটাগরি আছে!');
    return;
  }

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("categories").doc(id).update({ name: trimmed });
    loadCategoriesToSelect();
  } catch (err) {
    console.error(err);
    alert('এডিট করতে সমস্যা হয়েছে!');
  }
}

// ক্যাটাগরি ডিলিট — শুধু ক্যাটাগরি ডকুমেন্ট মুছে; লেনদেন ও ওয়ালেট ব্যালেন্স অক্ষুণ্ণ
async function deleteCategory(id) {
  const cat = window.currentCategoryList.find(c => c.id === id);
  if (!cat) return;
  if (!currentUser) return;

  try {
    // ১) এই ক্যাটাগরিতে লেনদেন কতগুলো (সারাংশের জন্য সর্বোচ্চ ২০০টি পড়ি — Firestore read কম)
    const SUMMARY_LIMIT = 200;
    const txSnap = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("transactions")
      .where("category", "==", cat.name)
      .limit(SUMMARY_LIMIT)
      .get();

    const txCount = txSnap.size;
    let detailText = '';

    if (txCount > 0) {
      let incomeSum = 0;
      let expenseSum = 0;
      const walletIds = new Set();

      txSnap.forEach(doc => {
        const d = doc.data();
        const amt = Number(d.amount) || 0;
        if (d.type === 'income') incomeSum += amt;
        else if (d.type === 'expense') expenseSum += amt;
        if (d.walletId) walletIds.add(d.walletId);
      });

      const countLabel = convertToBanglaNumber(txCount) + (txCount >= SUMMARY_LIMIT ? '+' : '');

      detailText =
        `\n\n📊 এই ক্যাটাগরিতে:\n` +
        `• মোট ${countLabel} টি লেনদেন\n` +
        `• আয়: ৳${formatTaka(incomeSum)}\n` +
        `• ব্যয়: ৳${formatTaka(expenseSum)}\n` +
        `• ${convertToBanglaNumber(walletIds.size)} টি ওয়ালেটে এই ক্যাটাগরির লেনদেন আছে\n\n` +
        `⚠️ ক্যাটাগরি ডিলিট করলে:\n` +
        `• ✅ সমস্ত লেনদেন অক্ষুণ্ণ থাকবে (পুরনো ক্যাটাগরি নামেই)\n` +
        `• ✅ ওয়ালেট ব্যালেন্স অপরিবর্তিত থাকবে\n` +
        `• ❌ নতুন লেনদেনে এই ক্যাটাগরি আর দেখাবে না\n\n` +
        `আপনি কি সত্যিই ডিলিট করতে চান?`;
    } else {
      detailText = `\n\nএই ক্যাটাগরিতে কোনো লেনদেন নেই। ডিলিট করবেন?`;
    }

    if (!confirm(`"${cat.name}" ক্যাটাগরি ডিলিট?${detailText}`)) return;

    // ২) শুধু ক্যাটাগরি ডকুমেন্ট ডিলিট (transactions / wallets স্পর্শ করা হয় না)
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("categories").doc(id).delete();

    // ৩) সফল বার্তা
    const statusEl = document.getElementById('statusMsg');
    if (statusEl) {
      statusEl.textContent =
        `✅ "${cat.name}" ক্যাটাগরি ডিলিট হয়েছে। লেনদেন ও ওয়ালেট ব্যালেন্স অক্ষুণ্ণ আছে।`;
      statusEl.style.color = '#10b981';
      setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 4000);
    }

    loadCategoriesToSelect();
  } catch (err) {
    console.error('Delete category error:', err);
    alert('ডিলিট করতে সমস্যা হয়েছে!');
  }
}


// ============================================
// 📌 সেকশন ০৭: WALLET FUNCTIONS (Add, Edit, Delete)
// ============================================
async function loadWalletsToSelect() {
  const container = document.getElementById('walletListContainer');
  if (!container || !currentUser) return;

  container.innerHTML = '<p style="color:#aaa; text-align:center;">লোড হচ্ছে...</p>';

  try {
    const snapshot = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("wallets")
      .get();

    window.currentWalletList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    window.currentWalletList.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));

    container.innerHTML = '';
    if (window.currentWalletList.length === 0) {
      container.innerHTML = '<p style="color:#aaa; text-align:center;">কোনো ওয়ালেট নেই।</p>';
      return;
    }

    window.currentWalletList.forEach(wallet => {
      const div = document.createElement('div');
      div.style.cssText = "display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.1); padding: 10px; border-radius: 8px;";
      const accText = wallet.accountNo
        ? `অ্যাকাউন্ট: ${escapeHtml(wallet.accountNo)}`
        : 'অ্যাকাউন্ট নম্বর নেই';
      // escapeHtml + ব্যালেন্স দশমিকের পর ২ ডিজিট
      div.innerHTML = `
        <div style="display: flex; flex-direction: column; color: white;">
          <span style="font-size: 16px; font-weight: bold;">${escapeHtml(wallet.name)}</span>
          <span style="font-size: 12px; color: #ccc;">${accText}</span>
          <span style="font-size: 12px; color: #fbbf24;">ব্যালেন্স: ৳${formatTaka(wallet.balance)}</span>
        </div>
        <div style="display: flex; gap: 8px;">
          <button onclick="editWallet('${escapeHtml(wallet.id)}')" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button onclick="deleteWallet('${escapeHtml(wallet.id)}')" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
        </div>
      `;
      container.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:red; text-align:center;">লোড করতে সমস্যা হয়েছে।</p>';
  }
}

async function addNewWallet() {
  if (!currentUser) return;
  const nameInput = document.getElementById('newWalletInput');
  const accInput = document.getElementById('newWalletAccountInput');
  const statusEl = document.getElementById('statusMsg');
  const addBtn = document.getElementById('addWalletBtn');
  if (!nameInput || !accInput) return;
  const name = nameInput.value.trim();
  const accountNo = accInput.value.trim();

  if (!name) return alert('ওয়ালেটের নাম দিন!');

  if (addBtn) addBtn.disabled = true;
  try {
    const existing = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("wallets")
      .where("name", "==", name)
      .get();

    if (!existing.empty) {
      if (statusEl) {
        statusEl.textContent = '⚠️ এই নামে ওয়ালেট আছে!';
        statusEl.style.color = '#f59e0b';
      }
      return;
    }

    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets")
      .add({
        name: name,
        accountNo: accountNo,
        balance: 0,
        createdAt: new Date().toISOString(),
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

    nameInput.value = '';
    accInput.value = '';
    if (statusEl) {
      statusEl.textContent = '✅ ওয়ালেট যোগ হয়েছে।';
      statusEl.style.color = '#10b981';
      setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 3000);
    }
    loadWalletsToSelect();
  } catch (err) {
    console.error(err);
    alert('সমস্যা হয়েছে!');
  } finally {
    if (addBtn) addBtn.disabled = false;
  }
}

// editWallet — দুটো prompt; যেকোনো একটিতে Cancel করলে পুরো এডিট বাতিল (কিছুই সেভ হয় না)
async function editWallet(id) {
  const wallet = window.currentWalletList.find(w => w.id === id);
  if (!wallet) return;

  const newName = prompt('ওয়ালেটের নতুন নাম লিখুন:', wallet.name);
  if (newName === null) return;
  if (newName.trim() === '') {
    alert('নাম খালি রাখা যাবে না!');
    return;
  }

  // ডুপ্লিকেট নাম চেক (নিজেকে বাদ দিয়ে)
  const trimmed = newName.trim();
  const duplicate = window.currentWalletList.some(w =>
    w.id !== id && w.name && w.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    alert('এই নামে অন্য ওয়ালেট আছে!');
    return;
  }

  const newAcc = prompt('নতুন অ্যাকাউন্ট নম্বর লিখুন:', wallet.accountNo || '');
  if (newAcc === null) return;

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id).update({
        name: trimmed,
        accountNo: newAcc.trim()
      });
    loadWalletsToSelect();
  } catch (err) {
    console.error(err);
    alert('এডিট করতে সমস্যা হয়েছে!');
  }
}

// deleteWallet — ব্যালেন্স থাকলে আলাদা সতর্কতা
async function deleteWallet(id) {
  const wallet = window.currentWalletList.find(w => w.id === id);
  if (!wallet) return;

  const bal = Number(wallet.balance) || 0;

  if (bal > 0.004) {
    const ok = confirm(
      `"${wallet.name}" ওয়ালেটে এখন ৳${formatTaka(bal)} ব্যালেন্স আছে!\n\n` +
      `⚠️ ডিলিট করলে:\n` +
      `• ওয়ালেটের বর্তমান ব্যালেন্স হারিয়ে যাবে\n` +
      `• পুরনো লেনদেনে ওয়ালেটের নামের জায়গায় "—" দেখাবে\n\n` +
      `আপনি কি সত্যিই ডিলিট করতে চান?`
    );
    if (!ok) return;
  } else {
    if (!confirm(`"${wallet.name}" ওয়ালেট ডিলিট করবেন?`)) return;
  }

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id).delete();
    loadWalletsToSelect();
  } catch (err) {
    console.error(err);
    alert('ডিলিট করতে সমস্যা হয়েছে!');
  }
}


// ============================================
// 📌 সেকশন ০৮: 🆕 SAVINGS PLAN SETTINGS (সঞ্চয় প্ল্যানের দিন)
// - users/{uid}.savingsPlanDays (না থাকলে ডিফল্ট ১০০)
// - users/{uid}.savingsPlanTicks (হাতে দেওয়া টিকের দিন-নম্বর অ্যারে)
// ============================================
const DEFAULT_SAVINGS_PLAN_DAYS = 100;
let savingsTicks = new Set();

// 📌 ৮.১) প্ল্যানের দিন (না থাকলে ডিফল্ট ১০০)
function getSavingsPlanDays(userData) {
  const n = Math.floor(Number(userData && userData.savingsPlanDays));
  return (Number.isFinite(n) && n > 0) ? n : DEFAULT_SAVINGS_PLAN_DAYS;
}

// 📌 ৮.২) ১…N দিনের গ্রিড আঁকা
function renderSavingsDayGrid() {
  const grid = document.getElementById('savingsDayGrid');
  const input = document.getElementById('savingsPlanDaysInput');
  const tickInfo = document.getElementById('savingsTickInfo');
  if (!grid || !input) return;

  const total = Math.floor(Number(input.value));
  grid.innerHTML = '';
  if (!Number.isFinite(total) || total < 1 || total > 1000) {
    if (tickInfo) tickInfo.textContent = '';
    return;
  }

  let tickedCount = 0;
  for (let day = 1; day <= total; day++) {
    const ticked = savingsTicks.has(day);
    if (ticked) tickedCount++;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.day = String(day);
    btn.textContent = ticked ? '✓ ' + convertToBanglaNumber(day) : convertToBanglaNumber(day);
    btn.style.cssText =
      'min-width:52px; padding:8px 6px; border-radius:10px; cursor:pointer; font-weight:600; ' +
      'border:1px solid rgba(127,127,127,0.5); ' +
      (ticked ? 'background:#10b981; color:#fff;' : 'background:rgba(255,255,255,0.08); color:inherit;');
    grid.appendChild(btn);
  }
  if (tickInfo) tickInfo.textContent = `টিক: ${convertToBanglaNumber(tickedCount)} / ${convertToBanglaNumber(total)} দিন`;

  // একটাই ক্লিক হ্যান্ডলার (event delegation)
  grid.onclick = (e) => {
    const b = e.target.closest('button[data-day]');
    if (b) toggleSavingsDay(Number(b.dataset.day));
  };
}

// 📌 ৮.৩) ট্যাপে টিক দেওয়া/তোলা + Firestore সেভ
async function toggleSavingsDay(day) {
  if (!currentUser || !Number.isInteger(day)) return;

  const wasTicked = savingsTicks.has(day);
  if (wasTicked) savingsTicks.delete(day); else savingsTicks.add(day);
  renderSavingsDayGrid(); // সাথে সাথে UI আপডেট

  try {
    await firebase.firestore().collection('users').doc(currentUser.uid).set({
      savingsPlanTicks: wasTicked
        ? firebase.firestore.FieldValue.arrayRemove(day)
        : firebase.firestore.FieldValue.arrayUnion(day)
    }, { merge: true });
  } catch (err) {
    console.error('Savings tick error:', err);
    // ব্যর্থ হলে আগের অবস্থায় ফেরত
    if (wasTicked) savingsTicks.add(day); else savingsTicks.delete(day);
    renderSavingsDayGrid();
    alert('টিক সেভ করতে সমস্যা হয়েছে!');
  }
}

// 📌 ৮.৪) প্ল্যান ও টিক লোড
window.loadSavingsPlanPanel = async function () {
  const input = document.getElementById('savingsPlanDaysInput');
  const info = document.getElementById('savingsPlanInfo');
  if (!input || !info || !currentUser) return;

  info.textContent = 'লোড হচ্ছে...';
  try {
    const userRef = firebase.firestore().collection('users').doc(currentUser.uid);
    const userDoc = await userRef.get();
    const userData = userDoc.exists ? userDoc.data() : {};
    const planDays = getSavingsPlanDays(userData);
    input.value = planDays;

    savingsTicks = new Set((Array.isArray(userData.savingsPlanTicks) ? userData.savingsPlanTicks : []).map(Number));

    // debounce — দ্রুত টাইপে ১০০০ বাটন বারবার তৈরি হয় না
    input.oninput = () => {
      if (_savingsGridDebounce) clearTimeout(_savingsGridDebounce);
      _savingsGridDebounce = setTimeout(renderSavingsDayGrid, 250);
    };
    renderSavingsDayGrid();

    const snap = await userRef.collection('transactions').where('category', '==', 'সঞ্চয়').get();
    const dates = new Set();
    snap.forEach(doc => { const d = doc.data(); if (d.date) dates.add(d.date); });
    const done = dates.size;
    const left = Math.max(planDays - done, 0);

    info.innerHTML = `
      <div>প্ল্যান: <strong>${convertToBanglaNumber(planDays)}</strong> দিন</div>
      <div>সম্পন্ন: <strong>${convertToBanglaNumber(done)}</strong> দিন | বাকি: <strong>${convertToBanglaNumber(left)}</strong> দিন</div>
      <div style="opacity:.75; font-size:13px;">${convertToBanglaNumber(planDays)} দিন পূর্ণ হলে ওয়ালেটে ট্রান্সফারের অপশন আসবে।</div>
    `;
  } catch (err) {
    console.error('Savings plan load error:', err);
    info.textContent = 'সঞ্চয় প্ল্যান লোড করতে সমস্যা হয়েছে!';
  }
};

// 📌 ৮.৫) প্ল্যানের দিন সংরক্ষণ
window.saveSavingsPlan = async function () {
  const input = document.getElementById('savingsPlanDaysInput');
  const btn = document.getElementById('saveSavingsPlanBtn');
  const msg = document.getElementById('statusMsg');
  if (!input || !currentUser) return;

  const showMsg = (text, isError) => {
    if (!msg) return;
    msg.textContent = text;
    msg.style.color = isError ? 'red' : 'green';
    setTimeout(() => { if (msg) msg.textContent = ''; }, 3000);
  };

  const days = Number(input.value);
  if (!Number.isInteger(days) || days < 1 || days > 1000) {
    showMsg('১ থেকে ১০০০ এর মধ্যে একটি পূর্ণসংখ্যা দিন।', true);
    return;
  }

  if (btn) btn.disabled = true;
  try {
    // প্ল্যান কমানো হলে প্ল্যানের বাইরের (days এর বেশি) টিক বাদ
    const cleanedTicks = Array.from(savingsTicks).filter(d => d <= days);
    const removedCount = savingsTicks.size - cleanedTicks.length;

    await firebase.firestore().collection('users').doc(currentUser.uid)
      .set({
        savingsPlanDays: days,
        savingsPlanTicks: cleanedTicks
      }, { merge: true });

    savingsTicks = new Set(cleanedTicks);
    renderSavingsDayGrid();

    const msgText = removedCount > 0
      ? `সঞ্চয় প্ল্যান ${convertToBanglaNumber(days)} দিন সংরক্ষিত ✅ (${convertToBanglaNumber(removedCount)} টি বাড়তি টিক বাদ পড়েছে)`
      : `সঞ্চয় প্ল্যান ${convertToBanglaNumber(days)} দিন সংরক্ষিত ✅`;
    showMsg(msgText, false);

    loadSavingsPlanPanel();
    // সাইডবারের সঞ্চয় স্ট্যাটাস নতুন প্ল্যান অনুযায়ী রিফ্রেশ
    if (typeof checkTodaySavingFromTransactions === 'function') {
      checkTodaySavingFromTransactions(currentUser.uid);
    }
  } catch (err) {
    console.error('Savings plan save error:', err);
    showMsg('সঞ্চয় প্ল্যান সেভ করতে সমস্যা হয়েছে!', true);
  } finally {
    if (btn) btn.disabled = false;
  }
};


// ============================================
// 📌 সেকশন ০৯: 🔧 SAVINGS SETTINGS (ট্রান্সফার মাইলফলক প্ল্যানের দিন অনুযায়ী)
// ============================================
async function loadSavingsSettings(uid) {
  const toggle = document.getElementById('savings-toggle');
  if (!toggle) return;

  if (savingsSettingsLoadedFor === uid) return;
  savingsSettingsLoadedFor = uid;

  let isSavingsEnabled = true;

  try {
    const userDoc = await firebase.firestore().collection('users').doc(uid).get();
    const data = (userDoc.exists && userDoc.data()) || {};
    isSavingsEnabled = data.savingsEnabled !== undefined ? data.savingsEnabled : true;
  } catch (firestoreErr) {
    console.error('Firestore load error:', firestoreErr);
  }

  toggle.checked = isSavingsEnabled;

  try {
    if (typeof updateSavingsUI === 'function') {
      updateSavingsUI(isSavingsEnabled, uid);
    }
  } catch (uiErr) {
    console.error('updateSavingsUI error:', uiErr);
  }

  toggle.onchange = async (e) => {
    const newStatus = e.target.checked;
    try {
      await firebase.firestore().collection('users').doc(uid).update({
        savingsEnabled: newStatus
      });
      if (typeof updateSavingsUI === 'function') {
        updateSavingsUI(newStatus, uid);
      }
    } catch (err) {
      console.error('Savings toggle update error:', err);
      toggle.checked = !newStatus;
      alert("সেভিংস সেটিং আপডেটে সমস্যা হয়েছে!");
    }
  };
}

function updateSavingsUI(isEnabled, uid) {
  const statusDiv = document.getElementById('today-saving-status');
  const markBtn = document.getElementById('mark-saving-btn');

  if (isEnabled) {
    if (statusDiv) statusDiv.style.display = 'block';
    try {
      if (typeof checkTodaySavingFromTransactions === 'function') {
        checkTodaySavingFromTransactions(uid);
      }
    } catch (e) {
      console.error('checkTodaySavingFromTransactions call error:', e);
    }
  } else {
    if (statusDiv) statusDiv.style.display = 'none';
    if (markBtn) markBtn.style.display = 'none';
  }
}

async function checkTodaySavingFromTransactions(uid) {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  const today = `${year}-${month}-${day}`;

  const todayFormattedForMsg = `${convertToBanglaNumber(day)}-${convertToBanglaNumber(month)}-${convertToBanglaNumber(year.toString().slice(2))}`;

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");
    const userRef = firebase.firestore().collection("users").doc(uid);

    let totalSnapshot;
    try {
      totalSnapshot = await transactionsRef.where("category", "==", "সঞ্চয়").get();
    } catch (indexErr) {
      if (indexErr?.code === 'failed-precondition') {
        console.warn('⚠️ Firestore composite index needed.');
      }
      throw indexErr;
    }

    const uniqueDates = new Set();
    let totalSavedAmount = 0;
    let hasToday = false;

    totalSnapshot.forEach(doc => {
      const d = doc.data();
      if (d.date) {
        uniqueDates.add(d.date);
        if (d.date === today) hasToday = true;
      }
      totalSavedAmount += Number(d.amount) || 0;
    });
    const dayCount = uniqueDates.size;

    const statusDiv = document.getElementById('today-saving-status');
    if (!statusDiv) return;

    const userDoc = await userRef.get();
    const userData = (userDoc.exists && userDoc.data()) || {};
    const totalTransferred = Number(userData.totalTransferredSavings) || 0;
    const lastTransferredCount = Number(userData.lastTransferredCount) || 0;

    const currentSavingsBalance = totalSavedAmount - totalTransferred;
    // ১০০ ফিক্সড না রেখে সেটিংসের সঞ্চয় প্ল্যানের দিন (যেমন ৮০) অনুযায়ী মাইলফলক
    const planDays = getSavingsPlanDays(userData);
    const nextTransferMilestone = (Math.floor(dayCount / planDays)) * planDays;

    if (dayCount >= planDays && nextTransferMilestone > lastTransferredCount && currentSavingsBalance > 0) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `
        <div style="text-align:center;">
          <p>🎉 অভিনন্দন! আপনি ${convertToBanglaNumber(dayCount)} দিন সঞ্চয় পূর্ণ করেছেন।</p>
          <p>বর্তমান সঞ্চয় ব্যালেন্স: <strong>${convertToBanglaNumber(currentSavingsBalance)} টাকা</strong></p>
          <button id="transferSavingsBtn" style="margin-top:10px; padding:8px 15px; background:#10b981; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
            ওয়ালেটে ট্রান্সফার করুন
          </button>
        </div>
      `;

      const transferBtn = document.getElementById('transferSavingsBtn');
      if (transferBtn) {
        // ✅ { once: true } সরানো হয়েছে — ব্যর্থ হলে বাটন আবার চালু হয় এবং ক্লিক কাজ করে;
        //    সফল হলে UI নতুন করে আঁকা হয় (বাটন বদলে যায়), তাই ডাবল ক্লিকের ভয় নেই
        transferBtn.addEventListener('click', async () => {
          transferBtn.disabled = true;
          transferBtn.textContent = 'অপেক্ষা...';
          try {
            // ক্লিকের সময় ফ্রেশ ব্যালেন্স (অন্য ট্যাবে নতুন সঞ্চয় যোগ হলেও ঠিক থাকবে)
            const latestSnap = await transactionsRef.where("category", "==", "সঞ্চয়").get();
            const latestTotal = latestSnap.docs.reduce((s, d) => s + (Number(d.data().amount) || 0), 0);
            const latestUserDoc = await userRef.get();
            const latestTransferred = Number(latestUserDoc.data()?.totalTransferredSavings) || 0;
            const freshBalance = latestTotal - latestTransferred;

            if (freshBalance <= 0) {
              alert('ট্রান্সফার করার মতো ব্যালেন্স নেই!');
              transferBtn.disabled = false;
              transferBtn.textContent = 'ওয়ালেটে ট্রান্সফার করুন';
              return;
            }

            await transactionsRef.add({
              type: 'income',
              category: 'সঞ্চয় ট্রান্সফার',
              amount: freshBalance,
              date: today,
              createdAt: new Date().toISOString(),
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            await userRef.update({
              totalTransferredSavings: latestTransferred + freshBalance,
              lastTransferredCount: nextTransferMilestone
            });

            alert('সফলভাবে ওয়ালেটে ট্রান্সফার হয়েছে!');
            const activeNav = document.querySelector('.menu-button.active');
            if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
              loadDashboardSummary();
            }
            checkTodaySavingFromTransactions(uid);
          } catch (err) {
            console.error("Transfer error:", err);
            alert('ট্রান্সফার করতে সমস্যা হয়েছে!');
            transferBtn.disabled = false;
            transferBtn.textContent = 'ওয়ালেটে ট্রান্সফার করুন';
          }
        });
      }
      return;
    }

    if (hasToday) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `<div class="scroll-text">✅ আজকের (${todayFormattedForMsg}) সঞ্চয় সম্পন্ন হয়েছে।</div>`;
    } else {
      const todayDayNumber = dayCount + 1;
      const todaySavingAmount = 2 * todayDayNumber - 1;
      statusDiv.className = 'warning';
      statusDiv.innerHTML = `<div class="scroll-text">⚠️ ${todayFormattedForMsg} তারিখে সঞ্চয় জমা হয়নি। আজকের সঞ্চয়: <strong>${convertToBanglaNumber(todaySavingAmount)}</strong> টাকা।</div>`;
    }
  } catch (error) {
    console.error("সঞ্চয় চেক সমস্যা:", error);
  }
}


// ============================================
// 📌 সেকশন ১০: SMART DAILY EXPENSE ALERT
// ============================================
async function checkMonthlyExpenseAlert(uid) {
  if (!uid) return;

  const now = new Date();
  const todayString = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;

  const past7Days = new Date();
  past7Days.setDate(now.getDate() - 7);
  const past7DaysString = `${past7Days.getFullYear()}-${(past7Days.getMonth() + 1).toString().padStart(2, '0')}-${past7Days.getDate().toString().padStart(2, '0')}`;

  const UNNECESSARY_CATEGORIES = [
    'খাওয়া', 'বাইরে খাওয়া', 'রেস্টুরেন্ট', 'ফাস্ট ফুড', 'স্ন্যাকস', 'চা', 'কফি',
    'শখ', 'বিনোদন', 'সিনেমা', 'গেম', 'শপিং', 'কেনাকাটা', 'পোশাক',
    'ঘুরাঘুরি', 'ট্যুর', 'অন্যান্য', 'ফালতু খরচ', 'গিফট'
  ];

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");

    const snapshot = await transactionsRef
      .where("type", "==", "expense")
      .where("date", ">=", past7DaysString)
      .where("date", "<=", todayString)
      .get();

    let todayUnnecessaryExpense = 0;
    let past7DaysUnnecessaryTotal = 0;
    let uniqueDates = new Set();

    snapshot.forEach(doc => {
      const data = doc.data();
      const amount = Number(data.amount) || 0;
      const category = data.category || '';
      const date = data.date;

      const isUnnecessary = UNNECESSARY_CATEGORIES.some(unc =>
        category.toLowerCase().includes(unc.toLowerCase())
      );

      if (isUnnecessary) {
        if (date === todayString) {
          todayUnnecessaryExpense += amount;
        } else {
          past7DaysUnnecessaryTotal += amount;
          uniqueDates.add(date);
        }
      }
    });

    let pastDaysCount = uniqueDates.size > 0 ? uniqueDates.size : 1;
    const averageDailyUnnecessary = past7DaysUnnecessaryTotal / pastDaysCount;

    const warningDiv = document.getElementById('expense-warning-status');
    if (!warningDiv) return;

    if (todayUnnecessaryExpense > averageDailyUnnecessary && todayUnnecessaryExpense > 0) {
      const diff = todayUnnecessaryExpense - averageDailyUnnecessary;
      warningDiv.style.display = 'block';
      warningDiv.style.background = 'rgba(239, 68, 68, 0.2)';

      warningDiv.innerHTML = `
        <div class="scroll-text" style="text-align: left;">
          🚨 <strong>সাবধান!</strong><br>
          আজকের অপ্রয়োজনীয় খরচ গত ৭ দিনের গড়ের চেয়ে <strong style="color: #ef4444;">${convertToBanglaNumber(Math.round(diff))} টাকা</strong> বেশি।<br>
          <span style="font-size: 0.8rem; opacity: 0.8;">অপ্রয়োজনীয় খরচ কমান!</span>
        </div>
      `;
    } else {
      warningDiv.style.display = 'none';
    }

  } catch (error) {
    console.error("দৈনিক খরচের সতর্কবার্তা চেক করতে সমস্যা:", error);
    if (error?.code === 'failed-precondition') {
      console.warn('⚠️ Firestore Composite Index দরকার (transactions: type ↑, date ↑)। কনসোলের লিংক থেকে তৈরি করুন:', error.message);
    }
  }
}


// ============================================
// 📌 সেকশন ১১: UTILITY FUNCTIONS
// ============================================
// XSS protection
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function convertToBanglaNumber(number) {
  const banglaDigits = '০১২৩৪৫৬৭৮৯';
  if (number === null || number === undefined) return '';
  return String(number).replace(/[0-9]/g, d => banglaDigits[d]);
}

// টাকার অঙ্ক: দশমিকের পর ঠিক ২ ডিজিট, বাংলা সংখ্যায় (from.js এর নিয়মের সাথে মিল)
function formatTaka(number) {
  let n = Number(number);
  if (!Number.isFinite(n)) n = 0;
  n = Math.round(n * 100) / 100;
  if (Object.is(n, -0)) n = 0;
  return convertToBanglaNumber(n.toFixed(2));
}

function showUserName(user) {
  const userNameDiv = document.getElementById('user-name');
  if (!userNameDiv) return;

  function setName(name) {
    const finalName = (name && String(name).trim()) ? String(name).trim() : 'অতিথি';
    userNameDiv.innerHTML = `
      <i class="fas fa-user-circle" style="font-size: 2.2rem; color: var(--primary);"></i>
      <div class="profile-name-row">
        <strong>${escapeHtml(finalName)}</strong>
        <i class="fas fa-sign-in-alt"></i>
      </div>
    `;
  }

  if (user.displayName) {
    setName(user.displayName);
  } else {
    firebase.firestore()
      .collection('users')
      .doc(user.uid)
      .get()
      .then(doc => {
        if (doc.exists && doc.data() && doc.data().name) {
          setName(doc.data().name);
        } else {
          setName('অতিথি');
        }
      })
      .catch(err => {
        console.error("নাম লোড করতে সমস্যা:", err);
        setName('অতিথি');
      });
  }
}
