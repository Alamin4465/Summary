// ============================================
// main.js — সম্পূর্ণ
// (সঞ্চয় ট্রান্সফার ফিক্স + XSS escape + খরচ অ্যালার্ট interval ফিক্স)
// ============================================
//
// সূচিপত্র (Sections):
//  ১. গ্লোবাল ভেরিয়েবল
//  ২. অথ চেক ও ইনিশিয়ালাইজেশন
//  ৩. নেভিগেশন ও সেকশন অ্যাক্টিভেশন
//  ৪. সেটিংস পেজ
//  ৫. ট্যাব ও টাইপ সুইচার
//  ৬. ক্যাটাগরি ফাংশন (যোগ, এডিট, ডিলিট)
//  ৭. ওয়ালেট ফাংশন (যোগ, এডিট, ডিলিট)
//  ৮. সেভিংস সেটিংস (চালু/বন্ধ)
//  ৯. আজকের সঞ্চয় চেক ও ওয়ালেটে ট্রান্সফার (১০০ দিন পূর্ণ হলে)
// ১০. দৈনিক অপ্রয়োজনীয় খরচের সতর্কবার্তা
// ১১. ইউটিলিটি ফাংশন (escapeHtml সহ)
// ============================================


// ============================================
// ১. গ্লোবাল ভেরিয়েবল
// ============================================
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;
let expenseAlertTimer = null; // 🆕 খরচ অ্যালার্টের interval (একটাই চলবে)
window.currentCategoryList = [];
window.currentWalletList = [];


// ============================================
// ২. অথ চেক ও ইনিশিয়ালাইজেশন
// ============================================
firebase.auth().onAuthStateChanged(user => {
  // লগইন না থাকলে লগইন পেজে পাঠানো
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  currentUser = user;

  // ড্যাশবোর্ড চালু করা (DOM রেডি হলে)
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
  startExpenseAlert(user.uid);
});

// 🆕 খরচ অ্যালার্ট শুরু (প্রতি ১০ মিনিটে + ট্যাবে ফিরলে)
function startExpenseAlert(uid) {
  // আগের interval থাকলে বন্ধ (একাধিক interval জমা হওয়া ঠেকাতে)
  if (expenseAlertTimer) {
    clearInterval(expenseAlertTimer);
    expenseAlertTimer = null;
  }

  // প্রথমবার সাথে সাথে চেক
  checkMonthlyExpenseAlert(uid);

  // প্রতি ২ মিনিটে চেক (১ থেকে ৫ এর মধ্যে যেকোনো সংখ্যা দিতে পারেন)
  const EXPENSE_ALERT_INTERVAL_MIN = 2;

  expenseAlertTimer = setInterval(() => {
    // ট্যাব লুকানো থাকলে চেক করব না
    if (document.hidden) return;
    checkMonthlyExpenseAlert(uid);
  }, EXPENSE_ALERT_INTERVAL_MIN * 60 * 1000);

  // ট্যাব/অ্যাপে ফিরে এলে একবার চেক
  if (!window._expenseAlertVisibilityBound) {
    window._expenseAlertVisibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && currentUser) {
        checkMonthlyExpenseAlert(currentUser.uid);
      }
    });
  }
}


// ============================================
// ৩. নেভিগেশন ও সেকশন অ্যাক্টিভেশন
// ============================================
document.addEventListener('DOMContentLoaded', function () {
  // সামারি কার্ডের এন্ট্রি অ্যানিমেশন
  const cards = document.querySelectorAll('.summary-card');
  cards.forEach((card, index) => {
    setTimeout(() => {
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, 300 * index);
  });

  // সাইডবার মেনু বাটন → সেকশনের নাম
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

  // প্রোফাইল কার্ডে ক্লিক করলে প্রোফাইল পেজ
  document.getElementById('user-name')?.addEventListener('click', () => {
    document.querySelectorAll('.menu-button').forEach(btn => btn.classList.remove('active'));
    const content = document.getElementById('content');
    if (content) content.innerHTML = `<h2 class="titel">প্রোফাইল তথ্য</h2><p>লোড হচ্ছে...</p>`;
    if (typeof loadProfileInfo === 'function') loadProfileInfo();
  });
});

// সেকশন অ্যাক্টিভেট করা (কোন বাটনে ক্লিক হলে কোন পেজ লোড হবে)
function activate(button, sectionName) {
  document.querySelectorAll('.menu-button').forEach(btn => btn.classList.remove('active'));
  if (button) button.classList.add('active');

  const content = document.getElementById('content');
  if (!content) return;
  content.innerHTML = `<h2 class="titel">${sectionName}</h2><p>লোড হচ্ছে...</p>`;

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
      content.innerHTML = `<h2 class="titel">${sectionName}</h2><p>এই অংশটি এখনো তৈরি হয়নি।</p>`;
  }
}


// ============================================
// ৪. সেটিংস পেজ (বাটন ভিত্তিক)
// ============================================
function loadSettingsPage() {
  const content = document.getElementById('content');
  if (!content) return;

  content.innerHTML = `
    <h2 class="titel">সেটিংস</h2>

    <div class="settings-section">
      <div class="settings-title">
        <i class="fas fa-cog"></i> সেটিংস ম্যানেজমেন্ট
      </div>

      <div class="manage-tabs">
        <button class="manage-tab-btn active" id="tab-btn-category" onclick="showSettingsTab('category')">
          <i class="fas fa-folder-open"></i> ক্যাটাগরি
        </button>
        <button class="manage-tab-btn" id="tab-btn-wallet" onclick="showSettingsTab('wallet')">
          <i class="fas fa-wallet"></i> ওয়ালেট
        </button>
      </div>

      <div id="manage-category-area" style="display: block;">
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

      <p id="statusMsg"></p>
    </div>
  `;

  showSettingsTab('category');
  loadCategoriesToSelect();
  loadWalletsToSelect();
}


// ============================================
// ৫. ট্যাব ও টাইপ সুইচার
// ============================================

// সেটিংসে ক্যাটাগরি / ওয়ালেট ট্যাব বদল
window.showSettingsTab = function (type) {
  const catBtn = document.getElementById('tab-btn-category');
  const walBtn = document.getElementById('tab-btn-wallet');
  const catArea = document.getElementById('manage-category-area');
  const walArea = document.getElementById('manage-wallet-area');

  if (type === 'category') {
    catBtn.classList.add('active');
    walBtn.classList.remove('active');
    catArea.style.display = 'block';
    walArea.style.display = 'none';
  } else {
    catBtn.classList.remove('active');
    walBtn.classList.add('active');
    catArea.style.display = 'none';
    walArea.style.display = 'block';
  }
};

// ক্যাটাগরির টাইপ (আয় / ব্যয়) বদল
window.setCategoryType = function (type) {
  currentManageType = type;
  const btnIncome = document.getElementById('btn-cat-income');
  const btnExpense = document.getElementById('btn-cat-expense');
  if (btnIncome) btnIncome.style.background = (type === 'income') ? '#4caf50' : 'rgba(255,255,255,0.1)';
  if (btnExpense) btnExpense.style.background = (type === 'expense') ? '#ef4444' : 'rgba(255,255,255,0.1)';
  loadCategoriesToSelect();
};


// ============================================
// ৬. ক্যাটাগরি ফাংশন (যোগ, এডিট, ডিলিট)
// ============================================

// ক্যাটাগরি লিস্ট লোড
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
      // 🆕 XSS escape: নাম ও id দুটোই escape করা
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

// নতুন ক্যাটাগরি যোগ
async function addNewCategory() {
  if (!currentUser) return;
  const input = document.getElementById('newCategoryInput');
  const statusEl = document.getElementById('statusMsg');
  const name = input.value.trim();
  if (!name) return alert('ক্যাটাগরির নাম দিন!');

  try {
    // একই নামে আগে থেকে আছে কিনা চেক
    const existing = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("categories")
      .where("type", "==", currentManageType)
      .where("name", "==", name)
      .get();

    if (!existing.empty) {
      statusEl.textContent = '⚠️ এই নামে ক্যাটাগরি আছে!';
      statusEl.style.color = '#f59e0b';
      return;
    }

    await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("categories")
      .add({
        name: name,
        type: currentManageType,
        createdAt: new Date().toISOString()
      });

    input.value = '';
    statusEl.textContent = '✅ ক্যাটাগরি যোগ হয়েছে।';
    statusEl.style.color = '#10b981';
    loadCategoriesToSelect();
  } catch (err) {
    alert('সমস্যা হয়েছে!');
  }
}

// ক্যাটাগরি এডিট
async function editCategory(id) {
  const cat = window.currentCategoryList.find(c => c.id === id);
  if (!cat) return;
  const newName = prompt('নতুন নাম লিখুন:', cat.name);
  if (!newName || newName.trim() === '' || newName.trim() === cat.name) return;

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("categories").doc(id).update({ name: newName.trim() });
    loadCategoriesToSelect();
  } catch (err) {
    alert('এডিট করতে সমস্যা হয়েছে!');
  }
}

// ক্যাটাগরি ডিলিট
async function deleteCategory(id) {
  if (!confirm('আপনি কি নিশ্চিতভাবে এই ক্যাটাগরিটি ডিলিট করতে চান?')) return;
  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("categories").doc(id).delete();
    loadCategoriesToSelect();
  } catch (err) {
    alert('ডিলিট করতে সমস্যা হয়েছে!');
  }
}


// ============================================
// ৭. ওয়ালেট ফাংশন (যোগ, এডিট, ডিলিট)
// ============================================

// ওয়ালেট লিস্ট লোড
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
      // 🆕 XSS escape: নাম, অ্যাকাউন্ট নম্বর ও id escape করা
      const accText = wallet.accountNo ? `অ্যাকাউন্ট: ${escapeHtml(wallet.accountNo)}` : 'অ্যাকাউন্ট নম্বর নেই';
      div.innerHTML = `
        <div style="display: flex; flex-direction: column; color: white;">
          <span style="font-size: 16px; font-weight: bold;">${escapeHtml(wallet.name)}</span>
          <span style="font-size: 12px; color: #ccc;">${accText}</span>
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

// নতুন ওয়ালেট যোগ
async function addNewWallet() {
  if (!currentUser) return;
  const nameInput = document.getElementById('newWalletInput');
  const accInput = document.getElementById('newWalletAccountInput');
  const statusEl = document.getElementById('statusMsg');
  const name = nameInput.value.trim();
  const accountNo = accInput.value.trim();

  if (!name) return alert('ওয়ালেটের নাম দিন!');

  try {
    // একই নামে আগে থেকে আছে কিনা চেক
    const existing = await firebase.firestore()
      .collection("users").doc(currentUser.uid)
      .collection("wallets")
      .where("name", "==", name)
      .get();

    if (!existing.empty) {
      statusEl.textContent = '⚠️ এই নামে ওয়ালেট আছে!';
      statusEl.style.color = '#f59e0b';
      return;
    }

    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets")
      .add({
        name: name,
        accountNo: accountNo,
        balance: 0,
        createdAt: new Date().toISOString()
      });

    nameInput.value = '';
    accInput.value = '';
    statusEl.textContent = '✅ ওয়ালেট যোগ হয়েছে।';
    statusEl.style.color = '#10b981';
    loadWalletsToSelect();
  } catch (err) {
    alert('সমস্যা হয়েছে!');
  }
}

// ওয়ালেট এডিট (নাম ও অ্যাকাউন্ট নম্বর)
async function editWallet(id) {
  const wallet = window.currentWalletList.find(w => w.id === id);
  if (!wallet) return;

  const newName = prompt('ওয়ালেটের নতুন নাম লিখুন:', wallet.name);
  if (newName === null || newName.trim() === '') return;

  const newAcc = prompt('নতুন অ্যাকাউন্ট নম্বর লিখুন:', wallet.accountNo || '');
  if (newAcc === null) return;

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id).update({ name: newName.trim(), accountNo: newAcc.trim() });
    loadWalletsToSelect();
  } catch (err) {
    alert('এডিট করতে সমস্যা হয়েছে!');
  }
}

// ওয়ালেট ডিলিট
async function deleteWallet(id) {
  if (!confirm('আপনি কি নিশ্চিতভাবে এই ওয়ালেটটি ডিলিট করতে চান?')) return;
  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id).delete();
    loadWalletsToSelect();
  } catch (err) {
    alert('ডিলিট করতে সমস্যা হয়েছে!');
  }
}


// ============================================
// ৮. সেভিংস সেটিংস (চালু / বন্ধ)
// ============================================
async function loadSavingsSettings(uid) {
  const toggle = document.getElementById('savings-toggle');
  if (!toggle) return;

  // একই ইউজারের জন্য বারবার লোড হওয়া ঠেকানো
  if (savingsSettingsLoadedFor === uid) return;
  savingsSettingsLoadedFor = uid;

  let isSavingsEnabled = true;

  // ডেটাবেস থেকে সেভিংস চালু আছে কিনা পড়া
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

  // টগল বদলালে ডেটাবেসে সেভ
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

// সেভিংস চালু/বন্ধ অনুযায়ী সাইডবারের UI আপডেট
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


// ============================================
// ৯. আজকের সঞ্চয় চেক ও ওয়ালেটে ট্রান্সফার
//    ➜ ১০০ দিন সম্পূর্ণ হলেই ট্রান্সফার বাটন আসবে
//    ➜ ওয়ালেট নির্বাচন, walletId সেভ, ওয়ালেট ব্যালেন্স আপডেট,
//      timestamp ব্যবহার, সব কিছু একটাই batch-এ
// ============================================
async function checkTodaySavingFromTransactions(uid) {
  // --- আজকের তারিখ (YYYY-MM-DD) ---
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  const today = `${year}-${month}-${day}`;

  // মেসেজে দেখানোর জন্য বাংলা তারিখ
  const todayFormattedForMsg = `${convertToBanglaNumber(day)}-${convertToBanglaNumber(month)}-${convertToBanglaNumber(year.toString().slice(2))}`;

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");
    const userRef = firebase.firestore().collection("users").doc(uid);

    // --- সব "সঞ্চয়" ক্যাটাগরির এন্ট্রি আনা ---
    let totalSnapshot;
    try {
      totalSnapshot = await transactionsRef.where("category", "==", "সঞ্চয়").get();
    } catch (indexErr) {
      if (indexErr?.code === 'failed-precondition') {
        console.warn('⚠️ Firestore composite index needed.');
      }
      throw indexErr;
    }

    // --- কত দিন সঞ্চয় হয়েছে, মোট কত, আজ হয়েছে কিনা ---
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

    // --- ইউজারের আগের ট্রান্সফার তথ্য ---
    const userDoc = await userRef.get();
    const userData = (userDoc.exists && userDoc.data()) || {};
    const totalTransferred = Number(userData.totalTransferredSavings) || 0;
    const lastTransferredCount = Number(userData.lastTransferredCount) || 0;

    // বর্তমান সঞ্চয় ব্যালেন্স ও পরবর্তী ১০০ দিনের মাইলস্টোন
    const currentSavingsBalance = totalSavedAmount - totalTransferred;
    const nextTransferMilestone = (Math.floor(dayCount / 100)) * 100;

    // ------------------------------------------------
    // ৯.ক. ১০০ দিন পূর্ণ হলে ওয়ালেটে ট্রান্সফারের UI
    // ------------------------------------------------
    if (dayCount >= 100 && nextTransferMilestone > lastTransferredCount && currentSavingsBalance > 0) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `
        <div style="text-align:center;">
          <p>🎉 অভিনন্দন! আপনি ${convertToBanglaNumber(dayCount)} দিন সঞ্চয় পূর্ণ করেছেন।</p>
          <p>বর্তমান সঞ্চয় ব্যালেন্স: <strong>${convertToBanglaNumber(currentSavingsBalance)} টাকা</strong></p>
          <select id="savingsWalletSelect" class="form-input" style="margin-top:10px; height:40px;">
            <option value="">ওয়ালেট নির্বাচন করুন</option>
          </select>
          <button id="transferSavingsBtn" style="margin-top:10px; padding:8px 15px; background:#10b981; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
            ওয়ালেটে ট্রান্সফার করুন
          </button>
        </div>
      `;

      // --- ওয়ালেট ড্রপডাউন ভরা (textContent ব্যবহার, তাই XSS নিরাপদ) ---
      const walletSelect = document.getElementById('savingsWalletSelect');
      try {
        const walletSnap = await userRef.collection("wallets").get();
        walletSnap.docs
          .sort((a, b) => (a.data().name || '').localeCompare(b.data().name || '', 'bn-BD'))
          .forEach(w => {
            const opt = document.createElement('option');
            opt.value = w.id;
            opt.textContent = w.data().name || 'ওয়ালেট';
            walletSelect.appendChild(opt);
          });
      } catch (e) {
        console.error('Wallet load error:', e);
      }

      // --- ট্রান্সফার বাটনের ক্লিক হ্যান্ডলার ---
      const transferBtn = document.getElementById('transferSavingsBtn');
      if (transferBtn) {
        transferBtn.addEventListener('click', async () => {
          const walletId = walletSelect.value;
          if (!walletId) return alert('ওয়ালেট নির্বাচন করুন!');

          // ডাবল ক্লিক ঠেকাতে বাটন বন্ধ
          transferBtn.disabled = true;
          transferBtn.textContent = 'ট্রান্সফার হচ্ছে...';

          try {
            const db = firebase.firestore();
            const batch = db.batch(); // সব কাজ একসাথে সফল হবে, নয়তো কিছুই হবে না

            // ১. ট্রানজেকশন এন্ট্রি (আয় হিসেবে)
            const transRef = transactionsRef.doc();
            batch.set(transRef, {
              type: 'income',
              category: 'সঞ্চয় ট্রান্সফার',
              amount: currentSavingsBalance,
              date: today,
              walletId: walletId,
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            // ২. নির্বাচিত ওয়ালেটের ব্যালেন্স বাড়ানো
            const walletRef = userRef.collection("wallets").doc(walletId);
            batch.update(walletRef, {
              balance: firebase.firestore.FieldValue.increment(currentSavingsBalance)
            });

            // ৩. ইউজারের মোট ট্রান্সফার ও মাইলস্টোন আপডেট
            batch.update(userRef, {
              totalTransferredSavings: totalTransferred + currentSavingsBalance,
              lastTransferredCount: nextTransferMilestone
            });

            await batch.commit();

            alert('সফলভাবে ওয়ালেটে ট্রান্সফার হয়েছে!');

            // ড্যাশবোর্ডে থাকলে রিফ্রেশ
            const activeNav = document.querySelector('.menu-button.active');
            if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
              loadDashboardSummary();
            }
            // সাইডবারের স্ট্যাটাস আবার হিসাব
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

    // ------------------------------------------------
    // ৯.খ. সাধারণ দিনের স্ট্যাটাস (আজ সঞ্চয় হয়েছে / হয়নি)
    // ------------------------------------------------
    if (hasToday) {
      statusDiv.className = 'success';
      statusDiv.innerHTML = `<div class="scroll-text">✅ আজকের (${todayFormattedForMsg}) সঞ্চয় সম্পন্ন হয়েছে।</div>`;
    } else {
      // আজকের সঞ্চয়ের অঙ্ক: ১, ৩, ৫, ৭ ... (2n - 1)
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
// ১০. দৈনিক অপ্রয়োজনীয় খরচের সতর্কবার্তা
//     (গত ৭ দিনের অপ্রয়োজনীয় খরচের গড়ের সাথে আজকের তুলনা)
//     🆕 এখন প্রতি ১০ মিনিটে চলে (সেকশন ২-এর startExpenseAlert দেখুন)
// ============================================
async function checkMonthlyExpenseAlert(uid) {
  if (!uid) return;

  const now = new Date();

  // আজকের তারিখ
  const todayString = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;

  // ৭ দিন আগের তারিখ
  const past7Days = new Date();
  past7Days.setDate(now.getDate() - 7);
  const past7DaysString = `${past7Days.getFullYear()}-${(past7Days.getMonth() + 1).toString().padStart(2, '0')}-${past7Days.getDate().toString().padStart(2, '0')}`;

  // যেসব ক্যাটাগরি অপ্রয়োজনীয় ধরা হবে
  const UNNECESSARY_CATEGORIES = [
    'খাওয়া', 'রেস্টুরেন্ট',  'নাস্তা, 'চা/কফি',
    'শখ', 'বিনোদন',  'শপিং', 'কেনাকাটা', 'পোশাক','লাইফ স্টাইল',
    'ঘুরাঘুরি', 'অন্যান্য', 'স্মোকিং', 'গিফট'
  ];

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");

    // গত ৭ দিন + আজকের সব ব্যয়
    const snapshot = await transactionsRef
      .where("type", "==", "expense")
      .where("date", ">=", past7DaysString)
      .where("date", "<=", todayString)
      .get();

    let todayUnnecessaryExpense = 0;
    let past7DaysUnnecessaryTotal = 0;
    let uniqueDates = new Set();

    // অপ্রয়োজনীয় খরচ আলাদা করা (আজ বনাম আগের দিনগুলো)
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

    // আগের দিনগুলোর দৈনিক গড়
    let pastDaysCount = uniqueDates.size > 0 ? uniqueDates.size : 1;
    const averageDailyUnnecessary = past7DaysUnnecessaryTotal / pastDaysCount;

    const warningDiv = document.getElementById('expense-warning-status');
    if (!warningDiv) return;

    // আজকের খরচ গড়ের চেয়ে বেশি হলে সতর্কবার্তা দেখানো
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
      console.warn('⚠️ Firestore Composite Index দরকার হতে পারে।');
    }
  }
}


// ============================================
// ১১. ইউটিলিটি ফাংশন
// ============================================

// 🆕 HTML escape (XSS প্রতিরোধ) — ইউজারের লেখা নাম innerHTML-এ বসানোর আগে ব্যবহার করুন
// দ্রষ্টব্য: dashboard.js-এও একই নামে একই কাজের ফাংশন আছে, কোনো সমস্যা নেই
function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ইংরেজি সংখ্যা → বাংলা সংখ্যা
function convertToBanglaNumber(number) {
  const banglaDigits = '০১২৩৪৫৬৭৮৯';
  if (number === null || number === undefined) return '';
  return String(number).replace(/[0-9]/g, d => banglaDigits[d]);
}

// সাইডবারে ইউজারের নাম দেখানো
function showUserName(user) {
  const userNameDiv = document.getElementById('user-name');
  if (!userNameDiv) return;

  function setName(name) {
    const finalName = (name && String(name).trim()) ? String(name).trim() : 'অতিথি';
    // 🆕 XSS escape
    userNameDiv.innerHTML = `
      <i class="fas fa-user-circle" style="font-size: 2.2rem; color: var(--primary);"></i>
      <div class="profile-name-row">
        <strong>${escapeHtml(finalName)}</strong>
        <i class="fas fa-sign-in-alt"></i>
      </div>
    `;
  }

  // displayName থাকলে সেটাই, নইলে ডেটাবেস থেকে নাম আনা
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
