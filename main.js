// ============================================
// main.js — সম্পূর্ণ (Final: Smart Auto-Sync + Manual Sync + Index-Safe Query)
// ============================================

// সূচিপত্র:
//  সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
//  সেকশন ০২: AUTH CHECK & INITIALIZATION
//  সেকশন ০৩: SECTION ACTIVATION
//  সেকশন ০৪: SETTINGS PAGE
//  সেকশন ০৫: TAB & TYPE SWITCHER
//  সেকশন ০৬: CATEGORY FUNCTIONS
//  সেকশন ০৭: WALLET FUNCTIONS (Sync Button সহ)
//  সেকশন ০৮: SAVINGS PLAN SETTINGS
//  সেকশন ০৯: SAVINGS SETTINGS (সাইডবার)
//  সেকশন ১০: SMART DAILY EXPENSE ALERT (Index-Free)
//  সেকশন ১১: UTILITY FUNCTIONS + SAFE QUERY + WALLET SYNC ENGINE
// ============================================


// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
// ============================================
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;
let expenseAlertInterval = null;
let _savingsGridDebounce = null;
let _savingsPanelLoading = false;
let _savingsPanelReload = false;
let _tickInFlight = new Set();
let savingsTicks = new Set();
const DEFAULT_SAVINGS_PLAN_DAYS = 100;
window.currentCategoryList = [];
window.currentWalletList = [];

// Wallet sync state
let _walletSyncInFlight = false;
let _lastWalletSyncAt = 0;


// ============================================
// 📌 সেকশন ০২: AUTH CHECK & INITIALIZATION
// ============================================
firebase.auth().onAuthStateChanged(user => {
  if (!user) {
    if (expenseAlertInterval) {
      clearInterval(expenseAlertInterval);
      expenseAlertInterval = null;
    }
    if (_savingsGridDebounce) {
      clearTimeout(_savingsGridDebounce);
      _savingsGridDebounce = null;
    }
    savingsTicks = new Set();
    _tickInFlight = new Set();
    _savingsPanelLoading = false;
    _savingsPanelReload = false;
    savingsSettingsLoadedFor = null;
    currentUser = null;
    window.location.href = "login.html";
    return;
  }
  currentUser = user;

  // ✅ ১) Smart Auto Wallet Sync — অমিল থাকলেই ঠিক করে দেবে
  syncWalletBalances(user.uid, { force: false })
    .then(updated => {
      if (updated && typeof loadDashboardSummary === 'function') {
        // Dashboard দৃশ্যমান থাকলে নতুন balance দেখাতে reload
        const activeNav = document.querySelector('.menu-button.active');
        if (activeNav && activeNav.id === 'nav-dashboard') {
          setTimeout(() => loadDashboardSummary(), 150);
        }
      }
    })
    .catch(() => {});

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

  if (expenseAlertInterval) {
    clearInterval(expenseAlertInterval);
    expenseAlertInterval = null;
  }
  checkMonthlyExpenseAlert(user.uid);
  expenseAlertInterval = setInterval(() => {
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
// 📌 সেকশন ০৪: SETTINGS PAGE (Button Based)
// ============================================
function loadSettingsPage() {
  const content = document.getElementById('content');
  if (!content) return;

  content.innerHTML = `
    <h2 class="titel">সেটিংস</h2>

    <div class="settings-section">

      <div class="manage-tabs">
        <button class="manage-tab-btn" id="main-btn-manage" onclick="showSettingsMain('manage')">
          <i class="fas fa-sliders-h"></i> ক্যাটাগরি / ওয়ালেট
        </button>
        <button class="manage-tab-btn" id="main-btn-savings" onclick="showSettingsMain('savings')">
          <i class="fas fa-piggy-bank"></i> সঞ্চয় প্ল্যান
        </button>
      </div>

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
            <button class="manage-tab-btn" id="btn-cat-income" onclick="setCategoryType('income')">আয়</button>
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
        <div id="savingsDayGrid" style="max-height:60vh; overflow-y:auto; margin-top:8px;"></div>
      </div>

      <p id="statusMsg"></p>
    </div>
  `;

  showSettingsMain('none');
  showSettingsTab('none');
  setCategoryType(currentManageType || 'income');
  loadWalletsToSelect();
}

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

  if (!showManage) showSettingsTab('none');
  if (showSavings) loadSavingsPlanPanel();
};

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

  document.getElementById('btn-cat-income')?.classList.toggle('active', type === 'income');
  document.getElementById('btn-cat-expense')?.classList.toggle('active', type === 'expense');

  const btnIncome = document.getElementById('btn-cat-income');
  const btnExpense = document.getElementById('btn-cat-expense');
  if (btnIncome) btnIncome.style.background = (type === 'income') ? '#4caf50' : 'rgba(255,255,255,0.1)';
  if (btnExpense) btnExpense.style.background = (type === 'expense') ? '#ef4444' : 'rgba(255,255,255,0.1)';

  loadCategoriesToSelect();
};


// ============================================
// 📌 সেকশন ০৬: CATEGORY FUNCTIONS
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
  if (newName === null) return;

  const trimmed = newName.trim();
  if (trimmed === '') {
    alert('নাম খালি রাখা যাবে না!');
    return;
  }
  if (trimmed === cat.name) {
    alert('আগের নামের সাথেই মিলে গেছে — কোনো পরিবর্তন করা হয়নি।');
    return;
  }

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

async function deleteCategory(id) {
  const cat = window.currentCategoryList.find(c => c.id === id);
  if (!cat) return;
  if (!currentUser) return;

  try {
    const SUMMARY_LIMIT = 200;
    const txSnap = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("transactions")
      .where("category", "==", cat.name)
      .limit(SUMMARY_LIMIT)
      .get();

    const txCount = txSnap.size;
    const isPartial = txCount >= SUMMARY_LIMIT;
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

      const countLabel = convertToBanglaNumber(txCount) + (isPartial ? '+' : '');
      const partialNote = isPartial
        ? `\n(প্রথম ${convertToBanglaNumber(SUMMARY_LIMIT)}টি লেনদেনের ভিত্তিতে হিসাব — মোট সংখ্যা এর বেশি হতে পারে)`
        : '';
      const walletLabel = convertToBanglaNumber(walletIds.size) + (isPartial ? '+' : '');

      detailText =
        `\n\n📊 এই ক্যাটাগরিতে${isPartial ? ' (আংশিক সারাংশ)' : ''}:\n` +
        `• মোট ${countLabel} টি লেনদেন${partialNote}\n` +
        `• আয়: ৳${formatTaka(incomeSum)}\n` +
        `• ব্যয়: ৳${formatTaka(expenseSum)}\n` +
        `• ${walletLabel} টি ওয়ালেটে এই ক্যাটাগরির লেনদেন আছে\n\n` +
        `⚠️ ক্যাটাগরি ডিলিট করলে:\n` +
        `• ✅ সমস্ত লেনদেন অক্ষুণ্ণ থাকবে (পুরনো ক্যাটাগরি নামেই)\n` +
        `• ✅ ওয়ালেট ব্যালেন্স অপরিবর্তিত থাকবে\n` +
        `• ❌ নতুন লেনদেনে এই ক্যাটাগরি আর দেখাবে না\n\n` +
        `আপনি কি সত্যিই ডিলিট করতে চান?`;
    } else {
      detailText = `\n\nএই ক্যাটাগরিতে কোনো লেনদেন নেই। ডিলিট করবেন?`;
    }

    if (!confirm(`"${cat.name}" ক্যাটাগরি ডিলিট?${detailText}`)) return;

    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("categories").doc(id).delete();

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
// 📌 সেকশন ০৭: WALLET FUNCTIONS (Sync Button সহ)
// ============================================
async function loadWalletsToSelect() {
  const container = document.getElementById('walletListContainer');
  if (!container || !currentUser) return;

  // ✅ ২) Manual Sync বাটন (ওয়ালেট লিস্টের উপরে)
  container.innerHTML = `
    <div style="display:flex; justify-content:flex-end; margin-bottom:8px;">
      <button onclick="window.forceSyncWallets()" style="background:#0ea5e9; border:none; color:#fff; padding:7px 12px; border-radius:8px; cursor:pointer; font-weight:700; font-size:13px;">
        <i class="fas fa-sync-alt"></i> ব্যালেন্স Sync করুন
      </button>
    </div>
    <p style="color:#aaa; text-align:center;">লোড হচ্ছে...</p>
  `;

  try {
    const snapshot = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("wallets")
      .get();

    window.currentWalletList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    window.currentWalletList.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));

    // বাটন রেখে তালিকা রেন্ডার
    const syncBar = document.createElement('div');
    syncBar.style.cssText = 'display:flex; justify-content:flex-end; margin-bottom:8px;';
    syncBar.innerHTML = `
      <button onclick="window.forceSyncWallets()" style="background:#0ea5e9; border:none; color:#fff; padding:7px 12px; border-radius:8px; cursor:pointer; font-weight:700; font-size:13px;">
        <i class="fas fa-sync-alt"></i> ব্যালেন্স Sync করুন
      </button>
    `;
    container.innerHTML = '';
    container.appendChild(syncBar);

    if (window.currentWalletList.length === 0) {
      const empty = document.createElement('p');
      empty.style.cssText = 'color:#aaa; text-align:center;';
      empty.textContent = 'কোনো ওয়ালেট নেই।';
      container.appendChild(empty);
      return;
    }

    window.currentWalletList.forEach(wallet => {
      const div = document.createElement('div');
      div.style.cssText = "display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.1); padding: 10px; border-radius: 8px;";
      const accText = wallet.accountNo
        ? `অ্যাকাউন্ট: ${escapeHtml(wallet.accountNo)}`
        : 'অ্যাকাউন্ট নম্বর নেই';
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

async function editWallet(id) {
  const wallet = window.currentWalletList.find(w => w.id === id);
  if (!wallet) return;

  const newName = prompt('ওয়ালেটের নতুন নাম লিখুন:', wallet.name);
  if (newName === null) return;
  if (newName.trim() === '') {
    alert('নাম খালি রাখা যাবে না!');
    return;
  }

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
// 📌 সেকশন ০৮: SAVINGS PLAN SETTINGS
// ============================================
function getSavingsPlanDays(userData) {
  const n = Math.floor(Number(userData && userData.savingsPlanDays));
  return (Number.isFinite(n) && n > 0) ? n : DEFAULT_SAVINGS_PLAN_DAYS;
}

function savingsDayAmount(day) {
  return 2 * day;
}

function savingsExpectedTotal(n) {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  return k * (k + 1);
}

function savingsShortfall(daysDone, actualSaved) {
  const diff = Math.round((savingsExpectedTotal(daysDone) - (Number(actualSaved) || 0)) * 100) / 100;
  return diff > 0.004 ? diff : 0;
}

function currentCycleDay(totalDone, lastTransferredCount) {
  const start = Math.max(0, Math.floor(Number(lastTransferredCount) || 0));
  const total = Math.max(0, Math.floor(Number(totalDone) || 0));
  return Math.max(0, total - start);
}

function renderSavingsDayGrid() {
  const grid = document.getElementById('savingsDayGrid');
  const input = document.getElementById('savingsPlanDaysInput');
  const tickInfo = document.getElementById('savingsTickInfo');
  if (!grid || !input) return;

  const total = Math.floor(Number(input.value));
  const prevScroll = grid.scrollTop;
  grid.innerHTML = '';
  if (!Number.isFinite(total) || total < 1 || total > 1000) {
    if (tickInfo) tickInfo.textContent = '';
    return;
  }

  const cell = 'padding:8px 6px; border-bottom:1px solid rgba(127,127,127,0.3); text-align:center;';
  let tickedCount = 0;
  let tickedAmount = 0;
  let planAmount = 0;
  let rows = '';

  for (let day = 1; day <= total; day++) {
    const amount = savingsDayAmount(day);
    const ticked = savingsTicks.has(day);
    planAmount += amount;
    if (ticked) { tickedCount++; tickedAmount += amount; }

    rows += `<tr>
      <td style="${cell}">${convertToBanglaNumber(day)}</td>
      <td style="${cell}">${convertToBanglaNumber(amount)} ৳</td>
      <td data-day="${day}" style="${cell} cursor:pointer; font-weight:700; font-size:18px; min-width:56px; ${ticked ? 'background:#10b981; color:#fff;' : 'background:rgba(255,255,255,0.06);'}">${ticked ? '√' : ''}</td>
    </tr>`;
  }

  grid.innerHTML = `
    <table style="width:100%; border-collapse:collapse;">
      <thead>
        <tr style="position:sticky; top:0; background:#374151; color:#fff;">
          <th style="padding:8px 6px;">দিন</th>
          <th style="padding:8px 6px;">টাকা</th>
          <th style="padding:8px 6px;">√</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr style="font-weight:700;">
          <td style="${cell}">মোট</td>
          <td style="${cell}">${convertToBanglaNumber(planAmount)} ৳</td>
          <td style="${cell}">${convertToBanglaNumber(tickedAmount)} ৳</td>
        </tr>
      </tfoot>
    </table>`;
  grid.scrollTop = prevScroll;

  if (tickInfo) {
    tickInfo.textContent =
      `টিক: ${convertToBanglaNumber(tickedCount)} / ${convertToBanglaNumber(total)} দিন | জমা: ${convertToBanglaNumber(tickedAmount)} ৳`;
  }

  grid.onclick = (e) => {
    const c = e.target.closest('td[data-day]');
    if (c) toggleSavingsDay(Number(c.dataset.day));
  };
}

async function toggleSavingsDay(day) {
  if (!currentUser || !Number.isInteger(day)) return;
  if (_tickInFlight.has(day)) return;
  _tickInFlight.add(day);

  const wasTicked = savingsTicks.has(day);
  if (wasTicked) savingsTicks.delete(day); else savingsTicks.add(day);
  renderSavingsDayGrid();

  try {
    await firebase.firestore().collection('users').doc(currentUser.uid).set({
      savingsPlanTicks: wasTicked
        ? firebase.firestore.FieldValue.arrayRemove(day)
        : firebase.firestore.FieldValue.arrayUnion(day)
    }, { merge: true });
  } catch (err) {
    console.error('Savings tick error:', err);
    if (wasTicked) savingsTicks.add(day); else savingsTicks.delete(day);
    renderSavingsDayGrid();
    alert('টিক সেভ করতে সমস্যা হয়েছে!');
  } finally {
    _tickInFlight.delete(day);
  }
}

window.loadSavingsPlanPanel = async function () {
  const input = document.getElementById('savingsPlanDaysInput');
  const info = document.getElementById('savingsPlanInfo');
  if (!input || !info || !currentUser) return;

  if (_savingsPanelLoading) { _savingsPanelReload = true; return; }
  _savingsPanelLoading = true;

  info.textContent = 'লোড হচ্ছে...';
  try {
    const userRef = firebase.firestore().collection('users').doc(currentUser.uid);
    const userDoc = await userRef.get();
    const userData = userDoc.exists ? userDoc.data() : {};
    const planDays = getSavingsPlanDays(userData);
    input.value = planDays;

    savingsTicks = new Set((Array.isArray(userData.savingsPlanTicks) ? userData.savingsPlanTicks : []).map(Number));

    input.oninput = () => {
      if (_savingsGridDebounce) clearTimeout(_savingsGridDebounce);
      _savingsGridDebounce = setTimeout(renderSavingsDayGrid, 250);
    };
    renderSavingsDayGrid();

    const snap = await userRef.collection('transactions').where('category', '==', 'সঞ্চয়').get();
    const dates = new Set();
    let totalSavedAmount = 0;
    snap.forEach(doc => {
      const d = doc.data();
      if (d.date) dates.add(d.date);
      totalSavedAmount += Number(d.amount) || 0;
    });
    const totalDone = dates.size;

    const totalTransferred = Number(userData.totalTransferredSavings) || 0;
    const lastTransferredCount = Number(userData.lastTransferredCount) || 0;
    const cycleDone = currentCycleDay(totalDone, lastTransferredCount);
    const left = Math.max(planDays - cycleDone, 0);
    const actualInCycle = Math.max(0, totalSavedAmount - totalTransferred);

    const expectedSaved = savingsExpectedTotal(cycleDone);
    const shortfall = savingsShortfall(cycleDone, actualInCycle);
    const compareHtml = cycleDone > 0 ? `
      <div>এই চক্রে প্রকৃত জমা: <strong>${formatTakaSmart(actualInCycle)} ৳</strong> | প্ল্যান অনুযায়ী ${convertToBanglaNumber(cycleDone)} দিনে: <strong>${formatTakaSmart(expectedSaved)} ৳</strong></div>
      ${shortfall > 0
        ? `<div style="color:#f59e0b;">ঘাটতি: <strong>${formatTakaSmart(shortfall)} ৳</strong> — পরের জমার সাথে মিলিয়ে দিন</div>`
        : `<div style="color:#10b981;">✅ হিসাব মিলে আছে</div>`}` : '';

    const overflow = cycleDone - planDays;
    const overflowHtml = overflow > 0
      ? `<div style="color:#f59e0b; font-weight:600; margin-top:6px;">⚠️ প্ল্যানের চেয়ে ${convertToBanglaNumber(overflow)} দিন বেশি জমা হয়েছে — এখনই ট্রান্সফার করুন</div>`
      : '';

    info.innerHTML = `
      <div>প্ল্যান: <strong>${convertToBanglaNumber(planDays)}</strong> দিন</div>
      <div>এই চক্রে: <strong>${convertToBanglaNumber(cycleDone)}</strong> দিন সম্পন্ন | বাকি: <strong>${convertToBanglaNumber(left)}</strong> দিন</div>
      <div style="opacity:.75; font-size:12px;">মোট সঞ্চয়: ${convertToBanglaNumber(totalDone)} দিন</div>
      ${compareHtml}
      ${overflowHtml}
      <div style="opacity:.75; font-size:13px;">${convertToBanglaNumber(planDays)} দিন পূর্ণ হলে ওয়ালেটে ট্রান্সফারের অপশন আসবে।</div>
    `;
  } catch (err) {
    console.error('Savings plan load error:', err);
    info.textContent = 'সঞ্চয় প্ল্যান লোড করতে সমস্যা হয়েছে!';
  } finally {
    _savingsPanelLoading = false;
    if (_savingsPanelReload) {
      _savingsPanelReload = false;
      loadSavingsPlanPanel();
    }
  }
};

window.saveSavingsPlan = async function () {
  const input = document.getElementById('savingsPlanDaysInput');
  const btn = document.getElementById('saveSavingsPlanBtn');
  const msg = document.getElementById('statusMsg');
  if (!input || !currentUser) return;

  const showMsg = (text, isError) => {
    if (!msg) return;
    msg.textContent = text;
    msg.style.color = isError ? 'red' : 'green';
    setTimeout(() => { if (msg) msg.textContent = ''; }, 4000);
  };

  const days = Number(input.value);
  if (!Number.isInteger(days) || days < 1 || days > 1000) {
    showMsg('১ থেকে ১০০০ এর মধ্যে একটি পূর্ণসংখ্যা দিন।', true);
    return;
  }

  if (btn) btn.disabled = true;
  try {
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
// 📌 সেকশন ০৯: SAVINGS SETTINGS (সাইডবার)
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
    } catch (queryErr) {
      const statusDiv = document.getElementById('today-saving-status');
      if (statusDiv) {
        statusDiv.className = 'warning';
        statusDiv.innerHTML = '<div class="scroll-text">⚠️ সঞ্চয় স্ট্যাটাস লোড করা যায়নি।</div>';
      }
      throw queryErr;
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
    const totalDone = uniqueDates.size;

    const statusDiv = document.getElementById('today-saving-status');
    if (!statusDiv) return;

    const userDoc = await userRef.get();
    const userData = (userDoc.exists && userDoc.data()) || {};
    const totalTransferred = Number(userData.totalTransferredSavings) || 0;
    const lastTransferredCount = Number(userData.lastTransferredCount) || 0;

    const currentSavingsBalance = totalSavedAmount - totalTransferred;
    const planDays = getSavingsPlanDays(userData);
    const cycleDone = currentCycleDay(totalDone, lastTransferredCount);

    if (cycleDone >= planDays && currentSavingsBalance > 0) {

      let wallets = [];
      try {
        const walletsSnap = await firebase.firestore().collection("users").doc(uid).collection("wallets").get();
        wallets = walletsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        wallets.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));
      } catch (walletErr) {
        console.error('Wallet load error:', walletErr);
      }

      if (wallets.length === 0) {
        statusDiv.className = 'warning';
        statusDiv.innerHTML = `
          <div style="text-align:center;">
            <p>🎉 অভিনন্দন! আপনি ${convertToBanglaNumber(cycleDone)} দিন সঞ্চয় করেছেন (প্ল্যান: ${convertToBanglaNumber(planDays)} দিন)।</p>
            <p>⚠️ ট্রান্সফার করার জন্য প্রথমে একটি ওয়ালেট তৈরি করুন।</p>
            <button onclick="document.getElementById('nav-settings').click()" style="margin-top:10px; padding:8px 15px; background:#3b82f6; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
              সেটিংসে যান
            </button>
          </div>
        `;
        return;
      }

      const walletOptions = wallets.map(w => {
        const name = escapeHtml(w.name || 'ওয়ালেট');
        const acc = w.accountNo ? ` (${escapeHtml(w.accountNo)})` : '';
        const bal = formatTaka(w.balance);
        return `<option value="${escapeHtml(w.id)}">${name}${acc} — ৳${bal}</option>`;
      }).join('');

      statusDiv.className = 'success';
      statusDiv.innerHTML = `
        <div style="text-align:center;">
          <p>🎉 অভিনন্দন! আপনি ${convertToBanglaNumber(cycleDone)} দিন সঞ্চয় করেছেন (প্ল্যান: ${convertToBanglaNumber(planDays)} দিন)।</p>
          <p>বর্তমান সঞ্চয় ব্যালেন্স: <strong>${formatTakaSmart(currentSavingsBalance)} ৳</strong></p>
          <select id="transferWalletSelect" style="margin-top:8px; padding:8px; width:100%; max-width:280px; border-radius:6px; border:1px solid rgba(255,255,255,0.3); background:rgba(255,255,255,0.1); color:white;">
            <option value="">— ওয়ালেট বাছুন —</option>
            ${walletOptions}
          </select>
          <br>
          <button id="transferSavingsBtn" style="margin-top:10px; padding:8px 15px; background:#10b981; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
            ওয়ালেটে ট্রান্সফার করুন
          </button>
        </div>
      `;

      const transferBtn = document.getElementById('transferSavingsBtn');
      const walletSelect = document.getElementById('transferWalletSelect');
      if (!transferBtn || !walletSelect) return;

      transferBtn.addEventListener('click', async () => {
        const selectedWalletId = walletSelect.value;
        if (!selectedWalletId) {
          alert('প্রথমে একটি ওয়ালেট বাছুন!');
          return;
        }

        transferBtn.disabled = true;
        transferBtn.textContent = 'অপেক্ষা...';

        try {
          const walletRef = firebase.firestore().collection("users").doc(uid).collection("wallets").doc(selectedWalletId);

          const result = await firebase.firestore().runTransaction(async (transaction) => {
            const latestSnap = await transaction.get(transactionsRef.where("category", "==", "সঞ্চয়"));
            const latestUserDoc = await transaction.get(userRef);
            const walletDoc = await transaction.get(walletRef);

            if (!walletDoc.exists) {
              throw new Error('WALLET_NOT_FOUND');
            }

            const latestDates = new Set();
            let latestTotal = 0;
            latestSnap.forEach(d => {
              const data = d.data();
              if (data.date) latestDates.add(data.date);
              latestTotal += Number(data.amount) || 0;
            });
            const latestTotalDone = latestDates.size;

            const latestTransferred = Number(latestUserDoc.data()?.totalTransferredSavings) || 0;
            const freshBalance = latestTotal - latestTransferred;

            if (freshBalance <= 0) {
              throw new Error('NO_BALANCE');
            }

            const txRef = transactionsRef.doc();
            transaction.set(txRef, {
              type: 'income',
              category: 'সঞ্চয় ট্রান্সফার',
              amount: freshBalance,
              walletId: selectedWalletId,
              date: today,
              createdAt: new Date().toISOString(),
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(walletRef, {
              balance: firebase.firestore.FieldValue.increment(freshBalance)
            });

            transaction.update(userRef, {
              totalTransferredSavings: latestTransferred + freshBalance,
              lastTransferredCount: latestTotalDone
            });

            return {
              amount: freshBalance,
              walletName: walletDoc.data()?.name || 'ওয়ালেট',
              transferredDays: latestTotalDone
            };
          });

          alert(`সফলভাবে "${result.walletName}" ওয়ালেটে ${formatTakaSmart(result.amount)} ৳ ট্রান্সফার হয়েছে!\n\nনতুন চক্র শুরু হবে পরের দিন থেকে — আবার ২ ৳ দিয়ে।`);

          const activeNav = document.querySelector('.menu-button.active');
          if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
            loadDashboardSummary();
          }

          const savingsPanel = document.getElementById('settings-savings-panel');
          if (savingsPanel && savingsPanel.style.display === 'block') {
            loadSavingsPlanPanel();
          }

          checkTodaySavingFromTransactions(uid);

        } catch (err) {
          console.error("Transfer error:", err);
          if (err.message === 'WALLET_NOT_FOUND') {
            alert('নির্বাচিত ওয়ালেটটি আর নেই! সেটিংস থেকে নতুন ওয়ালেট বাছুন।');
          } else if (err.message === 'NO_BALANCE') {
            alert('ট্রান্সফার করার মতো ব্যালেন্স নেই!');
          } else {
            alert('ট্রান্সফার করতে সমস্যা হয়েছে!');
          }
          transferBtn.disabled = false;
          transferBtn.textContent = 'ওয়ালেটে ট্রান্সফার করুন';
        }
      });

      return;
    }

    const shortfall = savingsShortfall(cycleDone, currentSavingsBalance);
    const shortfallText = shortfall > 0
      ? ` আগের ঘাটতি: <strong>${formatTakaSmart(shortfall)} ৳</strong>।`
      : '';

    if (hasToday && cycleDone < 1) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `<div class="scroll-text">✅ আগের চক্র সম্পূর্ণ ও ট্রান্সফার হয়েছে। নতুন চক্র শুরু হবে পরের দিন থেকে — দিন ১ = ২ ৳ (প্ল্যান: ${convertToBanglaNumber(planDays)} দিন)।</div>`;
      return;
    }

    if (hasToday) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `<div class="scroll-text">✅ আজকের (${todayFormattedForMsg}) সঞ্চয় সম্পন্ন হয়েছে — এই চক্রে ${convertToBanglaNumber(cycleDone)} নম্বর দিন (প্ল্যান: ${convertToBanglaNumber(planDays)} দিন)।${shortfallText}</div>`;
    } else {
      const todayDayNumber = cycleDone + 1;
      const todaySavingAmount = savingsDayAmount(todayDayNumber);
      const payToday = todaySavingAmount + shortfall;
      statusDiv.className = 'warning';
      const amountText = shortfall > 0
        ? `আজকের সঞ্চয়: <strong>${formatTakaSmart(todaySavingAmount)} ৳</strong> + আগের ঘাটতি <strong>${formatTakaSmart(shortfall)} ৳</strong> = মোট <strong>${formatTakaSmart(payToday)} ৳</strong>`
        : `আজকের সঞ্চয়: <strong>${formatTakaSmart(todaySavingAmount)} ৳</strong>`;
      statusDiv.innerHTML = `<div class="scroll-text">⚠️ ${todayFormattedForMsg} তারিখে সঞ্চয় জমা হয়নি। এই চক্রে ${convertToBanglaNumber(todayDayNumber)} নম্বর দিন — ${amountText} (প্ল্যান: ${convertToBanglaNumber(planDays)} দিন)।</div>`;
    }
  } catch (error) {
    console.error("সঞ্চয় চেক সমস্যা:", error);
  }
}


// ============================================
// 📌 সেকশন ১০: SMART DAILY EXPENSE ALERT (Index-Free)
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
      .where("date", ">=", past7DaysString)
      .get();

    let todayUnnecessaryExpense = 0;
    let past7DaysUnnecessaryTotal = 0;
    const uniqueDates = new Set();

    snapshot.forEach(doc => {
      const data = doc.data();
      if (data.type !== "expense") return;
      const date = data.date;
      if (!date || date > todayString) return;

      const amount = Number(data.amount) || 0;
      const category = data.category || '';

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

    const pastDaysCount = uniqueDates.size > 0 ? uniqueDates.size : 1;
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
          আজকের অপ্রয়োজনীয় খরচ গত ৭ দিনের গড়ের চেয়ে <strong style="color: #ef4444;">${convertToBanglaNumber(Math.round(diff))} ৳</strong> বেশি।<br>
          <span style="font-size: 0.8rem; opacity: 0.8;">অপ্রয়োজনীয় খরচ কমান!</span>
        </div>
      `;
    } else {
      warningDiv.style.display = 'none';
    }

  } catch (error) {
    console.error("দৈনিক খরচের সতর্কবার্তা চেক করতে সমস্যা:", error);
  }
}


// ============================================
// 📌 সেকশন ১১: UTILITY FUNCTIONS + WALLET SYNC ENGINE + SAFE QUERY
// ============================================

/**
 * ✅ ১ ও ২) Smart Wallet Balance Sync Engine
 * - Transactions থেকে প্রতিটি ওয়ালেটের প্রত্যাশিত ব্যালেন্স হিসাব করে
 * - Firestore-এর balance-এর সাথে অমিল থাকলে batch update করে ঠিক করে
 * - force=false হলে 10 সেকেন্ডের cooldown (বারবার কল আটকায়)
 * - force=true হলে সাথে সাথে চলে (ম্যানুয়াল বাটন/কনসোল থেকে)
 * @returns {Promise<boolean>} কোনো ওয়ালেট আপডেট হয়েছে কিনা
 */
async function syncWalletBalances(uid, { force = false } = {}) {
  if (!uid) return false;
  if (_walletSyncInFlight) return false;
  const now = Date.now();
  if (!force && now - _lastWalletSyncAt < 10000) return false;

  _walletSyncInFlight = true;
  let updatedAny = false;

  try {
    const db = firebase.firestore();
    const userRef = db.collection('users').doc(uid);
    const [wSnap, tSnap] = await Promise.all([
      userRef.collection('wallets').get(),
      userRef.collection('transactions').get()
    ]);

    if (wSnap.empty) return false;

    const expected = {};
    wSnap.forEach(d => { expected[d.id] = 0; });

    tSnap.forEach(d => {
      const t = d.data();
      const amt = Number(t.amount) || 0;
      const cat = t.category || '';
      const type = t.type || '';

      // ওয়ালেট টু ওয়ালেট ট্রান্সফার
      if (type === 'transfer' || cat === 'ওয়ালেট ট্রান্সফার') {
        const fromId = t.fromWalletId || t.fromWallet || t.walletId;
        const toId = t.toWalletId || t.toWallet || t.targetWalletId;
        if (fromId && (fromId in expected)) expected[fromId] -= amt;
        if (toId && (toId in expected)) expected[toId] += amt;
        return;
      }

      const wid = t.walletId;
      if (!wid || !(wid in expected)) return;

      let eff = type;
      if (cat === 'সঞ্চয়') eff = 'expense';
      if (cat === 'সঞ্চয় ট্রান্সফার') eff = 'income';
      if (cat === 'লোন গ্রহণ') eff = 'income';
      if (cat === 'লোন পরিশোধ') eff = 'expense';

      if (eff === 'income') expected[wid] += amt;
      else if (eff === 'expense') expected[wid] -= amt;
    });

    const batch = db.batch();
    let changed = 0;

    wSnap.forEach(d => {
      const oldBal = Math.round((Number(d.data().balance) || 0) * 100) / 100;
      const newBal = Math.round((expected[d.id] || 0) * 100) / 100;
      if (Math.abs(oldBal - newBal) > 0.004) {
        batch.update(d.ref, { balance: newBal });
        changed++;
        console.log(`🔧 ${d.data().name}: ${oldBal.toFixed(2)} → ${newBal.toFixed(2)}`);
      }
    });

    if (changed > 0) {
      await batch.commit();
      updatedAny = true;
      console.log(`✅ ${changed} টি ওয়ালেটের ব্যালেন্স ঠিক করা হয়েছে।`);
    }

    _lastWalletSyncAt = Date.now();
  } catch (e) {
    console.error('Wallet sync error:', e);
  } finally {
    _walletSyncInFlight = false;
  }
  return updatedAny;
}

// ✅ ম্যানুয়াল Sync ফাংশন (বাটন / Console থেকে)
window.forceSyncWallets = async function () {
  if (!currentUser) {
    alert('প্রথমে লগইন করুন!');
    return;
  }

  const statusEl = document.getElementById('statusMsg');
  const showMsg = (text, color) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color = color || '#10b981';
    setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 4000);
  };

  showMsg('🔄 ব্যালেন্স Sync হচ্ছে...', '#38bdf8');

  const updated = await syncWalletBalances(currentUser.uid, { force: true });

  if (typeof loadWalletsToSelect === 'function') {
    await loadWalletsToSelect();
  }

  const activeNav = document.querySelector('.menu-button.active');
  if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
    loadDashboardSummary();
  }

  showMsg(
    updated ? '✅ ওয়ালেট ব্যালেন্স Sync সম্পন্ন হয়েছে!' : '✅ সব ব্যালেন্স আগে থেকেই ঠিক আছে।',
    '#10b981'
  );
};

// ✅ ৩) Safe Query Helper (Composite Index এরর এলে JS ফলব্যাক)
// ব্যবহার: await window.safeTxQuery(uid, [{field:'type',op:'==',val:'expense'}, {field:'date',op:'>=',val:'2025-01-01'}])
window.safeTxQuery = async function (uid, constraints = []) {
  const col = firebase.firestore().collection('users').doc(uid).collection('transactions');

  // প্রথম চেষ্টা: সব constraint সহ
  let q = col;
  const jsFilters = [];
  constraints.forEach(c => {
    try {
      if (c.op && c.val !== undefined) {
        q = q.where(c.field, c.op, c.val);
        jsFilters.push(c);
      }
    } catch (e) {}
  });

  try {
    const snap = await q.get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    if (err && err.code === 'failed-precondition') {
      console.warn('⚠️ Composite index নেই — date/সর্বশেষ ফিল্টারে ফলব্যাক করা হচ্ছে।');

      // ফলব্যাক: শুধু প্রথম date constraint (যদি থাকে) দিয়ে query, বাকিগুলো JS-এ
      const dateCons = constraints.find(c => c.field === 'date' && (c.op === '>=' || c.op === '>'));
      let fallbackQ = col;
      if (dateCons) fallbackQ = fallbackQ.where('date', dateCons.op, dateCons.val);

      const snap = await fallbackQ.get();
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      return rows.filter(row => {
        return constraints.every(c => {
          const v = row[c.field];
          const target = c.val;
          switch (c.op) {
            case '==': return v == target;
            case '!=': return v != target;
            case '>=': return v >= target;
            case '<=': return v <= target;
            case '>': return v > target;
            case '<': return v < target;
            case 'array-contains': return Array.isArray(v) && v.includes(target);
            default: return true;
          }
        });
      });
    }
    throw err;
  }
};


// ============================================
// 📌 Utility Functions (আগের মতো)
// ============================================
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

function formatTaka(number) {
  let n = Number(number);
  if (!Number.isFinite(n)) n = 0;
  n = Math.round(n * 100) / 100;
  if (Object.is(n, -0)) n = 0;
  return convertToBanglaNumber(n.toFixed(2));
}

function formatTakaSmart(number) {
  let n = Number(number);
  if (!Number.isFinite(n)) n = 0;
  n = Math.round(n * 100) / 100;
  if (Object.is(n, -0)) n = 0;
  if (Number.isInteger(n)) return convertToBanglaNumber(n);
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