// ============================================
// main.js — সম্পূর্ণ (সব ফিক্স সহ)
// (onSnapshot + milestone fields + midnight rerender
//  + savings filter + top spending sidebar notice
//  + broken quotes fix + double-click fix)
// ============================================
//
// সূচিপত্র:
//  ১. গ্লোবাল ভেরিয়েবল + UNNECESSARY লিস্ট
//  ২. অথ চেক ও ইনিশিয়ালাইজেশন
//  ৩. নেভিগেশন ও সেকশন অ্যাক্টিভেশন
//  ৪. সেটিংস পেজ
//  ৫. ট্যাব ও টাইপ সুইচার
//  ৬. ক্যাটাগরি ফাংশন
//  ৭. ওয়ালেট ফাংশন
//  ৮. সেভিংস সেটিংস
//  ৯. আজকের সঞ্চয় চেক + transfer (milestone fields সহ)
// ১০. Expense Listener (onSnapshot) + midnight rerender
// ১১. Expense Alert রেন্ডার
// ১২. Top Spending Sidebar Notice
// ১৩. ইউটিলিটি
// ============================================


// ============================================
// ১. গ্লোবাল ভেরিয়েবল + UNNECESSARY লিস্ট
// ============================================
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;

// 🆕 একমাত্র listener
let expenseUnsubscribe = null;

// 🆕 সর্বশেষ expenses cache — midnight re-render-এর জন্য
let latestExpenses = [];

// 🆕 এক UNNECESSARY লিস্ট — exact match
// ⚠️ আপনার Firestore-এর আসল ক্যাটেগরির নাম এখানে বসান।
// Console-এ দেখতে:  await listMyExpenseCategories()
const UNNECESSARY_CATEGORIES = [
  'খাওয়া',
  'বাইরে খাওয়া',
  'রেস্টুরেন্ট',
  'ফাস্ট ফুড',
  'নাস্তা',
  'চা',
  'কফি',
  'চা/কফি',
  'শখ',
  'বিনোদন',
  'সিনেমা',
  'গেম',
  'শপিং',
  'কেনাকাটা',
  'পোশাক',
  'লাইফ স্টাইল',
  'ঘুরাঘুরি',
  'ট্যুর',
  'অন্যান্য',
  'ফালতু খরচ',
  'স্মোকিং',
  'গিফট'
];

function isUnnecessaryCategory(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return false;
  return UNNECESSARY_CATEGORIES.some(k =>
    String(k || '').trim().toLowerCase() === n
  );
}

window.currentCategoryList = [];
window.currentWalletList = [];


// ============================================
// ২. অথ চেক ও ইনিশিয়ালাইজেশন
// ============================================
firebase.auth().onAuthStateChanged(user => {
  if (!user) {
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
  startExpenseListener(user.uid);
});


// ============================================
// ৩. নেভিগেশন ও সেকশন অ্যাক্টিভেশন
// ============================================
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
// ৪. সেটিংস পেজ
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

window.setCategoryType = function (type) {
  currentManageType = type;
  const btnIncome = document.getElementById('btn-cat-income');
  const btnExpense = document.getElementById('btn-cat-expense');
  if (btnIncome) btnIncome.style.background = (type === 'income') ? '#4caf50' : 'rgba(255,255,255,0.1)';
  if (btnExpense) btnExpense.style.background = (type === 'expense') ? '#ef4444' : 'rgba(255,255,255,0.1)';
  loadCategoriesToSelect();
};


// ============================================
// ৬. ক্যাটাগরি ফাংশন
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
  const name = input.value.trim();
  if (!name) return alert('ক্যাটাগরির নাম দিন!');

  try {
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
// ৭. ওয়ালেট ফাংশন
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

async function addNewWallet() {
  if (!currentUser) return;
  const nameInput = document.getElementById('newWalletInput');
  const accInput = document.getElementById('newWalletAccountInput');
  const statusEl = document.getElementById('statusMsg');
  const name = nameInput.value.trim();
  const accountNo = accInput.value.trim();

  if (!name) return alert('ওয়ালেটের নাম দিন!');

  try {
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
// ৮. সেভিংস সেটিংস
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


// ============================================
// ৯. আজকের সঞ্চয় চেক + transfer
// ✅ milestoneCount/prevMilestone save
// ✅ type: 'transfer' (double-count ফিক্স)
// ✅ transferBtn.disabled আগে
// ============================================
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
    const nextTransferMilestone = (Math.floor(dayCount / 100)) * 100;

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

      const transferBtn = document.getElementById('transferSavingsBtn');
      if (transferBtn) {
        transferBtn.addEventListener('click', async () => {
          // ✅ Double-click ফিক্স
          if (transferBtn.disabled) return;

          const walletId = walletSelect.value;
          if (!walletId) return alert('ওয়ালেট নির্বাচন করুন!');

          // ✅ আগে disable, তারপর await
          transferBtn.disabled = true;
          transferBtn.textContent = 'ট্রান্সফার হচ্ছে...';

          try {
            const selectedWalletDoc = await userRef.collection("wallets").doc(walletId).get();
            const selectedWalletName = selectedWalletDoc.exists
              ? (selectedWalletDoc.data().name || 'ওয়ালেট')
              : 'ওয়ালেট';

            const db = firebase.firestore();
            const batch = db.batch();

            // ✅ type: 'transfer' — dashboard-এ double count হবে না
            const transRef = transactionsRef.doc();
            batch.set(transRef, {
              type: 'transfer',
              category: 'সঞ্চয় ট্রান্সফার',
              amount: currentSavingsBalance,
              date: today,
              fromWalletId: null,
              toWalletId: walletId,
              fromWalletName: 'সঞ্চয় পুল',
              toWalletName: selectedWalletName,
              walletId: walletId,

              // ✅ milestone fields — delete-এ restore করার জন্য
              milestoneCount: nextTransferMilestone,
              prevMilestone: lastTransferredCount,

              createdAt: new Date().toISOString(),
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            const walletRef = userRef.collection("wallets").doc(walletId);
            batch.update(walletRef, {
              balance: firebase.firestore.FieldValue.increment(currentSavingsBalance)
            });

            batch.update(userRef, {
              totalTransferredSavings: totalTransferred + currentSavingsBalance,
              lastTransferredCount: nextTransferMilestone
            });

            await batch.commit();

            alert(`✅ ${selectedWalletName}-এ সফলভাবে ${convertToBanglaNumber(currentSavingsBalance)} টাকা ট্রান্সফার হয়েছে!`);

            const activeNav = document.querySelector('.menu-button.active');
            if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
              loadDashboardSummary();
            }
            checkTodaySavingFromTransactions(uid);
          } catch (err) {
            console.error("Transfer error:", err);
            alert('ট্রান্সফার করতে সমস্যা হয়েছে: ' + err.message);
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
// ১০. Expense Listener (onSnapshot)
// ✅ একমাত্র listener — সব expense এখান থেকে
// ✅ Initial load: N reads, তারপর: 1 read per change
// ✅ Cache + midnight rerender (read ছাড়াই)
// ============================================
function startExpenseListener(uid) {
  if (!uid) return;

  if (expenseUnsubscribe) {
    try { expenseUnsubscribe(); } catch (e) {}
    expenseUnsubscribe = null;
  }

  const db = firebase.firestore();
  expenseUnsubscribe = db
    .collection("users").doc(uid)
    .collection("transactions")
    .where("type", "==", "expense")
    .onSnapshot(
      (snapshot) => {
        const expenses = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));

        // ✅ Cache
        latestExpenses = expenses;

        // দুটো ফিচার একই data-তে চালাই
        renderExpenseAlert(expenses);
        renderTopSpendingNotice(expenses);
      },
      (err) => {
        console.error("Expense listener error:", err);
        if (err?.code === 'failed-precondition') {
          console.warn('⚠️ Firestore Composite Index দরকার হতে পারে।');
        }
      }
    );

  // ✅ Cache দিয়ে প্রতি ২মিন re-render (read নেই, midnight ঠিক হবে)
  if (!window._expenseRerenderTimer) {
    window._expenseRerenderTimer = setInterval(() => {
      if (document.hidden) return;
      renderExpenseAlert(latestExpenses);
      renderTopSpendingNotice(latestExpenses);
    }, 2 * 60 * 1000);
  }

  // ✅ ট্যাবে ফিরে এলে সাথে সাথে re-render
  if (!window._expenseVisibilityBound) {
    window._expenseVisibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        renderExpenseAlert(latestExpenses);
        renderTopSpendingNotice(latestExpenses);
      }
    });
  }
}


// ============================================
// ১১. Expense Alert রেন্ডার (গত ৭ দিনের তুলনা)
// ============================================
function renderExpenseAlert(expenses) {
  if (!Array.isArray(expenses)) expenses = [];

  const now = new Date();
  const todayString = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;

  const past7Days = new Date();
  past7Days.setDate(now.getDate() - 7);
  const past7DaysString = `${past7Days.getFullYear()}-${(past7Days.getMonth() + 1).toString().padStart(2, '0')}-${past7Days.getDate().toString().padStart(2, '0')}`;

  let todayUnnecessaryExpense = 0;
  let past7DaysUnnecessaryTotal = 0;
  const uniqueDates = new Set();

  expenses.forEach(d => {
    const date = d.date;
    if (!date || date < past7DaysString || date > todayString) return;

    const amount = Number(d.amount) || 0;
    const category = d.category || '';

    if (isUnnecessaryCategory(category)) {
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
        আজকের অপ্রয়োজনীয় খরচ গত ৭ দিনের গড়ের চেয়ে <strong style="color: #ef4444;">${convertToBanglaNumber(Math.round(diff))} টাকা</strong> বেশি।<br>
        <span style="font-size: 0.8rem; opacity: 0.8;">অপ্রয়োজনীয় খরচ কমান!</span>
      </div>
    `;
  } else {
    warningDiv.style.display = 'none';
  }
}


// ============================================
// ১২. Top Spending Sidebar Notice
// ✅ 'সঞ্চয়' বাদ — savings খরচ নয়
// ============================================
function ensureTopSpendingWidget() {
  let container = document.getElementById('top-spending-sidebar-notice');
  if (container) return container;

  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return null;

  container = document.createElement('div');
  container.id = 'top-spending-sidebar-notice';
  container.style.display = 'none';

  const warningDiv = document.getElementById('expense-warning-status');
  if (warningDiv && warningDiv.parentNode) {
    warningDiv.parentNode.insertBefore(container, warningDiv.nextSibling);
  } else {
    sidebar.appendChild(container);
  }

  return container;
}

function renderTopSpendingNotice(expenses) {
  if (!Array.isArray(expenses)) expenses = [];

  const now = new Date();
  const monthStart = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-01`;
  const monthEnd = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-31`;

  const categoryTotals = {};
  let monthTotal = 0;

  expenses.forEach(d => {
    // ✅ 'সঞ্চয়' বাদ — জমানো, খরচ নয়
    if (d.category === 'সঞ্চয়') return;

    const date = d.date;
    if (!date || date < monthStart || date > monthEnd) return;

    const cat = (d.category || 'অন্যান্য').trim();
    const amount = Number(d.amount) || 0;
    categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
    monthTotal += amount;
  });

  const sorted = Object.entries(categoryTotals)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const container = ensureTopSpendingWidget();
  if (!container) return;

  if (sorted.length === 0) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  const topCat = sorted[0];
  const top3 = sorted.slice(0, 3);

  const unnecessaryTotal = sorted
    .filter(c => isUnnecessaryCategory(c.name))
    .reduce((s, c) => s + c.amount, 0);
  const unnecessaryPct = monthTotal > 0
    ? Math.round((unnecessaryTotal / monthTotal) * 100)
    : 0;

  const isBad = isUnnecessaryCategory(topCat.name);
  const color = isBad ? '#ef4444' : '#10b981';
  const emoji = isBad ? '🔴' : '🟢';

  let miniList = '';
  if (top3.length > 1) {
    miniList = top3.slice(1, 3).map(c => {
      const cBad = isUnnecessaryCategory(c.name);
      return `<div style="display:flex; justify-content:space-between; font-size:11px; margin-top:4px; color:#cbd5e1;">
        <span>${cBad ? '🔴' : '🟢'} ${escapeHtml(c.name)}</span>
        <span style="color:${cBad ? '#ef4444' : '#10b981'}; font-weight:600;">${convertToBanglaNumber(Math.round(c.amount))}৳</span>
      </div>`;
    }).join('');
  }

  container.style.display = 'block';
  container.innerHTML = `
    <div style="
      background: rgba(255, 255, 255, 0.08);
      border-left: 3px solid ${color};
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 10px;
      color: white;
      font-family: 'SolaimanLipi', sans-serif;
    ">
      <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
        <span style="font-size:16px;">${emoji}</span>
        <div style="flex:1;">
          <div style="font-size:12px; font-weight:700;">সবচেয়ে বেশি খরচ</div>
          <div style="font-size:10px; opacity:0.7;">এই মাসে: ${convertToBanglaNumber(Math.round(monthTotal))}৳</div>
        </div>
      </div>
      <div style="font-size:13px; font-weight:800; color:${color}; margin-bottom:4px;">
        ${escapeHtml(topCat.name)} — ${convertToBanglaNumber(Math.round(topCat.amount))}৳
      </div>
      <div style="font-size:10px; color:#9ca3af;">
        ${isBad ? 'অপ্রয়োজনীয়' : 'প্রয়োজনীয়'} · ${convertToBanglaNumber(unnecessaryPct)}% অপ্রয়োজনীয়
      </div>
      ${miniList ? `<div style="margin-top:6px; padding-top:6px; border-top:1px solid rgba(255,255,255,0.1);">${miniList}</div>` : ''}
      ${unnecessaryPct >= 40 ? `
        <div style="margin-top:6px; padding:4px 6px; background:rgba(239,68,68,0.15); border-radius:5px; font-size:10px; color:#fca5a5;">
          💡 ${convertToBanglaNumber(unnecessaryPct)}% খরচ অপ্রয়োজনীয়
        </div>
      ` : ''}
    </div>
  `;
}


// ============================================
// ১৩. ইউটিলিটি
// ============================================
window.listMyExpenseCategories = async function () {
  const uid = currentUser?.uid;
  if (!uid) {
    console.warn('⚠️ আগে লগইন করুন।');
    return [];
  }

  try {
    const snapshot = await firebase.firestore()
      .collection("users").doc(uid)
      .collection("categories")
      .where("type", "==", "expense")
      .get();

    if (snapshot.empty) {
      console.log('📋 কোনো expense ক্যাটেগরি নেই।');
      return [];
    }

    const cats = snapshot.docs.map(d => d.data().name);
    cats.sort((a, b) => (a || '').localeCompare(b || '', 'bn-BD'));

    const analysis = cats.map(name => ({
      'ক্যাটেগরি': name,
      'স্ট্যাটাস': isUnnecessaryCategory(name) ? '🔴 অপ্রয়োজনীয়' : '🟢 প্রয়োজনীয়',
      'JS string': JSON.stringify(name)
    }));

    console.log('📋 আপনার সব expense ক্যাটেগরি:');
    console.table(analysis);

    const bad = analysis.filter(a => a['স্ট্যাটাস'].includes('🔴')).length;
    console.log(`📊 🔴 ${bad}টি অপ্রয়োজনীয় | 🟢 ${analysis.length - bad}টি প্রয়োজনীয়`);
    return cats;
  } catch (err) {
    console.error('❌ ক্যাটেগরি লোডে সমস্যা:', err);
    return [];
  }
};

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function convertToBanglaNumber(number) {
  const banglaDigits = '০১২৩৪৫৬৭৮৯';
  if (number === null || number === undefined) return '';
  return String(number).replace(/[0-9]/g, d => banglaDigits[d]);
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
        console.error("নাম লোডে সমস্যা:", err);
        setName('অতিথি');
      });
  }
}