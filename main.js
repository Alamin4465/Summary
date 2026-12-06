// ============================================
// main.js — সম্পূর্ণ (Fixed + Smart Daily Average Alert)
// ============================================

// Global Variables
let currentUser = null;
let currentManageType = 'income';
let savingsSettingsLoadedFor = null;
let expenseAlertTimer = null;
window.currentCategoryList = [];
window.currentWalletList = [];

// ============================================
// AUTH CHECK & INITIALIZATION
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

  // 🆕 দৈনিক অপ্রয়োজনীয় খরচের গড় সতর্কবার্তা চেক
  checkMonthlyExpenseAlert(user.uid);
  if (expenseAlertTimer) clearInterval(expenseAlertTimer);
  expenseAlertTimer = setInterval(() => {
    checkMonthlyExpenseAlert(user.uid);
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

  // Accessibility: Enter/Space key support for user-name div
  const userNameEl = document.getElementById('user-name');
  if (userNameEl) {
    userNameEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        userNameEl.click();
      }
    });
  }
});

// ============================================
// 🆕 MISSING FUNCTIONS (যোগ করা হলো)
// ============================================
function showUserName(user) {
  const nameEl = document.querySelector('#user-name .profile-name-row strong');
  if (!nameEl) return;

  firebase.firestore().collection('users').doc(user.uid).get()
    .then(doc => {
      if (doc.exists && doc.data().name) {
        nameEl.textContent = doc.data().name;
      } else if (user.displayName) {
        nameEl.textContent = user.displayName;
      } else if (user.email) {
        nameEl.textContent = user.email.split('@')[0];
      } else {
        nameEl.textContent = 'ব্যবহারকারী';
      }
    })
    .catch(() => {
      nameEl.textContent = user.displayName || (user.email ? user.email.split('@')[0] : 'ব্যবহারকারী');
    });
}

function loadSavingsSettings(uid) {
  if (savingsSettingsLoadedFor === uid) return;
  savingsSettingsLoadedFor = uid;

  const toggle = document.getElementById('savings-toggle');
  const noteEl = document.getElementById('today-saving-status');
  const markBtn = document.getElementById('mark-saving-btn');

  if (!toggle) return;

  const userRef = firebase.firestore().collection('users').doc(uid);

  // Toggle state load
  userRef.get().then(doc => {
    if (doc.exists) {
      const data = doc.data();
      toggle.checked = data.savingsEnabled !== false;
      if (!toggle.checked && noteEl) {
        noteEl.innerHTML = '<span>সেভিংস বন্ধ আছে</span>';
      }
    }
  }).catch(err => console.warn('savings load error:', err));

  // Toggle change
  toggle.addEventListener('change', async () => {
    try {
      await userRef.update({ savingsEnabled: toggle.checked });
      if (!toggle.checked && noteEl) {
        noteEl.innerHTML = '<span>সেভিংস বন্ধ আছে</span>';
        if (markBtn) markBtn.style.display = 'none';
      }
    } catch (err) {
      console.error('savings toggle error:', err);
      toggle.checked = !toggle.checked; // revert
    }
  });

  // আজকের সঞ্চয় status — realtime
  const today = new Date().toISOString().split('T')[0];
  userRef.collection('transactions')
    .where('date', '==', today)
    .where('category', '==', 'সঞ্চয়')
    .onSnapshot(snapshot => {
      if (!noteEl) return;
      if (!toggle.checked) {
        noteEl.innerHTML = '<span>সেভিংস বন্ধ আছে</span>';
        if (markBtn) markBtn.style.display = 'none';
        return;
      }
      if (snapshot.empty) {
        noteEl.innerHTML = '<span style="color:#fbbf24;">⏳ আজকের সঞ্চয় বাকি</span>';
        if (markBtn) markBtn.style.display = 'block';
      } else {
        noteEl.innerHTML = '<span style="color:#34d399;">✅ আজকের সঞ্চয় সম্পন্ন</span>';
        if (markBtn) markBtn.style.display = 'none';
      }
    }, err => console.warn('today saving snapshot error:', err));

  // Mark saving button
  if (markBtn && !markBtn.dataset.bound) {
    markBtn.dataset.bound = '1';
    markBtn.addEventListener('click', async () => {
      markBtn.disabled = true;
      try {
        await userRef.collection('transactions').add({
          date: today,
          type: 'expense',
          category: 'সঞ্চয়',
          amount: 0,
          note: 'দৈনিক সঞ্চয় চিহ্নিত',
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        markBtn.style.display = 'none';
      } catch (err) {
        console.error('mark saving error:', err);
      } finally {
        markBtn.disabled = false;
      }
    });
  }
}

// 🆕 দৈনিক গড় খরচের সতর্কবার্তা
async function checkMonthlyExpenseAlert(uid) {
  const warningEl = document.getElementById('expense-warning-status');
  const warningText = document.getElementById('expense-warning-text');
  if (!warningEl || !warningText || !currentUser) return;

  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString().split('T')[0];

    const snap = await firebase.firestore()
      .collection('users').doc(uid)
      .collection('transactions')
      .where('type', '==', 'expense')
      .where('date', '>=', monthStart)
      .get();

    let total = 0;
    let count = 0;
    snap.forEach(doc => {
      const d = doc.data();
      if (d.category === 'সঞ্চয়') return;
      total += Number(d.amount) || 0;
      count++;
    });

    // Average daily expense
    const dayOfMonth = now.getDate();
    const dailyAvg = dayOfMonth > 0 ? total / dayOfMonth : 0;

    // Threshold: 1000 taka/day (adjustable)
    const THRESHOLD = 1000;
    if (dailyAvg > THRESHOLD) {
      const msg = `⚠️ আপনার দৈনিক গড় খরচ ${Math.round(dailyAvg)} ৳ — লক্ষ্যের বেশি!`;
      warningText.textContent = msg;
      warningEl.style.display = 'block';
    } else {
      warningEl.style.display = 'none';
    }
  } catch (err) {
    console.warn('expense alert error:', err);
  }
}

// ============================================
// SECTION ACTIVATION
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
// SETTINGS PAGE (Button Based)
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
// TAB & TYPE SWITCHER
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
// SAFE HTML ESCAPE (XSS protection)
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
// CATEGORY FUNCTIONS (Add, Edit, Delete)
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
          <button data-edit="${escapeHtml(cat.id)}" class="edit-cat-btn" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button data-del="${escapeHtml(cat.id)}" class="del-cat-btn" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
        </div>
      `;
      // Event delegation — XSS safe
      div.querySelector('.edit-cat-btn').addEventListener('click', () => editCategory(cat.id));
      div.querySelector('.del-cat-btn').addEventListener('click', () => deleteCategory(cat.id));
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
  const btn = document.getElementById('addCategoryBtn');
  const name = input.value.trim();
  if (!name) return alert('ক্যাটাগরির নাম দিন!');

  if (btn) btn.disabled = true;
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
      .add({ name: name, type: currentManageType, createdAt: firebase.firestore.FieldValue.serverTimestamp() });

    input.value = '';
    statusEl.textContent = '✅ ক্যাটাগরি যোগ হয়েছে।';
    statusEl.style.color = '#10b981';
    loadCategoriesToSelect();
  } catch (err) {
    alert('সমস্যা হয়েছে!');
  } finally {
    if (btn) btn.disabled = false;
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
// WALLET FUNCTIONS (Add, Edit, Delete)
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
          <button class="edit-wal-btn" style="background: #f59e0b; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-edit"></i></button>
          <button class="del-wal-btn" style="background: #ef4444; border: none; color: white; padding: 6px 10px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
        </div>
      `;
      div.querySelector('.edit-wal-btn').addEventListener('click', () => editWallet(wallet.id));
      div.querySelector('.del-wal-btn').addEventListener('click', () => deleteWallet(wallet.id));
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
  const btn = document.getElementById('addWalletBtn');
  const name = nameInput.value.trim();
  const accountNo = accInput.value.trim();

  if (!name) return alert('ওয়ালেটের নাম দিন!');

  if (btn) btn.disabled = true;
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
      .add({ name: name, accountNo: accountNo, balance: 0, createdAt: firebase.firestore.FieldValue.serverTimestamp() });

    nameInput.value = '';
    accInput.value = '';
    statusEl.textContent = '✅ ওয়ালেট যোগ হয়েছে।';
    statusEl.style.color = '#10b981';
    loadWalletsToSelect();
  } catch (err) {
    alert('সমস্যা হয়েছে!');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function editWallet(id) {
  const wallet = window.currentWalletList.find(w => w.id === id);
  if (!wallet) return;

  const newName = prompt('নতুন ওয়ালেট নাম:', wallet.name);
  if (newName === null) return;
  const newAcc = prompt('নতুন অ্যাকাউন্ট নম্বর (খালি রাখলে মুছে যাবে):', wallet.accountNo || '');
  if (newAcc === null) return;

  const trimName = newName.trim();
  const trimAcc = newAcc.trim();
  if (!trimName) return alert('নাম খালি রাখা যাবে না!');
  if (trimName === wallet.name && trimAcc === (wallet.accountNo || '')) return;

  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id)
      .update({ name: trimName, accountNo: trimAcc });
    loadWalletsToSelect();
  } catch (err) {
    alert('এডিট করতে সমস্যা হয়েছে!');
  }
}

async function deleteWallet(id) {
  if (!confirm('আপনি কি নিশ্চিতভাবে এই ওয়ালেটটি ডিলিট করতে চান? এর লেনদেনগুলোও থাকবে কিন্তু ওয়ালেট থাকবে না।')) return;
  try {
    await firebase.firestore().collection("users").doc(currentUser.uid)
      .collection("wallets").doc(id).delete();
    loadWalletsToSelect();
  } catch (err) {
    alert('ডিলিট করতে সমস্যা হয়েছে!');
  }
}