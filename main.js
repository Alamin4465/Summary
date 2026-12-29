// ============================================
// main.js — সম্পূর্ণ (Final: Profile in Settings + Savings Toggle in Panel + Sync Feedback)
// ============================================

// সূচিপত্র:
//  সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
//  সেকশন ০২: AUTH CHECK & INITIALIZATION
//  সেকশন ০৩: SECTION ACTIVATION
//  সেকশন ০৪: SETTINGS PAGE (৫টি লেফট-অ্যালাইনড বাটন + Sync Feedback + Savings Toggle)
//  সেকশন ০৫: TAB & TYPE SWITCHER
//  সেকশন ০৬: CATEGORY FUNCTIONS
//  সেকশন ০৭: WALLET FUNCTIONS (Sync Button সহ)
//  সেকশন ০৮: SAVINGS PLAN SETTINGS (টিক-সচেতন + প্যানেল টগল)
//  সেকশন ০৯: SAVINGS SETTINGS (সাইডবার স্ট্যাটাস; পুরনো টগল লুকানো)
//  সেকশন ১০: SMART DAILY EXPENSE ALERT (Index-Free)
//  সেকশন ১১: UTILITY + WALLET SYNC ENGINE + SAFE QUERY + USER NAME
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
window._lastSyncResult = null;

// Firestore WebView-friendly settings (long-polling fallback)
try {
  if (typeof firebase !== 'undefined' && firebase.firestore) {
    firebase.firestore().settings({
      experimentalAutoDetectLongPolling: true,
      merge: true
    });
  }
} catch (e) {
  console.warn('Firestore settings:', e);
}


// ============================================
// 📌 সেকশন ০২: AUTH CHECK & INITIALIZATION
// ============================================
firebase.auth().onAuthStateChanged(user => {
  if (!user) {
    stopSavingsLiveSync();
    clearInterval(_expenseSlideTimer);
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

  // ✅ Smart Auto Wallet Sync (দেরিতে, নেটওয়ার্ক রেডি হওয়ার পর)
  setTimeout(() => {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      syncWalletBalances(user.uid, { force: false })
        .then(updated => {
          if (updated) {
            const activeNav = document.querySelector('.menu-button.active');
            if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
              setTimeout(() => loadDashboardSummary(), 150);
            }
          }
        })
        .catch(() => {});
    }
  }, 1500);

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
  startSavingsLiveSync(user.uid);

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
// 📌 সেকশন ০৪: SETTINGS PAGE
// ৫টি লেফট-অ্যালাইনড বাটন + Sync Feedback + Savings Toggle (প্যানেলে)
// ============================================
function loadSettingsPage() {
  const content = document.getElementById('content');
  if (!content) return;

  if (!document.getElementById('settings-main-tabs-style')) {
    const style = document.createElement('style');
    style.id = 'settings-main-tabs-style';
    style.textContent = `
      /* ✅ মেইন ৫টি বাটন ভার্টিক্যাল + বাঁ-দিকে */
      .manage-tabs.settings-main-tabs {
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        flex-wrap: nowrap !important;
        gap: 10px !important;
      }
      .manage-tabs.settings-main-tabs .manage-tab-btn {
        width: 100% !important;
        margin: 0 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        text-align: left !important;
        gap: 10px !important;
        padding: 12px 16px !important;
        font-size: 15px !important;
        border-radius: 10px !important;
      }
      .manage-tabs.settings-main-tabs .manage-tab-btn.sync-btn {
        background: rgba(14, 165, 233, 0.16) !important;
        border: 1px solid rgba(14, 165, 233, 0.55) !important;
        color: #bae6fd !important;
      }
      .manage-tabs.settings-main-tabs .manage-tab-btn.sync-btn:hover {
        background: rgba(14, 165, 233, 0.30) !important;
      }
      .manage-tabs.settings-main-tabs .manage-tab-btn.logout-btn {
        background: rgba(239, 68, 68, 0.16) !important;
        border: 1px solid rgba(239, 68, 68, 0.55) !important;
        color: #fecaca !important;
      }
      .manage-tabs.settings-main-tabs .manage-tab-btn.logout-btn:hover {
        background: rgba(239, 68, 68, 0.30) !important;
      }

      /* ✅ সঞ্চয় প্যানেলের চালু/বন্ধ সুইচ */
      #settings-savings-panel .savings-toggle-row {
        display: flex; align-items: center; justify-content: space-between;
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.12);
        padding: 10px 14px; border-radius: 10px; margin-bottom: 12px;
        font-size: 14px; font-weight: 600;
      }
      #settings-savings-panel .savings-switch {
        position: relative; display: inline-block; width: 46px; height: 26px; flex-shrink: 0;
      }
      #settings-savings-panel .savings-switch input { opacity: 0; width: 0; height: 0; }
      #settings-savings-panel .savings-slider {
        position: absolute; cursor: pointer; inset: 0;
        background: #4b5563; border-radius: 26px; transition: .3s;
      }
      #settings-savings-panel .savings-slider:before {
        content: ""; position: absolute; height: 20px; width: 20px;
        left: 3px; bottom: 3px; background: #fff; border-radius: 50%;
        transition: .3s;
      }
      #settings-savings-panel .savings-switch input:checked + .savings-slider {
        background: #10b981;
      }
      #settings-savings-panel .savings-switch input:checked + .savings-slider:before {
        transform: translateX(20px);
      }
    `;
    document.head.appendChild(style);
  }

  content.innerHTML = `
    <h2 class="titel">সেটিংস</h2>

    <div class="settings-section">

      <!-- ✅ মেইন ৫টি বাটন — লেফট-অ্যালাইনড, ভার্টিক্যাল -->
      <div class="manage-tabs settings-main-tabs">
        <button class="manage-tab-btn" id="main-btn-manage" onclick="showSettingsMain('manage')">
          <i class="fas fa-sliders-h"></i> ক্যাটাগরি / ওয়ালেট
        </button>
        <button class="manage-tab-btn" id="main-btn-savings" onclick="showSettingsMain('savings')">
          <i class="fas fa-piggy-bank"></i> সঞ্চয় প্ল্যান
        </button>
        <button class="manage-tab-btn sync-btn" id="main-btn-sync" onclick="window.settingsAutoSync()">
          <i class="fas fa-sync-alt"></i> Auto Sync
        </button>
        <button class="manage-tab-btn" id="main-btn-profile" onclick="window.settingsProfile()">
          <i class="fas fa-user-circle"></i> প্রোফাইল
        </button>
        <button class="manage-tab-btn logout-btn" id="main-btn-logout" onclick="window.settingsLogout()">
          <i class="fas fa-sign-out-alt"></i> Logout
        </button>
      </div>

      <!-- ✅ Auto Sync ফিডব্যাক বক্স -->
      <div id="sync-feedback" style="display:none; margin-top:12px; padding:12px 14px; border-radius:10px; font-size:13px; line-height:1.7;"></div>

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

        <!-- ✅ সঞ্চয় চালু/বন্ধ সুইচ (সাইডবার থেকে সরিয়ে এখানে) -->
        <div class="savings-toggle-row">
          <span><i class="fas fa-piggy-bank"></i> সঞ্চয় ফিচার চালু</span>
          <label class="savings-switch">
            <input type="checkbox" id="savings-toggle-panel">
            <span class="savings-slider"></span>
          </label>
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

// ✅ Auto Sync — স্পষ্ট ফিডব্যাকসহ
window.settingsAutoSync = async function () {
  const btn = document.getElementById('main-btn-sync');
  const fb = document.getElementById('sync-feedback');
  const statusEl = document.getElementById('statusMsg');
  const originalHtml = btn ? btn.innerHTML : '';

  const showFeedback = (type, html) => {
    if (!fb) return;
    const styles = {
      ok:   { bg: 'rgba(16,185,129,0.16)',  border: 'rgba(16,185,129,0.55)',  color: '#a7f3d0' },
      info: { bg: 'rgba(59,130,246,0.16)',  border: 'rgba(59,130,246,0.55)',  color: '#bfdbfe' },
      warn: { bg: 'rgba(245,158,11,0.16)',  border: 'rgba(245,158,11,0.55)',  color: '#fde68a' },
      err:  { bg: 'rgba(239,68,68,0.16)',   border: 'rgba(239,68,68,0.55)',   color: '#fecaca' }
    };
    const s = styles[type] || styles.info;
    fb.style.display = 'block';
    fb.style.background = s.bg;
    fb.style.border = '1px solid ' + s.border;
    fb.style.color = s.color;
    fb.innerHTML = html;
  };

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sync হচ্ছে...';
  }

  // পুরনো ফল মুছে দিন যাতে ভুল ফিডব্যাক না আসে
  window._lastSyncResult = null;
  showFeedback('info', '🔄 ব্যালেন্স যাচাই করা হচ্ছে, অপেক্ষা করুন...');

  try {
    if (!currentUser) {
      showFeedback('err', '❌ লগইন করুন আগে।');
      return;
    }

    await syncWalletBalances(currentUser.uid, { force: true });
    const res = window._lastSyncResult || {};

    if (res.error === 'offline') {
      showFeedback('warn', '⚠️ ইন্টারনেট নেই — Sync করা যায়নি। সংযোগ ফিরে এলে আবার চেষ্টা করুন।');
    } else if (res.error === 'no-wallets') {
      showFeedback('warn', '⚠️ কোনো ওয়ালেট পাওয়া যায়নি। আগে ওয়ালেট যোগ করুন।');
    } else if (res.error) {
      showFeedback('err', `❌ Sync ব্যর্থ: ${escapeHtml(res.error)}`);
    } else if (res.updated && res.changes && res.changes.length > 0) {
      const rows = res.changes.map(c =>
        `• <strong>${escapeHtml(c.name)}</strong>: ৳${formatTaka(c.oldBal)} → <strong>৳${formatTaka(c.newBal)}</strong>`
      ).join('<br>');
      showFeedback('ok', `✅ Sync সম্পন্ন — ${convertToBanglaNumber(res.changes.length)} টি ওয়ালেট আপডেট হয়েছে:<br>${rows}`);
    } else {
      showFeedback('ok', `✅ সব ব্যালেন্স আগে থেকেই সঠিক। ${convertToBanglaNumber(res.walletCount || 0)} টি ওয়ালেট যাচাই করা হয়েছে।`);
    }

    if (typeof loadWalletsToSelect === 'function') {
      await loadWalletsToSelect();
    }
    const activeNav = document.querySelector('.menu-button.active');
    if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
      loadDashboardSummary();
    }
  } catch (err) {
    console.error('Auto sync error:', err);
    showFeedback('err', `❌ Sync করতে সমস্যা হয়েছে: ${escapeHtml(err.message || 'unknown')}`);
    if (statusEl) statusEl.textContent = '';
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }
};

// ✅ প্রোফাইল বাটনের হ্যান্ডলার
window.settingsProfile = function () {
  const content = document.getElementById('content');
  if (content) content.innerHTML = `<h2 class="titel">প্রোফাইল তথ্য</h2><p>লোড হচ্ছে...</p>`;
  if (typeof loadProfileInfo === 'function') loadProfileInfo();
};

// ✅ Logout বাটনের হ্যান্ডলার
window.settingsLogout = async function () {
  if (!confirm('আপনি কি সত্যিই লগআউট করতে চান?')) return;
  try {
    await firebase.auth().signOut();
  } catch (err) {
    console.error('Logout error:', err);
    alert('লগআউট করতে সমস্যা হয়েছে!');
  }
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

// ✅ লেনদেনগুলো ব্যাচে আপডেট (Firestore-এর এক ব্যাচে সর্বোচ্চ ৫০০)
async function updateTransactionsInBatches(docs, getChanges) {
  const db = firebase.firestore();
  const pending = [];
  docs.forEach(d => {
    const changes = getChanges(d.data());
    if (changes && Object.keys(changes).length) pending.push([d.ref, changes]);
  });
  for (let i = 0; i < pending.length; i += 450) {
    const batch = db.batch();
    pending.slice(i, i + 450).forEach(([ref, changes]) => batch.update(ref, changes));
    await batch.commit();
  }
  return pending.length;
}

async function editCategory(id) {
  const cat = window.currentCategoryList.find(c => c.id === id);
  if (!cat) return;

  const SYSTEM_CATEGORIES = ['সঞ্চয়', 'সঞ্চয় ট্রান্সফার', 'লোন গ্রহণ', 'লোন পরিশোধ', 'ওয়ালেট ট্রান্সফার'];
  if (SYSTEM_CATEGORIES.some(n => n.normalize('NFC') === String(cat.name).normalize('NFC'))) {
    alert('এটা অ্যাপের হিসাবে ব্যবহৃত ক্যাটাগরি, তাই নাম বদলানো যাবে না।');
    return;
  }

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

    // ✅ পুরনো সব লেনদেনেও নতুন নাম
    const txSnap = await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("transactions").get();
    // বাড়তি স্পেস বা বাংলা অক্ষরের ভিন্ন এনকোডিং থাকলেও যেন মিলে যায়
    const key = v => String(v || '').normalize('NFC').trim().toLowerCase();
    const count = await updateTransactionsInBatches(txSnap, t => {
      const otherType = ['income', 'expense'].includes(t.type) &&
        ['income', 'expense'].includes(cat.type) && t.type !== cat.type;
      return (otherType || key(t.category) !== key(cat.name)) ? null : { category: trimmed };
    });

    loadCategoriesToSelect();
    alert(`ক্যাটাগরি আপডেট হয়েছে। ${convertToBanglaNumber(count)}টি লেনদেনে নতুন নাম বসেছে।`);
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

  container.innerHTML = '<p style="color:#aaa; text-align:center;">লোড হচ্ছে...</p>';

  try {
    const snapshot = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("wallets")
      .get();

    window.currentWalletList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    window.currentWalletList.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));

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

    // ✅ লেনদেনে ওয়ালেটের নাম সেভ থাকলে সেগুলোও আপডেট
    if (trimmed !== wallet.name) {
      const txSnap = await firebase.firestore().collection("users").doc(currentUser.uid)
        .collection("transactions").get();
      await updateTransactionsInBatches(txSnap, t => {
        const changes = {};
        [['walletName', 'walletId'], ['fromWalletName', 'fromWalletId'],
         ['toWalletName', 'toWalletId'], ['targetWalletName', 'targetWalletId']]
          .forEach(([nameKey, idKey]) => {
            if (t[nameKey] !== undefined && (t[idKey] === id || t[nameKey] === wallet.name)) {
              changes[nameKey] = trimmed;
            }
          });
        ['wallet', 'fromWallet', 'toWallet'].forEach(key => {
          if (t[key] === wallet.name) changes[key] = trimmed;
        });
        return changes;
      });
    }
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

  if (!info.querySelector('.sp-row')) info.textContent = 'লোড হচ্ছে...';
  try {
    if (!document.getElementById('savings-plan-info-style')) {
      const s = document.createElement('style');
      s.id = 'savings-plan-info-style';
      s.textContent = `
        #savingsPlanInfo {
          margin-top: 14px !important; text-align: left !important; line-height: 1.7;
          background: linear-gradient(135deg, rgba(16,185,129,0.14), rgba(59,130,246,0.10));
          border: 1px solid rgba(255,255,255,0.15); border-radius: 14px; padding: 14px 16px;
          font-size: 14px; color: #e5e7eb; box-shadow: 0 4px 14px rgba(0,0,0,0.25);
          backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        }
        #savingsPlanInfo .sp-row { display:flex; justify-content:space-between; align-items:center; padding:5px 0; gap:10px; }
        #savingsPlanInfo .sp-row + .sp-row { border-top:1px dashed rgba(255,255,255,0.12); }
        #savingsPlanInfo .sp-label { opacity:0.82; font-size:13px; }
        #savingsPlanInfo .sp-value { font-weight:700; font-size:15px; color:#fff; }
        #savingsPlanInfo .sp-compare { margin-top:10px; padding:10px 12px; border-radius:10px; font-size:13px; line-height:1.6; background:rgba(255,255,255,0.06); }
        #savingsPlanInfo .sp-compare.ok { background:rgba(16,185,129,0.18); color:#a7f3d0; border:1px solid rgba(16,185,129,0.35); }
        #savingsPlanInfo .sp-compare.warn { background:rgba(245,158,11,0.18); color:#fde68a; border:1px solid rgba(245,158,11,0.35); }
        #savingsPlanInfo .sp-compare.info { background:rgba(59,130,246,0.18); color:#bfdbfe; border:1px solid rgba(59,130,246,0.35); }
        #savingsPlanInfo .sp-overflow { margin-top:8px; padding:8px 12px; border-radius:10px; background:rgba(239,68,68,0.18); color:#fecaca; border:1px solid rgba(239,68,68,0.35); font-weight:600; font-size:13px; }
        #savingsPlanInfo .sp-foot { margin-top:8px; font-size:12px; opacity:0.7; text-align:center; }
      `;
      document.head.appendChild(s);
    }

    const userRef = firebase.firestore().collection('users').doc(currentUser.uid);
    const userDoc = await userRef.get();
    const userData = userDoc.exists ? userDoc.data() : {};
    const planDays = getSavingsPlanDays(userData);
    if (document.activeElement !== input) input.value = planDays;

    // ✅ প্যানেলের সঞ্চয় টগল সিঙ্ক
    const panelToggle = document.getElementById('savings-toggle-panel');
    const savingsEnabled = userData.savingsEnabled !== false;
    if (panelToggle) {
      panelToggle.checked = savingsEnabled;
      panelToggle.onchange = async (e) => {
        const newStatus = e.target.checked;
        try {
          await firebase.firestore().collection('users').doc(currentUser.uid).update({
            savingsEnabled: newStatus
          });
          if (typeof updateSavingsUI === 'function') {
            updateSavingsUI(newStatus, currentUser.uid);
          }
        } catch (err) {
          console.error('savings toggle update error:', err);
          e.target.checked = !newStatus;
          alert('সঞ্চয় সেটিং আপডেটে সমস্যা হয়েছে!');
        }
      };
    }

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

    const tickedCount = savingsTicks.size;
    const tickedExpected = Array.from(savingsTicks).reduce((s, day) => s + savingsDayAmount(day), 0);

    const expectedByTx = savingsExpectedTotal(cycleDone);
    const expected = Math.max(expectedByTx, tickedExpected);

    const diff = expected - actualInCycle;
    const shortfall = diff > 0.004 ? diff : 0;
    const excess = diff < -0.004 ? -diff : 0;

    let compareHtml = '';
    if (expected > 0 || actualInCycle > 0) {
      if (shortfall > 0) {
        compareHtml = `<div class="sp-compare warn">⚠️ ঘাটতি: <strong>৳${formatTakaSmart(shortfall)}</strong> — টিক/দিন অনুযায়ী প্রত্যাশিত ৳${formatTakaSmart(expected)}, প্রকৃত জমা ৳${formatTakaSmart(actualInCycle)}।</div>`;
      } else if (excess > 0) {
        compareHtml = `<div class="sp-compare info">ℹ️ প্রত্যাশিতের চেয়ে <strong>৳${formatTakaSmart(excess)}</strong> বেশি জমা হয়েছে।</div>`;
      } else {
        compareHtml = `<div class="sp-compare ok">✅ হিসাব মিলে আছে — প্রত্যাশিত ৳${formatTakaSmart(expected)} = প্রকৃত জমা ৳${formatTakaSmart(actualInCycle)}</div>`;
      }
    }

    const overflow = cycleDone - planDays;
    const overflowHtml = overflow > 0
      ? `<div class="sp-overflow">⚠️ প্ল্যানের চেয়ে ${convertToBanglaNumber(overflow)} দিন বেশি জমা হয়েছে — এখনই ট্রান্সফার করুন</div>`
      : '';

    info.innerHTML = `
      <div class="sp-row"><span class="sp-label">প্ল্যান</span><span class="sp-value">${convertToBanglaNumber(planDays)} দিন</span></div>
      <div class="sp-row"><span class="sp-label">এই চক্রে (ট্রানজেকশন)</span><span class="sp-value">${convertToBanglaNumber(cycleDone)} দিন সম্পন্ন</span></div>
      <div class="sp-row"><span class="sp-label">বাকি</span><span class="sp-value">${convertToBanglaNumber(left)} দিন</span></div>
      <div class="sp-row"><span class="sp-label">টিক দেওয়া</span><span class="sp-value">${convertToBanglaNumber(tickedCount)} দিন</span></div>
      <div class="sp-row"><span class="sp-label">টিক অনুযায়ী প্রত্যাশিত</span><span class="sp-value">৳${formatTakaSmart(tickedExpected)}</span></div>
      <div class="sp-row"><span class="sp-label">প্রকৃত জমা (চক্রে)</span><span class="sp-value">৳${formatTakaSmart(actualInCycle)}</span></div>
      ${compareHtml}
      ${overflowHtml}
      <div class="sp-foot">${convertToBanglaNumber(planDays)} দিন পূর্ণ হলে ওয়ালেটে ট্রান্সফারের অপশন আসবে।</div>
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

// ✅ লাইভ সিঙ্ক: সঞ্চয়ের ডাটা বদলালেই হিসাব নিজে থেকে আপডেট হবে (রিফ্রেশ ছাড়া)
let _savingsUnsubs = [];
let _savingsLiveTimer = null;

function stopSavingsLiveSync() {
  _savingsUnsubs.forEach(unsub => unsub());
  _savingsUnsubs = [];
  clearTimeout(_savingsLiveTimer);
}

function startSavingsLiveSync(uid) {
  stopSavingsLiveSync();
  const userRef = firebase.firestore().collection('users').doc(uid);
  let enabled = true;

  const refresh = () => {
    clearTimeout(_savingsLiveTimer);
    _savingsLiveTimer = setTimeout(() => {
      const panel = document.getElementById('settings-savings-panel');
      if (panel && panel.style.display === 'block') loadSavingsPlanPanel();
      if (enabled) checkTodaySavingFromTransactions(uid);
    }, 300);
  };
  const onError = err => console.error('Savings live sync error:', err);

  _savingsUnsubs = [
    userRef.onSnapshot(doc => {
      enabled = !(doc.exists && doc.data().savingsEnabled === false);
      refresh();
    }, onError),
    userRef.collection('transactions').where('category', '==', 'সঞ্চয়').onSnapshot(refresh, onError),
    // আজকের খরচ যোগ/বদল হলে সাইডবারও সাথে সাথে আপডেট
    userRef.collection('transactions').where('date', '>=', new Date().toLocaleDateString('en-CA'))
      .onSnapshot(() => checkMonthlyExpenseAlert(uid), onError)
  ];
}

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
// পুরনো টগল লুকানো; শুধু স্ট্যাটাস UI আপডেট
// ============================================
function hideOldSavingsToggle() {
  const t = document.getElementById('savings-toggle');
  if (!t) return;
  let el = t;
  for (let i = 0; i < 4; i++) {
    const parent = el.parentElement;
    if (!parent || parent === document.body) break;
    const text = (parent.textContent || '').trim();
    // শুধু ছোট টগল-রো হলে লুকাবো (পুরো সাইডবার লুকিয়ে ফেলবো না)
    if (text.length <= 60 && parent.querySelector('#savings-toggle')) {
      el = parent;
    } else break;
  }
  el.style.display = 'none';
}

async function loadSavingsSettings(uid) {
  if (savingsSettingsLoadedFor === uid) return;
  savingsSettingsLoadedFor = uid;

  // পুরনো সাইডবার টগল লুকিয়ে দাও (নতুন টগল সেটিংস → সঞ্চয় প্ল্যানে)
  hideOldSavingsToggle();

  let isSavingsEnabled = true;
  try {
    const userDoc = await firebase.firestore().collection('users').doc(uid).get();
    const data = (userDoc.exists && userDoc.data()) || {};
    isSavingsEnabled = data.savingsEnabled !== undefined ? data.savingsEnabled : true;
  } catch (firestoreErr) {
    console.error('Firestore load error:', firestoreErr);
  }

  // প্যানেলের টগল থাকলে সেটাও সিঙ্ক
  const panelToggle = document.getElementById('savings-toggle-panel');
  if (panelToggle) panelToggle.checked = isSavingsEnabled;

  try {
    if (typeof updateSavingsUI === 'function') {
      updateSavingsUI(isSavingsEnabled, uid);
    }
  } catch (uiErr) {
    console.error('updateSavingsUI error:', uiErr);
  }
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

            // ✅ নতুন চক্রের জন্য টিক রিসেট
            transaction.update(userRef, {
              totalTransferredSavings: latestTransferred + freshBalance,
              lastTransferredCount: latestTotalDone,
              savingsPlanTicks: []
            });

            return {
              amount: freshBalance,
              walletName: walletDoc.data()?.name || 'ওয়ালেট',
              transferredDays: latestTotalDone
            };
          });

          savingsTicks = new Set();
          if (typeof renderSavingsDayGrid === 'function') renderSavingsDayGrid();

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
// ✅ ক্যাটাগরি অনুযায়ী অটো-স্লাইড টেবিল (প্রতি ৩ সেকেন্ডে একটা)
let _expenseSlideTimer = null;
let _expenseSlideIndex = 0;

function renderExpenseSlider(rows) {
  const box = document.getElementById('expense-warning-status');
  if (!box) return;
  clearInterval(_expenseSlideTimer);
  box.style.display = 'block';
  box.style.background = 'transparent';

  const cell = 'padding:4px 6px; border:1px solid rgba(255,255,255,0.2);';
  const line = (label, value) => `<tr><td style="${cell}">${label}</td><td style="${cell} text-align:right; font-weight:700;">${value}</td></tr>`;

  const table = (isUnnecessary) => {
    const list = rows.filter(r => r.isUnnecessary === isUnnecessary);
    const title = isUnnecessary ? '⚠️ অপ্রয়োজনীয় খরচ' : '✅ প্রয়োজনীয় খরচ';
    const color = isUnnecessary ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)';
    let body = `<tr><td colspan="2" style="${cell} text-align:center;">আজ ও গতকাল কোনো খরচ নেই</td></tr>`;
    let count = '';

    if (list.length > 0) {
      const i = _expenseSlideIndex % list.length;
      const r = list[i];
      const diff = r.today - r.yesterday;
      const change = diff > 0 ? `🔺 ${formatTakaSmart(diff)} ৳ বেশি`
        : diff < 0 ? `🔻 ${formatTakaSmart(-diff)} ৳ কম`
        : 'সমান';

      count = ` (${convertToBanglaNumber(i + 1)}/${convertToBanglaNumber(list.length)})`;
      body = line('ক্যাটাগরি', escapeHtml(r.category))
        + line('আজ', `${formatTakaSmart(r.today)} ৳`)
        + line('গতকাল', `${formatTakaSmart(r.yesterday)} ৳`)
        + line('তুলনা', change);

      if (isUnnecessary) {
        const advice = diff > 0 ? '🚨 কমাতে হবে'
          : r.today > 0 ? '⚠️ আরও কমানো ভালো'
          : '👍 আজ খরচ হয়নি';
        body += `<tr><td colspan="2" style="${cell} text-align:center; font-weight:700;">${advice}</td></tr>`;
      }
    }

    return `
      <table style="width:100%; border-collapse:collapse; margin-bottom:8px; font-size:12px; text-align:left;">
        <tr><th colspan="2" style="${cell} text-align:center; background:${color};">${title}${count}</th></tr>
        ${body}
      </table>
    `;
  };

  const show = () => { box.innerHTML = table(false) + table(true); };

  show();
  _expenseSlideTimer = setInterval(() => { _expenseSlideIndex++; show(); }, 3000);
}

async function checkMonthlyExpenseAlert(uid) {
  if (!uid) return;

  const now = new Date();
  const todayString = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;

  const UNNECESSARY_CATEGORIES = [
    'খাওয়া', 'বাইরে খাওয়া', 'রেস্টুরেন্ট', 'ফাস্ট ফুড', 'স্ন্যাকস', 'চা', 'কফি',
    'শখ', 'বিনোদন', 'সিনেমা', 'গেম', 'শপিং', 'কেনাকাটা', 'পোশাক',
    'ঘুরাঘুরি', 'ট্যুর', 'অন্যান্য', 'ফালতু খরচ', 'গিফট'
  ];

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");

    const snapshot = await transactionsRef
      .where("date", ">=", new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toLocaleDateString('en-CA'))
      .get();

    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterdayString = `${y.getFullYear()}-${(y.getMonth() + 1).toString().padStart(2, '0')}-${y.getDate().toString().padStart(2, '0')}`;

    // ক্যাটাগরি অনুযায়ী আজ ও গতকালের খরচ
    const byCategory = new Map();

    snapshot.forEach(doc => {
      const data = doc.data();
      if (data.type !== "expense") return;
      const date = data.date;
      if (date !== todayString && date !== yesterdayString) return;

      const amount = Number(data.amount) || 0;
      const category = data.category || 'অন্যান্য';

      // পুরো শব্দ মিলিয়ে দেখা হয়, যাতে 'চাল'-কে 'চা' ধরা না হয়
      const words = ` ${category.normalize('NFC').trim().toLowerCase().split(/[\s\/,()&-]+/).join(' ')} `;
      const isUnnecessary = UNNECESSARY_CATEGORIES.some(unc =>
        words.includes(` ${unc.normalize('NFC').toLowerCase()} `)
      );

      const row = byCategory.get(category) || { category, isUnnecessary, today: 0, yesterday: 0 };
      if (date === todayString) row.today += amount;
      else row.yesterday += amount;
      byCategory.set(category, row);
    });

    renderExpenseSlider([...byCategory.values()].sort((a, b) => b.today - a.today));

  } catch (error) {
    console.error("দৈনিক খরচের সতর্কবার্তা চেক করতে সমস্যা:", error);
  }
}


// ============================================
// 📌 সেকশন ১১: UTILITY + WALLET SYNC ENGINE + SAFE QUERY + USER NAME
// ============================================

async function syncWalletBalances(uid, { force = false } = {}) {
  if (!uid) return false;
  if (_walletSyncInFlight) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    console.warn('⚠️ অফলাইন — Wallet Sync বাদ');
    window._lastSyncResult = { updated: false, changes: [], walletCount: 0, error: 'offline' };
    return false;
  }

  const now = Date.now();
  if (!force && now - _lastWalletSyncAt < 10000) return false;

  _walletSyncInFlight = true;
  let updatedAny = false;

  try {
    const db = firebase.firestore();
    const userRef = db.collection('users').doc(uid);

    const wSnap = await userRef.collection('wallets').get().catch(err => {
      console.warn('Wallets fetch ব্যর্থ:', err.message);
      return null;
    });
    const tSnap = await userRef.collection('transactions').get().catch(err => {
      console.warn('Transactions fetch ব্যর্থ:', err.message);
      return null;
    });

    if (!wSnap || !tSnap || wSnap.empty) {
      window._lastSyncResult = { updated: false, changes: [], walletCount: 0, error: 'no-wallets' };
      return false;
    }

    const expected = {};
    wSnap.forEach(d => { expected[d.id] = 0; });

    tSnap.forEach(d => {
      const t = d.data();
      const amt = Number(t.amount) || 0;
      const cat = t.category || '';
      const type = t.type || '';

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
    const changes = [];

    wSnap.forEach(d => {
      const oldBal = Math.round((Number(d.data().balance) || 0) * 100) / 100;
      const newBal = Math.round((expected[d.id] || 0) * 100) / 100;
      if (Math.abs(oldBal - newBal) > 0.004) {
        batch.update(d.ref, { balance: newBal });
        changes.push({
          name: d.data().name || 'ওয়ালেট',
          oldBal,
          newBal
        });
        console.log(`🔧 ${d.data().name}: ${oldBal.toFixed(2)} → ${newBal.toFixed(2)}`);
      }
    });

    if (changes.length > 0) {
      await batch.commit();
      updatedAny = true;
      console.log(`✅ ${changes.length} টি ওয়ালেটের ব্যালেন্স ঠিক করা হয়েছে।`);
    }

    window._lastSyncResult = {
      updated: changes.length > 0,
      changes,
      walletCount: wSnap.size,
      error: null,
      at: Date.now()
    };

    _lastWalletSyncAt = Date.now();
  } catch (e) {
    console.error('Wallet sync error:', e);
    window._lastSyncResult = { updated: false, changes: [], walletCount: 0, error: e.message || 'unknown' };
  } finally {
    _walletSyncInFlight = false;
  }
  return updatedAny;
}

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

window.safeTxQuery = async function (uid, constraints = []) {
  const col = firebase.firestore().collection('users').doc(uid).collection('transactions');

  let q = col;
  constraints.forEach(c => {
    try {
      if (c.op && c.val !== undefined) {
        q = q.where(c.field, c.op, c.val);
      }
    } catch (e) {}
  });

  try {
    const snap = await q.get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    if (err && err.code === 'failed-precondition') {
      console.warn('⚠️ Composite index নেই — date-ভিত্তিক ফলব্যাক');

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
// 📌 Utility Functions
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
      </div>
    `;
    userNameDiv.style.cursor = 'default';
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