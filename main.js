// ============================================
// main.js — সম্পূর্ণ (সাইডবার চার্ট ছাড়া + A ফিক্স)
// ============================================

// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
// ============================================
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;
window.currentCategoryList = [];
window.currentWalletList = [];


// ============================================
// 📌 সেকশন ০২: XSS এস্কেপ হেল্পার
// ============================================
function escapeHtmlMain(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


// ============================================
// 📌 সেকশন ০৩: AUTH STATE LISTENER
// --------------------------------------------
// লগইন হলে:
// - ড্যাশবোর্ড লোড
// - ইউজারনেম দেখাও
// - savings settings লোড
// - প্রতি মিনিটে expense alert চেক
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

  // দৈনিক অপ্রয়োজনীয় খরচের সতর্কবার্তা (শুধু সাইডবারে ছোট alert)
  checkMonthlyExpenseAlert(user.uid);
  setInterval(() => {
    checkMonthlyExpenseAlert(user.uid);
  }, 60000);
});


// ============================================
// 📌 সেকশন ০৪: DOM READY — নেভিগেশন + এনিমেশন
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
    'nav-forms':     'ফর্মস',
    'nav-submit':    'ট্রানজেকশন',
    'nav-filter':    'ফিল্টার',
    'nav-settings':  'সেটিংস'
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
// 📌 সেকশন ০৫: SECTION ACTIVATION (রাউটার)
// ============================================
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
// 📌 সেকশন ০৬: SETTINGS PAGE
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

window.showSettingsTab = function(type) {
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


// ============================================
// 📌 সেকশন ০৭: ক্যাটেগরি টাইপ সুইচার
// ============================================
window.setCategoryType = function (type) {
  currentManageType = type;
  const btnIncome = document.getElementById('btn-cat-income');
  const btnExpense = document.getElementById('btn-cat-expense');
  if (btnIncome) btnIncome.style.background = (type === 'income') ? '#4caf50' : 'rgba(255,255,255,0.1)';
  if (btnExpense) btnExpense.style.background = (type === 'expense') ? '#ef4444' : 'rgba(255,255,255,0.1)';
  loadCategoriesToSelect();
};


// ============================================
// 📌 সেকশন ০৮: ক্যাটেগরি CRUD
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
        <span style="color: white; font-size: 16px;">${escapeHtmlMain(cat.name)}</span>
        <div style="display: flex; gap: 8px;">
          <button onclick="editCategory('${cat.id}')" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button onclick="deleteCategory('${cat.id}')" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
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
// 📌 সেকশন ০৯: ওয়ালেট CRUD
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
        ? `অ্যাকাউন্ট: ${escapeHtmlMain(wallet.accountNo)}`
        : 'অ্যাকাউন্ট নম্বর নেই';
      div.innerHTML = `
        <div style="display: flex; flex-direction: column; color: white;">
          <span style="font-size: 16px; font-weight: bold;">${escapeHtmlMain(wallet.name)}</span>
          <span style="font-size: 12px; color: #ccc;">${accText}</span>
        </div>
        <div style="display: flex; gap: 8px;">
          <button onclick="editWallet('${wallet.id}')" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button onclick="deleteWallet('${wallet.id}')" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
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
// 📌 সেকশন ১০: সেভিংস সেটিংস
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
  if (markBtn) markBtn.style.display = 'none';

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
  }
}


// ============================================
// 📌 সেকশন ১১: ওয়ালেট সিলেক্টর মডাল
// --------------------------------------------
// সঞ্চয় ট্রান্সফারের জন্য একটি ওয়ালেট বেছে নেয়
// Return: Promise<{id, name} | null>
// ============================================
function showWalletSelectorModal(uid, amount) {
  return new Promise(async (resolve) => {
    let wallets = [];
    try {
      const snap = await firebase.firestore()
        .collection("users").doc(uid)
        .collection("wallets")
        .get();
      wallets = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      wallets.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));
    } catch (err) {
      console.error('Wallet fetch error:', err);
      resolve(null);
      return;
    }

    if (wallets.length === 0) {
      const alertFn = (typeof window.customAlert === 'function')
        ? window.customAlert
        : (msg) => Promise.resolve(alert(msg));
      await alertFn("কোনো ওয়ালেট নেই। প্রথমে সেটিংস → ওয়ালেট থেকে একটি ওয়ালেট যোগ করুন।");
      resolve(null);
      return;
    }

    const old = document.querySelector(".app-dialog-backdrop");
    if (old) old.remove();

    const backdrop = document.createElement("div");
    backdrop.className = "app-dialog-backdrop";
    backdrop.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;" +
      "justify-content:center;z-index:100000;padding:16px;";

    const box = document.createElement("div");
    box.style.cssText =
      "max-width:380px;width:100%;background:#1f2937;color:#fff;border:1px solid rgba(255,255,255,0.15);" +
      "border-radius:14px;padding:20px;box-shadow:0 10px 30px rgba(0,0,0,0.5);";

    const title = document.createElement("h3");
    title.textContent = "সঞ্চয় ট্রান্সফার";
    title.style.cssText = "margin:0 0 6px;font-size:17px;text-align:center;";

    const subtitle = document.createElement("p");
    subtitle.innerHTML = `<span style="color:#10b981;font-weight:700;">৳ ${convertToBanglaNumber(amount)}</span> কোথায় পাঠাতে চান?`;
    subtitle.style.cssText = "margin:0 0 14px;font-size:13px;text-align:center;opacity:0.85;";

    const select = document.createElement("select");
    select.className = "form-input";
    select.style.cssText =
      "width:100%;padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);" +
      "background:rgba(255,255,255,0.1);color:#fff;margin-bottom:16px;font-family:inherit;font-size:14px;";

    wallets.forEach(w => {
      const opt = document.createElement("option");
      opt.value = w.id;
      opt.textContent = `${w.name} (${convertToBanglaNumber(Number(w.balance) || 0)} ৳)`;
      select.appendChild(opt);
    });

    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:10px;";

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "বাতিল";
    cancelBtn.style.cssText =
      "flex:1;padding:10px;border:none;border-radius:10px;color:#fff;font-weight:600;" +
      "cursor:pointer;background:#4b5563;font-family:inherit;";

    const confirmBtn = document.createElement("button");
    confirmBtn.textContent = "ট্রান্সফার";
    confirmBtn.style.cssText =
      "flex:1;padding:10px;border:none;border-radius:10px;color:#fff;font-weight:600;" +
      "cursor:pointer;background:#10b981;font-family:inherit;";

    const close = (value) => { backdrop.remove(); resolve(value); };

    cancelBtn.addEventListener("click", () => close(null));
    confirmBtn.addEventListener("click", () => {
      const selectedId = select.value;
      const selected = wallets.find(w => w.id === selectedId);
      if (!selected) return close(null);
      close({ id: selected.id, name: selected.name || 'ওয়ালেট' });
    });

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(confirmBtn);

    box.appendChild(title);
    box.appendChild(subtitle);
    box.appendChild(select);
    box.appendChild(btnRow);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  });
}


// ============================================
// 📌 সেকশন ১২: আজকের সঞ্চয় চেক + ওয়ালেটে ট্রান্সফার
// --------------------------------------------
// ১০০ দিনের মাইলস্টোনে savings transfer-এর সুযোগ দেয়
// ✅ A ফিক্স: type='transfer' + toWalletId + atomic batch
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
          <button id="transferSavingsBtn" style="margin-top:10px; padding:8px 15px; background:#10b981; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
            ওয়ালেটে ট্রান্সফার করুন
          </button>
        </div>
      `;

      const transferBtn = document.getElementById('transferSavingsBtn');
      if (transferBtn) {
        transferBtn.addEventListener('click', async () => {
          try {
            // ✅ ধাপ ১: ওয়ালেট সিলেক্টর
            const selectedWallet = await showWalletSelectorModal(uid, currentSavingsBalance);
            if (!selectedWallet) return;

            // ✅ ধাপ ২: Atomic transfer
            const batch = firebase.firestore().batch();
            const transRef = transactionsRef.doc();
            const walletRef = firebase.firestore()
              .collection("users").doc(uid)
              .collection("wallets").doc(selectedWallet.id);

            batch.set(transRef, {
              type: 'transfer',
              category: 'সঞ্চয় ট্রান্সফার',
              amount: currentSavingsBalance,
              date: today,
              fromWalletId: null,
              toWalletId: selectedWallet.id,
              fromWalletName: 'সঞ্চয় পুল',
              toWalletName: selectedWallet.name,
              walletId: selectedWallet.id,
              createdAt: new Date().toISOString()
            });

            batch.update(walletRef, {
              balance: firebase.firestore.FieldValue.increment(currentSavingsBalance)
            });

            batch.update(userRef, {
              totalTransferredSavings: totalTransferred + currentSavingsBalance,
              lastTransferredCount: nextTransferMilestone
            });

            await batch.commit();

            // ✅ ধাপ ৩: সফল মেসেজ
            const alertFn = (typeof window.customAlert === 'function')
              ? window.customAlert
              : (msg) => Promise.resolve(alert(msg));
            await alertFn(`✅ ${selectedWallet.name}-এ সফলভাবে ${convertToBanglaNumber(currentSavingsBalance)} ৳ ট্রান্সফার হয়েছে!`);

            // ✅ ধাপ ৪: ড্যাশবোর্ড রিফ্রেশ
            const activeNav = document.querySelector('.menu-button.active');
            if (activeNav && activeNav.id === 'nav-dashboard' && typeof loadDashboardSummary === 'function') {
              loadDashboardSummary();
            }

            // ✅ ধাপ ৫: রি-চেক
            checkTodaySavingFromTransactions(uid);
          } catch (err) {
            console.error("Transfer error:", err);
            const alertFn = (typeof window.customAlert === 'function')
              ? window.customAlert
              : (msg) => Promise.resolve(alert(msg));
            await alertFn('ট্রান্সফার করতে সমস্যা হয়েছে: ' + err.message);
          }
        }, { once: true });
      }
      return;
    }

    // আজকের স্ট্যাটাস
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
// 📌 সেকশন ১৩: দৈনিক অপ্রয়োজনীয় খরচ সতর্কবার্তা
// --------------------------------------------
// গত ৭ দিনের গড়ের সাথে আজকের অপ্রয়োজনীয় খরচ তুলনা
// সাইডবারে শুধু ছোট alert দেখায় (কোনো চার্ট নেই)
// ============================================
async function checkMonthlyExpenseAlert(uid) {
  if (!uid) return;

  const now = new Date();

  const past7Days = new Date();
  past7Days.setDate(now.getDate() - 7);
  const past7DaysString = `${past7Days.getFullYear()}-${(past7Days.getMonth() + 1).toString().padStart(2, '0')}-${past7Days.getDate().toString().padStart(2, '0')}`;
  const todayString = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;

  const UNNECESSARY_CATEGORIES = [
    'খাওয়া', 'বাইরে খাওয়া', 'রেস্টুরেন্ট', 'ফাস্ট ফুড', 'স্ন্যাকস', 'চা', 'কফি',
    'শখ', 'বিনোদন', 'সিনেমা', 'গেম', 'শপিং', 'কেনাকাটা', 'পোশাক',
    'ঘুরাঘুরি', 'ট্যুর', 'অন্যান্য', 'ফালতু খরচ', 'গিফট'
  ];

  try {
    const transactionsRef = firebase.firestore().collection("users").doc(uid).collection("transactions");
    const snapshot = await transactionsRef.where("type", "==", "expense").get();

    let todayUnnecessaryExpense = 0;
    let past7DaysUnnecessaryTotal = 0;
    let uniqueDates = new Set();

    snapshot.forEach(doc => {
      const data = doc.data();
      const date = data.date;

      if (!date || date < past7DaysString || date > todayString) return;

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
  }
}


// ============================================
// 📌 সেকশন ১৪: ইউটিলিটি ফাংশন
// ============================================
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
        <strong>${escapeHtmlMain(finalName)}</strong>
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