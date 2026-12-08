// ============================================
// dashboard.js — সম্পূর্ণ (সংশোধিত কালার স্কিম)
// ============================================

let unsubUserDoc = null;
let unsubTransactions = null;
let unsubWallets = null;
let allWalletData = [];
let dashboardUserName = 'ব্যবহারকারী';

// ============================================
// 🎨 ক্যাটেগরি-ভিত্তিক কালার প্যালেট
// ============================================

// 🟢 আয় পরিবার — সবুজের বিভিন্ন শেড
const INCOME_SHADES = [
  '#4caf50', // মাঝারি সবুজ (ডিফল্ট)
  '#66bb6a', // হালকা সবুজ
  '#43a047', // গাঢ় সবুজ
  '#81c784', // প্যাস্টেল সবুজ
  '#2e7d32', // গভীর সবুজ
  '#388e3c', // ফরেস্ট সবুজ
  '#a5d6a7', // সফট সবুজ
  '#8bc34a', // লাইম-গ্রিন
];

// 🔴 ব্যয় পরিবার — লালের বিভিন্ন শেড
const EXPENSE_SHADES = [
  '#f44336', // মাঝারি লাল (ডিফল্ট)
  '#e53935', // উজ্জ্বল লাল
  '#ef5350', // হালকা লাল
  '#e57373', // সফট লাল
  '#d32f2f', // ক্রিমসন
  '#ff7043', // কমলা-লাল
  '#b71c1c', // গভীর লাল
  '#ff8a80', // প্যাস্টেল লাল
];

// ✨ বিশেষ ক্যাটেগরি — পরিবারের সাথে সামঞ্জস্যপূর্ণ, কিন্তু স্বতন্ত্র
const SPECIAL_CATEGORY_COLORS = {
  'লোন গ্রহণ':       'rgba(16, 185, 129, 0.85)',  // emerald — সবুজ পরিবার
  'লোন পরিশোধ':      'rgba(185, 28, 28, 0.85)',   // গাঢ় লাল — লাল পরিবার
  'সঞ্চয় ট্রান্সফার': 'rgba(6, 182, 212, 0.85)',   // সায়ান
  'সঞ্চয়':           'rgba(14, 116, 144, 0.85)',  // গাঢ় সায়ান — ট্রান্সফারের চেয়ে গাঢ়
};

function buildCategoryColorMap(categories, familyShades) {
  const map = {};
  let shadeIdx = 0;
  (categories || []).forEach(cat => {
    if (SPECIAL_CATEGORY_COLORS[cat]) {
      map[cat] = SPECIAL_CATEGORY_COLORS[cat];
    } else {
      map[cat] = familyShades[shadeIdx % familyShades.length];
      shadeIdx++;
    }
  });
  return map;
}

// ============================================
// 🆕 ওয়ালেট স্লাইডার CSS
// ============================================
(function injectWalletSliderCSS() {
  if (document.getElementById('wallet-slider-style')) return;
  const style = document.createElement('style');
  style.id = 'wallet-slider-style';
  style.textContent = `
    .wallet-slider-wrapper {
      width: 100%;
      max-width: 360px;
      position: relative;
      overflow: hidden;
      border-radius: 28px;
      touch-action: pan-y;
      user-select: none;
      cursor: grab;
      margin: 0 auto;
    }
    .wallet-slider-wrapper:active { cursor: grabbing; }

    .wallet-slider-track {
      display: flex;
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }
    .wallet-slider-track.dragging { transition: none; }

    .wallet-card {
      min-width: 100%;
      height: 230px;
      border-radius: 28px;
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: white;
      position: relative;
      overflow: hidden;
      box-shadow: 0 20px 35px -8px rgba(0, 0, 0, 0.6), 0 8px 12px -4px rgba(0, 0, 0, 0.3);
      flex-shrink: 0;
      box-sizing: border-box;
    }
    .wallet-card::before {
      content: '';
      position: absolute;
      top: -50%; left: -20%;
      width: 150%; height: 150%;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.25) 0%, transparent 70%);
      transform: rotate(25deg);
      pointer-events: none;
    }
    
    .wallet-card.card-bkash { background: linear-gradient(135deg, #e2136e 0%, #b00b57 100%); } 
    .wallet-card.card-nagad { background: linear-gradient(135deg, #f7941d 0%, #d97800 100%); } 
    .wallet-card.card-rocket { background: linear-gradient(135deg, #8b2d8b 0%, #5c1d5c 100%); } 
    .wallet-card.card-cash { background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); } 
    .wallet-card.card-ibbl { background: linear-gradient(135deg, #047857 0%, #064e3b 100%); } 
    .wallet-card.card-city { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); } 
    .wallet-card.card-dbbl { background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); } 
    .wallet-card.card-upay { background: linear-gradient(135deg, #ff6b00 0%, #cc5500 100%); } 
    .wallet-card.card-tap { background: linear-gradient(135deg, #004c97 0%, #002f5e 100%); } 
    .wallet-card.card-mcash { background: linear-gradient(135deg, #008080 0%, #005959 100%); } 
    .wallet-card.card-brac { background: linear-gradient(135deg, #004a99 0%, #003366 100%); } 
    .wallet-card.card-sibl { background: linear-gradient(135deg, #007b3e 0%, #004d26 100%); } 
    .wallet-card.card-ucb { background: linear-gradient(135deg, #e31837 0%, #a61227 100%); } 
    .wallet-card.card-agrani { background: linear-gradient(135deg, #00509e 0%, #003366 100%); } 
    .wallet-card.card-janata { background: linear-gradient(135deg, #c8102e 0%, #8c0b20 100%); } 
    .wallet-card.card-sonali { background: linear-gradient(135deg, #0033cc 0%, #001a66 100%); } 
    .wallet-card.card-rupali { background: linear-gradient(135deg, #00a651 0%, #007336 100%); } 
    .wallet-card.card-pubali { background: linear-gradient(135deg, #f7941d 0%, #b86b0b 100%); } 
    .wallet-card.card-prime { background: linear-gradient(135deg, #e31e24 0%, #a61419 100%); } 
    .wallet-card.card-bank { background: linear-gradient(135deg, #0f766e 0%, #115e59 100%); } 

    .wallet-card.card-purple { background: linear-gradient(135deg, #a855f7, #7e22ce); }
    .wallet-card.card-pink   { background: linear-gradient(135deg, #ec4899, #be185d); }
    .wallet-card.card-amber  { background: linear-gradient(135deg, #f59e0b, #b45309); }
    .wallet-card.card-lime   { background: linear-gradient(135deg, #84cc16, #4d7c0f); }
    .wallet-card.card-teal   { background: linear-gradient(135deg, #14b8a6, #0f766e); }
    .wallet-card.card-cyan   { background: linear-gradient(135deg, #06b6d4, #0e7490); }
    .wallet-card.card-indigo { background: linear-gradient(135deg, #6366f1, #4338ca); }
    .wallet-card.card-rose   { background: linear-gradient(135deg, #f43f5e, #be123c); }
    .wallet-card.card-slate  { background: linear-gradient(135deg, #64748b, #334155); }

    .wallet-card.card-total {
      background: linear-gradient(135deg, #6366f1 0%, #4338ca 50%, #312e81 100%);
      border: 1px solid rgba(255, 255, 255, 0.3);
    }
    .wallet-card.wallet-card-loading,
    .wallet-card.wallet-card-empty {
      background: linear-gradient(135deg, #374151 0%, #1f2937 100%);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    .wallet-card .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      position: relative;
      z-index: 1;
    }
    .wallet-card .chip {
      width: 42px; height: 32px;
      background: linear-gradient(145deg, #e6c27a, #b89b4b);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: inset 0 -2px 5px rgba(0, 0, 0, 0.2), 0 2px 5px rgba(0, 0, 0, 0.2);
    }
    .wallet-card .chip::after {
      content: '';
      width: 26px; height: 18px;
      border: 1px solid rgba(0, 0, 0, 0.2);
      border-radius: 4px;
      background: repeating-linear-gradient(45deg, #c9a84b, #c9a84b 3px, #e6c27a 3px, #e6c27a 6px);
    }
    .wallet-card .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
      max-width: 60%;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .wallet-card .bkash-brand { font-style: italic; }
    .wallet-card .nagad-brand { font-style: normal; text-transform: lowercase; }
    .wallet-card .total-brand { font-size: 18px; }

    .wallet-card .balance-section {
      position: relative;
      z-index: 1;
      margin: 4px 0;
    }
    .wallet-card .balance-label {
      font-size: 10px;
      letter-spacing: 1.5px;
      opacity: 0.85;
      text-transform: uppercase;
      margin-bottom: 4px;
      font-weight: 500;
    }
    .wallet-card .balance-amount {
      font-size: 32px;
      font-weight: 800;
      letter-spacing: -0.5px;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .wallet-card .balance-amount .currency {
      font-size: 18px;
      font-weight: 600;
      opacity: 0.9;
    }
    .wallet-card .card-number {
      font-size: 15px;
      letter-spacing: 2px;
      font-weight: 600;
      font-family: 'Courier New', monospace;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
      margin: 6px 0 4px;
      word-spacing: 6px;
      opacity: 0.95;
      position: relative;
      z-index: 1;
    }
    .wallet-card .card-bottom {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 12px;
      opacity: 0.95;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
      position: relative;
      z-index: 1;
    }
    .wallet-card .card-holder { display: flex; flex-direction: column; max-width: 60%; }
    .wallet-card .label {
      font-size: 9px;
      letter-spacing: 1px;
      opacity: 0.8;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .wallet-card .value {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wallet-card .expiry {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .wallet-card .expiry .value { font-size: 13px; font-weight: 600; }

    .wallet-slider-dots {
      display: flex;
      gap: 8px;
      margin-top: 16px;
      justify-content: center;
    }
    .wallet-slider-dot {
      width: 9px; height: 9px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.25);
      transition: all 0.3s ease;
      cursor: pointer;
    }
    .wallet-slider-dot.active {
      background: #ffffff;
      width: 26px;
      border-radius: 6px;
    }

    @media (max-width: 400px) {
      .wallet-card { height: 220px; padding: 18px 20px; }
      .wallet-card .balance-amount { font-size: 28px; }
      .wallet-card .card-number { font-size: 13px; }
      .wallet-card .brand { font-size: 20px; }
    }
  `;
  document.head.appendChild(style);
})();

// ============================================
// 🆕 ক্লিনআপ
// ============================================
function cleanupDashboard() {
  [unsubUserDoc, unsubTransactions, unsubWallets].forEach(fn => {
    if (fn) { try { fn(); } catch (e) {} }
  });
  unsubUserDoc = null;
  unsubTransactions = null;
  unsubWallets = null;

  stopWalletAutoSlide();

  [window._summaryChartInstance, window._categoryChartInstance, lineChartInstance,
   savingTrendGaugeInstance, fuelGaugeInstance].forEach(chart => {
    if (chart) { try { chart.destroy(); } catch (e) {} }
  });
  window._summaryChartInstance = null;
  window._categoryChartInstance = null;
  lineChartInstance = null;
  savingTrendGaugeInstance = null;
  fuelGaugeInstance = null;
}

function isDashboardVisible() {
  return !!document.getElementById('walletSliderTrack');
}

// ============================================
// 🆕 লোন কার্ড CSS
// ============================================
(function injectLoanCardCSS() {
  if (document.getElementById('loan-card-style')) return;
  const style = document.createElement('style');
  style.id = 'loan-card-style';
  style.textContent = `
    .loan-dash-card {
      width: 100%;
      max-width: 500px;
      min-height: 380px;
      box-sizing: border-box;
      border-radius: 14px;
      padding: 20px;
      color: #fff;
      background: var(--glass-bg);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid var(--glass-border);
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .loan-dash-head {
      display: flex; align-items: center; gap: 10px;
      font-size: 16px; font-weight: 700;
    }
    .loan-dash-head i { font-size: 20px; }
    .loan-dash-main { margin: 18px 0 16px; }
    .loan-dash-amount { font-size: 34px; font-weight: 800; line-height: 1.2; }
    .loan-dash-sub { font-size: 14px; opacity: 0.8; margin-top: 2px; }
    .loan-dash-bar {
      height: 14px; border-radius: 999px;
      background: rgba(255, 255, 255, 0.15); overflow: hidden;
    }
    .loan-dash-fill {
      height: 100%; border-radius: 999px;
      transition: width 0.6s ease, background 0.6s ease;
    }
    .loan-dash-percent { font-size: 15px; margin-top: 8px; text-align: right; font-weight: 700; }
    .loan-dash-stats { display: flex; gap: 12px; margin-top: 16px; }
    .loan-dash-stat {
      flex: 1; display: flex; flex-direction: column; gap: 4px;
      padding: 12px 14px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .loan-dash-stat-label { font-size: 12px; opacity: 0.85; }
    .loan-dash-stat-label i { margin-right: 4px; }
    .loan-dash-stat-value { font-size: 17px; font-weight: 700; }
    @media (max-width: 400px) {
      .loan-dash-card { padding: 16px; }
      .loan-dash-amount { font-size: 28px; }
    }
  `;
  document.head.appendChild(style);
})();

// ============================================
// MAIN DASHBOARD
// ============================================
function loadDashboardSummary() {
  if (typeof currentUser === 'undefined' || !currentUser) {
    console.warn('loadDashboardSummary: currentUser not ready');
    return;
  }

  const content = document.getElementById('content');
  if (!content) return;

  cleanupDashboard();
  walletSliderState.currentIndex = 0;

  content.innerHTML = `
    <h2 class="titel">ড্যাশবোর্ড</h2>

    <div id="summary" class="summary-container">
      <div class="summary-card income">
        <div class="card-top">
          <div class="summary-icon-bg"><i class="fas fa-money-bill-wave"></i></div>
          <div class="card-info">
            <h3>মোট আয়</h3>
            <p><span id="totalIncome">০</span> ৳</p>
            <div class="trend up"><i class="fas fa-caret-up"></i> <span id="trendIncome">0%</span></div>
          </div>
        </div>
      </div>

      <div class="summary-card expense">
        <div class="card-top">
          <div class="summary-icon-bg"><i class="fas fa-wallet"></i></div>
          <div class="card-info">
            <h3>মোট ব্যয়</h3>
            <p><span id="totalExpense">০</span> ৳</p>
            <div class="trend up"><i class="fas fa-caret-up"></i> <span id="trendExpense">0%</span></div>
          </div>
        </div>
      </div>

      <div class="summary-card balance">
        <div class="card-top">
          <div class="summary-icon-bg"><i class="fas fa-wallet"></i></div>
          <div class="card-info">
            <h3>বর্তমান ব্যালেন্স</h3>
            <p><span id="balance">০</span> ৳</p>
            <div class="trend up"><i class="fas fa-caret-up"></i> <span id="trendBalance">0%</span></div>
          </div>
        </div>
      </div>
    </div>

    <div id="walletSliderSection" style="margin: 20px 0 25px; display: flex; flex-direction: column; align-items: center;">
      <div class="wallet-slider-wrapper" id="walletSliderWrapper">
        <div class="wallet-slider-track" id="walletSliderTrack">
          <div class="wallet-card wallet-card-loading">
            <div style="display:flex;align-items:center;justify-content:center;height:100%;">
              <i class="fas fa-spinner fa-spin" style="font-size:28px;"></i>
              <span style="margin-left:12px;">ওয়ালেট লোড হচ্ছে...</span>
            </div>
          </div>
        </div>
      </div>
      <div class="wallet-slider-dots" id="walletSliderDots"></div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; margin-bottom: 20px;">
      <div class="chart-wrapper" style="background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; height: 380px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <div id="fuel-gauge" style="width: 100%; height: 100%;"></div>
      </div>
      <div class="chart-wrapper" style="background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; height: 380px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <div id="savingTrendGauge" style="width: 100%; height: 100%;"></div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; margin-bottom: 20px;">
      <div class="chart-wrapper" style="background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; height: 380px; display: flex; flex-direction: column; justify-content: center; overflow: hidden;">
        <div id="chartContainer" style="position: relative; width: 100%; height: 280px; background: transparent;">
          <canvas id="lineChart" style="background: transparent;"></canvas>
        </div>
        <div style="display: flex; justify-content: center; margin-top: 10px; width: 100%;">
          <input type="range" id="dateSlider" min="0" max="0" value="0" step="1"
            style="width:80%; height:16px; appearance:none; -webkit-appearance:none;
                   background:#ccc; border-radius:10px; outline:none; cursor:pointer;" />
        </div>
      </div>
      <div class="chart-wrapper" style="background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; height: 380px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <canvas id="summaryChart" style="background: transparent; width: 100%; height: 100%;"></canvas>
      </div>
    </div>

    <div style="display: flex; justify-content: center; width: 100%;">
      <div class="chart-wrapper" style="background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; height: 380px; width: 100%; max-width: 500px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <canvas id="categoryChart" style="background: transparent; width: 100%; height: 100%;"></canvas>
      </div>
    </div>

    <div id="loanCardContainer" style="display: flex; justify-content: center; width: 100%; margin-top: 20px;"></div>
  `;

  const db = firebase.firestore();
  const userRef = db.collection("users").doc(currentUser.uid);

  db.collection('users').doc(currentUser.uid).get()
    .then(doc => {
      if (doc.exists && doc.data() && doc.data().name) {
        dashboardUserName = String(doc.data().name).trim() || 'ব্যবহারকারী';
      } else if (currentUser && currentUser.displayName) {
        dashboardUserName = currentUser.displayName;
      }
      if (allWalletData.length > 0) {
        rerenderWalletCards();
      }
    })
    .catch(e => console.warn('user name load error:', e));

  loadWalletCards(db, currentUser.uid);

  unsubUserDoc = userRef.onSnapshot(userDoc => {
    if (!isDashboardVisible()) { cleanupDashboard(); return; }
    const userData = userDoc.data() || {};
    const totalTransferredSavings = userData.totalTransferredSavings || 0;

    if (unsubTransactions) { try { unsubTransactions(); } catch (e) {} unsubTransactions = null; }

    unsubTransactions = userRef.collection("transactions").onSnapshot(snapshot => {
      if (!isDashboardVisible()) { cleanupDashboard(); return; }
      let totalIncome = 0;
      let totalExpense = 0;
      let totalSavingsRaw = 0;
      let incomeByCategory = {};
      let expenseByCategory = {};
      let dateWise = {};
      let totalLoanTaken = 0;
      let totalLoanRepaid = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        const amount = parseFloat(data.amount || 0);
        const type = data.type;
        const category = data.category || "অন্যান্য";
        const date = data.date || "অজানা";

        if (!Number.isFinite(amount)) return;
        if (type === "transfer" || category === "ওয়ালেট ট্রান্সফার") return;

        if (category === "লোন গ্রহণ") { totalLoanTaken += amount; }
        if (category === "লোন পরিশোধ") { totalLoanRepaid += amount; }

        if (type === "income") {
          totalIncome += amount;
          incomeByCategory[category] = (incomeByCategory[category] || 0) + amount;
        } else if (type === "expense") {
          totalExpense += amount;
          expenseByCategory[category] = (expenseByCategory[category] || 0) + amount;
        }

        if (category === "সঞ্চয়") totalSavingsRaw += amount;

        if (!dateWise[date]) dateWise[date] = { income: 0, expense: 0 };
        if (type === "income") {
          dateWise[date].income += amount;
        } else if (type === "expense") {
          dateWise[date].expense += amount;
        }
      });

      let currentSavings = totalSavingsRaw - totalTransferredSavings;
      if (currentSavings < 0) currentSavings = 0;
      if (totalSavingsRaw < 0) totalSavingsRaw = 0;

      const balance = Number(totalIncome) - Number(totalExpense);
      const savingRate = totalIncome > 0
        ? Math.max(0, Math.min(100, Math.round((balance / totalIncome) * 100)))
        : 0;

      const elIncome = document.getElementById("totalIncome");
      const elExpense = document.getElementById("totalExpense");
      if (elIncome)  elIncome.textContent  = toBanglaNumber(totalIncome);
      if (elExpense) elExpense.textContent = toBanglaNumber(totalExpense);

      calculateTotalPercentages(totalIncome, totalExpense, balance);

      drawSummaryChart(totalIncome, totalExpense, balance);
      drawCategoryChart(incomeByCategory, expenseByCategory);
      drawLineChart(dateWise);
      renderLoanCard(totalLoanTaken, totalLoanRepaid);

      drawFuelGauge(savingRate);
      drawSavingTrendChart(currentSavings, totalSavingsRaw);

    }, err => console.error("Transactions snapshot error:", err));
  }, err => console.error("User snapshot error:", err));
}

// ============================================
// 🆕 ওয়ালেট স্লাইডার লজিক
// ============================================
let walletSliderState = { currentIndex: 0, totalSlides: 0, autoTimer: null };

function loadWalletCards(db, uid) {
  if (unsubWallets) { try { unsubWallets(); } catch (e) {} unsubWallets = null; }

  unsubWallets = db.collection("users").doc(uid).collection("wallets")
    .onSnapshot(snapshot => {
      if (!isDashboardVisible()) { cleanupDashboard(); return; }
      allWalletData = [];
      snapshot.forEach(doc => {
        allWalletData.push({ id: doc.id, ...doc.data() });
      });

      allWalletData.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'bn-BD'));
      rerenderWalletCards();

    }, err => {
      console.error("Wallet snapshot error:", err);
      const track = document.getElementById("walletSliderTrack");
      if (track) {
        track.innerHTML = `
          <div class="wallet-card wallet-card-empty">
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
              <i class="fas fa-exclamation-triangle" style="font-size:36px;margin-bottom:10px;"></i>
              <p>ওয়ালেট লোডে সমস্যা</p>
            </div>
          </div>`;
      }
    });
}

function updateBalanceCard(total) {
  const el = document.getElementById("balance");
  if (el) el.textContent = toBanglaNumber(total);
}

function rerenderWalletCards() {
  const track = document.getElementById("walletSliderTrack");
  const dotsEl = document.getElementById("walletSliderDots");
  if (!track || !dotsEl) return;

  stopWalletAutoSlide();

  if (allWalletData.length === 0) {
    updateBalanceCard(0);
    track.style.transform = 'translateX(0%)';
    track.innerHTML = `
      <div class="wallet-card wallet-card-empty">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center;">
          <i class="fas fa-wallet" style="font-size:42px;opacity:0.5;margin-bottom:12px;"></i>
          <p style="font-size:16px;font-weight:600;">কোনো ওয়ালেট নেই</p>
          <p style="font-size:13px;opacity:0.8;margin-top:4px;">সেটিংস থেকে যোগ করুন</p>
        </div>
      </div>`;
    dotsEl.innerHTML = '';
    walletSliderState.totalSlides = 0;
    walletSliderState.currentIndex = 0;
    return;
  }

  const totalBalance = allWalletData.reduce((s, w) => s + (Number(w.balance) || 0), 0);
  updateBalanceCard(totalBalance);
  const userName = dashboardUserName || 'ব্যবহারকারী';

  let cardsHtml = '';

  if (allWalletData.length > 1) {
    cardsHtml += buildTotalCardHtml(totalBalance, userName);
  }

  allWalletData.forEach((w, idx) => {
    cardsHtml += buildWalletCardHtml(w, userName, idx);
  });

  track.innerHTML = cardsHtml;

  const totalCards = track.querySelectorAll('.wallet-card').length;
  const keepIndex = Math.min(Math.max(walletSliderState.currentIndex || 0, 0), totalCards - 1);
  walletSliderState.totalSlides = totalCards;
  walletSliderState.currentIndex = keepIndex;

  dotsEl.innerHTML = '';
  for (let i = 0; i < totalCards; i++) {
    const dot = document.createElement('div');
    dot.className = 'wallet-slider-dot' + (i === keepIndex ? ' active' : '');
    dot.dataset.index = i;
    dot.addEventListener('click', () => {
      goToWalletSlide(i);
      restartWalletAutoSlide();
    });
    dotsEl.appendChild(dot);
  }

  track.classList.add('dragging');
  updateWalletSlide(keepIndex);
  void track.offsetWidth;
  track.classList.remove('dragging');

  setupWalletSwipe();
  restartWalletAutoSlide();
}

function detectWalletBrand(name, id, index) {
  const n = String(name || '').toLowerCase();
  const startsWord = (t) => new RegExp('(^|[^a-z0-9])' + t).test(n);
  
  if (n.includes('bkash') || n.includes('বিকাশ')) {
    return { class: 'card-bkash', brand: 'bKash', brandClass: 'bkash-brand', icon: 'fa-mobile-alt' };
  }
  if (n.includes('nagad') || n.includes('nagod') || n.includes('নগদ')) {
    return { class: 'card-nagad', brand: 'Nagad', brandClass: 'nagad-brand', icon: 'fa-mobile-alt' };
  }
  if (n.includes('rocket') || n.includes('roket') || n.includes('রকেট')) {
    return { class: 'card-rocket', brand: 'Rocket', brandClass: 'rocket-brand', icon: 'fa-mobile-alt' };
  }
  if (n.includes('upay') || n.includes('উপায়')) {
    return { class: 'card-upay', brand: 'Upay', brandClass: 'upay-brand', icon: 'fa-mobile-alt' };
  }
  if (startsWord('tap') || n.includes('ট্যাপ')) {
    return { class: 'card-tap', brand: 'Tap', brandClass: 'tap-brand', icon: 'fa-mobile-alt' };
  }
  if (n.includes('mcash') || n.includes('এমক্যাশ')) {
    return { class: 'card-mcash', brand: 'mCash', brandClass: 'default-brand', icon: 'fa-mobile-alt' };
  }
  if (n.includes('cash') || n.includes('ক্যাশ')) {
    return { class: 'card-cash', brand: 'Cash', brandClass: 'cash-brand', icon: 'fa-money-bill-wave' };
  }
  if (startsWord('dbbl') || n.includes('dutch') || n.includes('ডাচ')) {
    return { class: 'card-dbbl', brand: 'DBBL', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('islami') || startsWord('ibbl') || n.includes('ইসলামী')) {
    return { class: 'card-ibbl', brand: 'IBBL', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (startsWord('city') || n.includes('সিটি')) {
    return { class: 'card-city', brand: 'City Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (startsWord('brac') || n.includes('ব্র্যাক')) {
    return { class: 'card-brac', brand: 'BRAC Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (startsWord('sibl') || n.includes('সিবিএল')) {
    return { class: 'card-sibl', brand: 'SIBL', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (startsWord('ucb') || n.includes('ইউসিবি') || n.includes('ইউসিবিএল')) {
    return { class: 'card-ucb', brand: 'UCB', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('agrani') || n.includes('অগ্রণী')) {
    return { class: 'card-agrani', brand: 'Agrani Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('janata') || n.includes('জনতা')) {
    return { class: 'card-janata', brand: 'Janata Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('sonali') || n.includes('সোনালী')) {
    return { class: 'card-sonali', brand: 'Sonali Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('rupali') || n.includes('রূপালী')) {
    return { class: 'card-rupali', brand: 'Rupali Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('pubali') || n.includes('পুবালী')) {
    return { class: 'card-pubali', brand: 'Pubali Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (startsWord('prime') || n.includes('প্রাইম')) {
    return { class: 'card-prime', brand: 'Prime Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  if (n.includes('bank') || n.includes('ব্যাংক')) {
    return { class: 'card-bank', brand: name || 'Bank', brandClass: 'default-brand', icon: 'fa-university' };
  }
  
  const colors = ['card-purple', 'card-pink', 'card-amber', 'card-lime', 'card-teal', 'card-slate', 'card-cyan', 'card-indigo', 'card-rose'];
  return { class: colors[(index || 0) % colors.length], brand: name || 'Wallet', brandClass: 'default-brand', icon: 'fa-wallet' };
}

function buildWalletCardHtml(w, userName, index) {
  const brand = detectWalletBrand(w.name, w.id, index);
  const bal = Number(w.balance) || 0;
  
  const accountNo = (w.accountNo && String(w.accountNo).trim()) ? String(w.accountNo).trim() : '';
  const displayNo = accountNo ? accountNo.replace(/(.{4})/g, '$1 ').trim() : 'অ্যাকাউন্ট নম্বর নেই';

  return `
    <div class="wallet-card ${brand.class}">
      <div class="card-top">
        <div class="chip"></div>
        <div class="brand ${brand.brandClass}">
          <i class="fas ${brand.icon}" style="font-size:20px;margin-right:4px;"></i>
          <span>${escapeHtml(brand.brand)}</span>
        </div>
      </div>

      <div class="balance-section">
        <div class="balance-label">বর্তমান ব্যালেন্স</div>
        <div class="balance-amount">
          <span class="currency">৳</span>
          <span>${toBanglaNumber(bal)}</span>
        </div>
      </div>

      <div class="card-number" style="${accountNo ? '' : 'opacity:0.5;font-size:13px;'}">
        ${escapeHtml(displayNo)}
      </div>

      <div class="card-bottom">
        <div class="card-holder">
          <span class="label">কার্ড হোল্ডার</span>
          <span class="value">${escapeHtml(userName).toUpperCase()}</span>
        </div>
        <div class="expiry">
          <span class="label">ওয়ালেট</span>
          <span class="value">${escapeHtml(w.name || '—')}</span>
        </div>
      </div>
    </div>
  `;
}

function buildTotalCardHtml(total, userName) {
  return `
    <div class="wallet-card card-total">
      <div class="card-top">
        <div class="chip"></div>
        <div class="brand total-brand">
          <i class="fas fa-coins" style="font-size:20px;margin-right:4px;"></i>
          <span>মোট ব্যালেন্স</span>
        </div>
      </div>

      <div class="balance-section">
        <div class="balance-label">সব ওয়ালেটের সমষ্টি</div>
        <div class="balance-amount">
          <span class="currency">৳</span>
          <span>${toBanglaNumber(total)}</span>
        </div>
      </div>

      <div class="card-number" style="opacity:0.9;">
        ${toBanglaNumber(allWalletData.length)} টি ওয়ালেট
      </div>

      <div class="card-bottom">
        <div class="card-holder">
          <span class="label">কার্ড হোল্ডার</span>
          <span class="value">${escapeHtml(userName).toUpperCase()}</span>
        </div>
        <div class="expiry">
          <span class="label">মোট</span>
          <span class="value">${toBanglaNumber(Math.floor(total))} ৳</span>
        </div>
      </div>
    </div>
  `;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function goToWalletSlide(index) {
  const total = walletSliderState.totalSlides;
  if (total <= 0) return;
  if (index < 0) index = 0;
  if (index >= total) index = total - 1;
  walletSliderState.currentIndex = index;
  updateWalletSlide(index);
}

function updateWalletSlide(index) {
  const track = document.getElementById("walletSliderTrack");
  const dots = document.querySelectorAll("#walletSliderDots .wallet-slider-dot");
  if (!track) return;
  const translate = -index * 100;
  track.style.transform = `translateX(${translate}%)`;
  dots.forEach((d, i) => d.classList.toggle('active', i === index));
}

function setupWalletSwipe() {
  const wrapper = document.getElementById("walletSliderWrapper");
  const track = document.getElementById("walletSliderTrack");
  if (!wrapper || !track || wrapper.dataset.swipeReady === "1") return;
  wrapper.dataset.swipeReady = "1";

  let startX = 0, diffX = 0, dragging = false;
  const getX = (e) => e.touches ? e.touches[0].clientX : e.clientX;

  const onStart = (e) => {
    dragging = true;
    startX = getX(e);
    diffX = 0;
    track.classList.add("dragging");
    stopWalletAutoSlide();
  };
  const onMove = (e) => {
    if (!dragging) return;
    diffX = getX(e) - startX;
    const wrapperW = wrapper.offsetWidth || 1;
    const pct = (diffX / wrapperW) * 100;
    track.style.transform = `translateX(${-walletSliderState.currentIndex * 100 + pct}%)`;
  };
  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("dragging");
    if (diffX < -50) goToWalletSlide(walletSliderState.currentIndex + 1);
    else if (diffX > 50) goToWalletSlide(walletSliderState.currentIndex - 1);
    else updateWalletSlide(walletSliderState.currentIndex);
    restartWalletAutoSlide();
  };

  wrapper.addEventListener("mousedown", onStart);
  wrapper.addEventListener("mousemove", onMove);
  wrapper.addEventListener("mouseup", onEnd);
  wrapper.addEventListener("mouseleave", () => { if (dragging) onEnd(); });
  wrapper.addEventListener("touchstart", onStart, { passive: true });
  wrapper.addEventListener("touchmove", onMove, { passive: true });
  wrapper.addEventListener("touchend", onEnd);
  wrapper.addEventListener("touchcancel", onEnd);
}

function stopWalletAutoSlide() {
  if (walletSliderState.autoTimer) {
    clearInterval(walletSliderState.autoTimer);
    walletSliderState.autoTimer = null;
  }
}

function restartWalletAutoSlide() {
  stopWalletAutoSlide();
  if (walletSliderState.totalSlides <= 1) return;
  walletSliderState.autoTimer = setInterval(() => {
    if (!isDashboardVisible()) { stopWalletAutoSlide(); return; }
    const next = (walletSliderState.currentIndex + 1) % walletSliderState.totalSlides;
    goToWalletSlide(next);
  }, 4500);
}

// ============================================
// চার্ট ও অন্যান্য লজিক
// ============================================
function calculateTotalPercentages(totalIncome, totalExpense, balance) {
  let incomePercent = 0, expensePercent = 0, balancePercent = 0;
  if (totalIncome > 0) {
    incomePercent = 100;
    expensePercent = Math.min(Math.round((totalExpense / totalIncome) * 100), 999);
    balancePercent = Math.round((balance / totalIncome) * 100);
  }
  updateTrendUI('trendIncome', incomePercent, 'income');
  updateTrendUI('trendExpense', expensePercent, 'expense');
  updateTrendUI('trendBalance', balancePercent, 'balance');
}

function updateTrendUI(elementId, trendValue, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const parent = el.parentElement;
  const icon = parent.querySelector('i');
  const sign = trendValue > 0 ? '+' : '';
  el.textContent = sign + toBanglaNumber(trendValue) + '%';

  if (type === 'income') {
    parent.className = 'trend up';
    if (icon) icon.className = 'fas fa-caret-up';
  } else if (type === 'expense') {
    parent.className = 'trend down';
    if (icon) icon.className = 'fas fa-caret-up';
  } else {
    if (trendValue > 0) {
      parent.className = 'trend up';
      if (icon) icon.className = 'fas fa-caret-up';
    } else if (trendValue < 0) {
      parent.className = 'trend down';
      if (icon) icon.className = 'fas fa-caret-down';
    } else {
      parent.className = 'trend';
      if (icon) icon.className = 'fas fa-minus';
    }
  }
}

function getColor(rate) {
  rate = Math.max(0, Math.min(100, Number(rate) || 0));
  if (rate <= 5) return "#b71c1c"; else if (rate <= 11) return "#D63029"; else if (rate <= 17) return "#f44336";
  else if (rate <= 23) return "#FA6E1B"; else if (rate <= 30) return "#ff9800"; else if (rate <= 37) return "#E6BA1D";
  else if (rate <= 44) return "#DACB2B"; else if (rate <= 51) return "#cddc39"; else if (rate <= 58) return "#ADD13F";
  else if (rate <= 65) return "#9DCC42"; else if (rate <= 72) return "#8DC645"; else if (rate <= 79) return "#5EA23C";
  else if (rate <= 84) return "#469037"; else if (rate <= 90) return "#3A8735"; else if (rate <= 95) return "#348234";
  else return "#2e7d32";
}

let savingTrendGaugeInstance = null;
function drawSavingTrendChart(currentSavings, totalSavingsRaw) {
  const container = document.querySelector("#savingTrendGauge");
  if (!container || typeof ApexCharts === 'undefined') return;
  if (savingTrendGaugeInstance) { try { savingTrendGaugeInstance.destroy(); } catch (e) {} savingTrendGaugeInstance = null; }
  container.innerHTML = '';
  const maxTarget = 10000;
  const savingPercent = Math.min((currentSavings / maxTarget) * 100, 100);
  const color = getColor(savingPercent);

  const options = {
    chart: { height: 320, type: "radialBar", fontFamily: 'SolaimanLipi, sans-serif', background: 'transparent' },
    series: [savingPercent], labels: ["সেভিংস পুল"], colors: [color],
    plotOptions: { radialBar: { startAngle: -135, endAngle: 135, hollow: { size: "60%" }, track: { background: "rgba(0, 0, 0, 0.1)", startAngle: -135, endAngle: 135 }, dataLabels: { name: { fontSize: "16px", color: "#ffffff", offsetY: 30 }, value: { offsetY: -20, fontSize: "26px", color: "#ffffff", formatter: function () { return toBanglaNumber(currentSavings) + " ৳"; } } } } },
    fill: { type: "solid" }, stroke: { lineCap: "round" }
  };
  savingTrendGaugeInstance = new ApexCharts(container, options);
  savingTrendGaugeInstance.render();
}

let fuelGaugeInstance = null;
function drawFuelGauge(savingRate) {
  const safeRate = Math.max(0, Math.min(100, Number(savingRate) || 0));
  const color = getColor(safeRate);
  const container = document.querySelector("#fuel-gauge");
  if (!container || typeof ApexCharts === 'undefined') return;
  if (fuelGaugeInstance) { try { fuelGaugeInstance.destroy(); } catch (e) {} fuelGaugeInstance = null; }
  container.innerHTML = '';
  const options = {
    chart: { height: 320, type: "radialBar", fontFamily: 'SolaimanLipi, sans-serif', background: 'transparent' },
    series: [safeRate], labels: ["সঞ্চয় হার (%)"], colors: [color],
    plotOptions: { radialBar: { startAngle: -135, endAngle: 135, hollow: { size: "60%" }, track: { background: "rgba(0, 0, 0, 0.1)", startAngle: -135, endAngle: 135 }, dataLabels: { name: { fontSize: "16px", color: "#ffffff", offsetY: 30 }, value: { offsetY: -20, fontSize: "26px", color: "#ffffff", formatter: function (val) { return toBanglaNumber(val) + " %"; } } } } },
    fill: { type: "solid" }, stroke: { lineCap: "round" }
  };
  fuelGaugeInstance = new ApexCharts(container, options);
  fuelGaugeInstance.render();
}

function drawSummaryChart(income, expense, balance) {
  const canvas = document.getElementById('summaryChart');
  if (!canvas) return;
  canvas.removeAttribute('height'); canvas.removeAttribute('width');
  const ctx = canvas.getContext('2d');
  if (window._summaryChartInstance) { try { window._summaryChartInstance.destroy(); } catch (e) {} window._summaryChartInstance = null; }

  window._summaryChartInstance = new Chart(ctx, {
    type: 'bar',
    data: { labels: ['আয়', 'ব্যয়', 'অবশিষ্ট'], datasets: [{ data: [Number(income)||0, Number(expense)||0, Number(balance)||0], backgroundColor: ['#4caf50', '#f44336', '#2196f3'], borderRadius: 6 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, datalabels: { color: 'white', font: { weight: 'bold', size: 16 }, anchor: 'end', align: 'start', formatter: function (value) { return '৳' + toBanglaNumber(value); } } }, scales: { y: { beginAtZero: true, ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.1)' } }, x: { ticks: { color: 'white', font: { size: 14, weight: 'bold' } } } } },
    plugins: [ChartDataLabels]
  });
}

// ============================================
// 🎨 Pie চার্ট — পরিবার-ভিত্তিক ভিন্ন শেড
// ============================================
function drawCategoryChart(incomeData, expenseData) {
  const canvas = document.getElementById('categoryChart');
  if (!canvas) return;
  canvas.removeAttribute('height'); canvas.removeAttribute('width');
  const ctx = canvas.getContext('2d');

  const incomeCategories = Object.keys(incomeData || {});
  const expenseCategories = Object.keys(expenseData || {});
  const labels = [...incomeCategories.map(c => `আয় - ${c}`), ...expenseCategories.map(c => `ব্যয় - ${c}`)];
  const values = [...incomeCategories.map(c => Number(incomeData[c]) || 0), ...expenseCategories.map(c => Number(expenseData[c]) || 0)];

  // 🎨 পরিবার-ভিত্তিক ভিন্ন শেড
  const incomeColorMap  = buildCategoryColorMap(incomeCategories, INCOME_SHADES);
  const expenseColorMap = buildCategoryColorMap(expenseCategories, EXPENSE_SHADES);

  const colors = [
    ...incomeCategories.map(c => incomeColorMap[c]),
    ...expenseCategories.map(c => expenseColorMap[c])
  ];

  const incomeTotal = values.slice(0, incomeCategories.length).reduce((a, b) => a + b, 0);
  const expenseTotal = values.slice(incomeCategories.length).reduce((a, b) => a + b, 0);
  const netBalance = incomeTotal - expenseTotal;
  const total = incomeTotal + expenseTotal;

  if (window._categoryChartInstance) { try { window._categoryChartInstance.destroy(); } catch (e) {} window._categoryChartInstance = null; }
  const hasData = values.length > 0 && total > 0;

  window._categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: hasData ? labels : ['কোনো ডাটা নেই'],
      datasets: [{
        data: hasData ? values : [1],
        backgroundColor: hasData ? colors : ['#555'],
        borderWidth: 2,
        hoverOffset: hasData ? 15 : 0,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '40%',
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: hasData,
          callbacks: {
            label: (context) => {
              const value = context.parsed;
              const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
              return `${context.label}: ৳${toBanglaNumber(value)} (${toBanglaNumber(percentage)}%)`;
            }
          }
        },
        datalabels: {
          color: '#fff',
          font: { weight: 'bold', size: 13 },
          formatter: (value, ctx2) => {
            if (!hasData || total === 0) return '';
            const percentage = (value / total) * 100;
            if (percentage < 4) return '';
            const label = ctx2.chart.data.labels[ctx2.dataIndex] || '';
            return `${label}\n${toBanglaNumber(percentage.toFixed(1))}%`;
          }
        }
      }
    },
    plugins: [ChartDataLabels, {
      id: 'centerText',
      afterDraw(chart) {
        if (!hasData) return;
        const meta = chart.getDatasetMeta ? chart.getDatasetMeta(0) : (chart._metasets && chart._metasets[0]);
        const firstArc = meta && meta.data && meta.data[0];
        const outerRadius = firstArc && firstArc.outerRadius;
        if (!outerRadius || outerRadius <= 0) return;
        const { width, height, ctx } = chart;
        const centerX = width / 2; const centerY = height / 2;
        ctx.save(); ctx.beginPath(); ctx.arc(centerX, centerY, outerRadius * 0.4, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(0, 0, 255, 0.1)'; ctx.fill(); ctx.closePath(); ctx.restore();
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px SolaimanLipi, sans-serif'; ctx.fillText('মোট টাকা', centerX, centerY - 10); ctx.font = 'bold 18px SolaimanLipi, sans-serif'; ctx.fillText(`৳${toBanglaNumber(netBalance)}`, centerX, centerY + 15); ctx.restore();
      }
    }]
  });
}

function renderLoanCard(totalTaken, totalRepaid) {
  const container = document.getElementById('loanCardContainer');
  if (!container) return;

  const taken = Number(totalTaken) || 0;
  const repaid = Number(totalRepaid) || 0;
  const remaining = Math.max(taken - repaid, 0);
  const percent = taken > 0 ? Math.min(Math.round((repaid / taken) * 100), 100) : 0;

  const color = taken > 0 ? getColor(percent) : 'rgba(255,255,255,0.6)';

  let headline, subline;
  if (taken === 0 && repaid === 0) {
    headline = 'কোনো লোন নেই';
    subline = 'লোন ফর্ম থেকে এন্ট্রি দিলে এখানে দেখাবে';
  } else if (remaining === 0) {
    headline = '✅ সব লোন পরিশোধ';
    subline = 'কোনো বাকি নেই';
  } else {
    headline = '৳ ' + toBanglaNumber(remaining);
    subline = 'বাকি আছে';
  }

  container.innerHTML = `
    <div class="loan-dash-card">
      <div class="loan-dash-head">
        <i class="fas fa-hand-holding-usd"></i>
        <span>লোন সারসংক্ষেপ</span>
      </div>

      <div class="loan-dash-main">
        <div class="loan-dash-amount">${headline}</div>
        <div class="loan-dash-sub">${subline}</div>
      </div>

      <div class="loan-dash-progress">
        <div class="loan-dash-bar"><div class="loan-dash-fill" style="width:${percent}%; background:${color}; box-shadow:0 0 10px ${color};"></div></div>
        <div class="loan-dash-percent" style="color:${color};">পরিশোধ হয়েছে ${toBanglaNumber(percent)}%</div>
      </div>

      <div class="loan-dash-stats">
        <div class="loan-dash-stat">
          <span class="loan-dash-stat-label"><i class="fas fa-arrow-down"></i> লোন গ্রহণ</span>
          <span class="loan-dash-stat-value">৳ ${toBanglaNumber(taken)}</span>
        </div>
        <div class="loan-dash-stat">
          <span class="loan-dash-stat-label"><i class="fas fa-arrow-up"></i> পরিশোধ</span>
          <span class="loan-dash-stat-value">৳ ${toBanglaNumber(repaid)}</span>
        </div>
      </div>
    </div>
  `;
}

const infoBoxPlugin = {
  id: 'infoBox',
  afterDatasetsDraw(chart) {
    const info = chart.$info; if (!info) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales || !scales.x) return;
    ctx.save();
    try {
      const x = scales.x.getPixelForValue(info.index);
      if (typeof x === 'number' && !isNaN(x)) { ctx.setLineDash([2, 3]); ctx.strokeStyle = 'yellow'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, chartArea.top); ctx.lineTo(x, chartArea.bottom); ctx.stroke(); ctx.setLineDash([]); }
      ctx.font = 'bold 13px SolaimanLipi, Arial, sans-serif';
      const lineH = 20, padX = 12, padY = 8;
      const w = Math.max(...info.lines.map(l => ctx.measureText(l.text).width)) + padX * 2;
      const h = info.lines.length * lineH + padY * 2 - 4;
      const bx = chartArea.left + 8; const by = chartArea.top + 8;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, h, 12); else ctx.rect(bx, by, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)'; ctx.fill(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      info.lines.forEach((l, i) => { ctx.fillStyle = l.color; ctx.fillText(l.text, bx + padX, by + padY + lineH * i + lineH / 2 - 2); });
    } catch (e) { console.error('infoBoxPlugin error:', e); } finally { ctx.restore(); }
  }
};

let lineChartInstance = null;
function drawLineChart(dateData) {
  const canvas = document.getElementById('lineChart');
  if (!canvas) return;
  canvas.removeAttribute('height'); canvas.removeAttribute('width');
  const ctx = canvas.getContext('2d');
  const sortedDates = Object.keys(dateData || {}).sort((a, b) => parseDateSafe(a) - parseDateSafe(b));
  const incomeData = sortedDates.map(date => (dateData[date] && dateData[date].income) || 0);
  const expenseData = sortedDates.map(date => (dateData[date] && dateData[date].expense) || 0);

  if (lineChartInstance) { try { lineChartInstance.destroy(); } catch (e) {} lineChartInstance = null; }

  lineChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels: sortedDates, datasets: [ { label: 'আয়', data: incomeData, borderColor: '#4caf50', backgroundColor: 'rgba(76, 175, 80, 0.5)', pointBackgroundColor: '#4caf50', pointRadius: 4, tension: 0.5, fill: true }, { label: 'ব্যয়', data: expenseData, borderColor: '#f44336', backgroundColor: 'rgba(244, 67, 54, 0.5)', pointBackgroundColor: '#f44336', pointRadius: 4, tension: 0.5, fill: true } ] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { tooltip: { mode: 'index', intersect: false, bodyFont: { size: 16 }, titleFont: { size: 18 } }, legend: { labels: { font: { family: 'Arial', size: 16 }, color: '#ffffff' } } }, interaction: { mode: 'nearest', axis: 'x', intersect: false }, scales: { x: { grid: { display: false }, ticks: { color: '#ffffff', font: { size: 14 } } }, y: { beginAtZero: true, min: 0, ticks: { maxTicksLimit: 6, color: '#ffffff', font: { size: 14 }, callback: function (value) { return value + ' টাকা'; } }, grid: { color: 'rgba(255, 255, 255, 0.2)' } } } },
    plugins: [infoBoxPlugin]
  });
  setupSlider(dateData, sortedDates);
}

function parseDateSafe(dateStr) {
  if (!dateStr) return new Date(0);
  const s = String(dateStr).trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) { const d = new Date(s); if (!isNaN(d.getTime())) return d; }
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    let day = parseInt(m[1], 10); let month = parseInt(m[2], 10); let year = parseInt(m[3], 10);
    if (year < 100) year += 2000; const d = new Date(year, month - 1, day);
    if (!isNaN(d.getTime())) return d;
  }
  const d = new Date(s); return isNaN(d.getTime()) ? new Date(0) : d;
}

function setupSlider(dateData, sortedDates) {
  const slider = document.getElementById('dateSlider');
  if (!slider) return;
  if (!sortedDates || sortedDates.length === 0) { slider.max = 0; slider.value = 0; if (lineChartInstance) { lineChartInstance.$info = null; lineChartInstance.update('none'); } return; }

  const newSlider = slider.cloneNode(true);
  newSlider.max = sortedDates.length - 1; newSlider.value = 0;
  slider.parentNode.replaceChild(newSlider, slider);

  newSlider.addEventListener('input', function () {
    if (!lineChartInstance) return;
    const index = parseInt(this.value, 10) || 0;
    const date = sortedDates[index]; if (!date) return;
    const income = (dateData[date] && dateData[date].income) || 0;
    const expense = (dateData[date] && dateData[date].expense) || 0;
    lineChartInstance.$info = {
      index, lines: [ { text: `তারিখ: ${convertToBanglaNumber(date)}`, color: '#ffffff' }, { text: `আয়: ৳${convertToBanglaNumber(income)}`, color: '#22c55e' }, { text: `ব্যয়: ৳${convertToBanglaNumber(expense)}`, color: '#ef4444' }, { text: `অবশিষ্ট: ৳${convertToBanglaNumber(income - expense)}`, color: '#3b82f6' } ]
    };
    lineChartInstance.update('none');
  });
  newSlider.dispatchEvent(new Event('input'));
}

function toBanglaNumber(number) {
  if (typeof number !== "number") number = parseFloat(number);
  if (!Number.isFinite(number)) number = 0;
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const isNegative = number < 0;
  const rounded = Math.round(Math.abs(number) * 100) / 100;
  const [intPart, decPart] = String(rounded).split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  let result = formattedInt.replace(/\d/g, d => banglaDigits[d]);
  if (decPart) result += '.' + decPart.replace(/\d/g, d => banglaDigits[d]);
  return (isNegative ? '-' : '') + result;
}

function convertToBanglaNumber(input) {
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  if (input === null || input === undefined) return '';
  return String(input).replace(/\d/g, d => banglaDigits[d]);
}