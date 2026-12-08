// ============================================
// transactionfrom.js — সম্পূর্ণ (Wallet Overview Flat Brand Colors)
// ============================================

let unsubscribeTransaction = null;
let allTransactions = [];
let currentFilter = "all";

let allWallets = [];
let unsubscribeWallets = null;
let walletChartInstance = null;
let incomeExpenseChart = null;

// ফাইল-লোকাল বাংলা নাম্বার helper
function toBanglaNumberLocal(number) {
  if (typeof number !== "number") number = parseFloat(number);
  if (!Number.isFinite(number)) number = 0;
  return number.toLocaleString('bn-BD', { maximumFractionDigits: 2 });
}

// ============================================
// 🎨 ওয়ালেট ব্র্যান্ড স্টাইল — Dashboard card-এর সাথে হুবহু মিল
// ============================================
function getWalletBrandStyle(wallet, fallbackIndex) {
  const name = String(wallet.name || '').toLowerCase();
  const startsWord = (t) => new RegExp('(^|[^a-z0-9])' + t).test(name);

  const style = (c1, c2) => ({
    color: c1,
    color2: c2,
    gradient: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`
  });

  // === মোবাইল ব্যাংকিং (MFS) ===
  if (name.includes('bkash') || name.includes('বিকাশ')) return style('#e2136e', '#b00b57');
  if (name.includes('nagad') || name.includes('nagod') || name.includes('নগদ')) return style('#f7941d', '#d97800');
  if (name.includes('rocket') || name.includes('roket') || name.includes('রকেট')) return style('#8b2d8b', '#5c1d5c');
  if (name.includes('upay') || name.includes('উপায়')) return style('#ff6b00', '#cc5500');
  if (startsWord('tap') || name.includes('ট্যাপ')) return style('#004c97', '#002f5e');
  if (name.includes('mcash') || name.includes('এমক্যাশ')) return style('#008080', '#005959');

  // === ক্যাশ ===
  if (name.includes('cash') || name.includes('ক্যাশ')) return style('#16a34a', '#15803d');

  // === ব্যাংক সমূহ ===
  if (startsWord('dbbl') || name.includes('dutch') || name.includes('ডাচ')) return style('#2563eb', '#1e40af');
  if (name.includes('islami') || startsWord('ibbl') || name.includes('ইসলামী')) return style('#047857', '#064e3b');
  if (startsWord('city') || name.includes('সিটি')) return style('#dc2626', '#991b1b');
  if (startsWord('brac') || name.includes('ব্র্যাক')) return style('#004a99', '#003366');
  if (startsWord('sibl') || name.includes('সিবিএল')) return style('#007b3e', '#004d26');
  if (startsWord('ucb') || name.includes('ইউসিবি') || name.includes('ইউসিবিএল')) return style('#e31837', '#a61227');
  if (name.includes('agrani') || name.includes('অগ্রণী')) return style('#00509e', '#003366');
  if (name.includes('janata') || name.includes('জনতা')) return style('#c8102e', '#8c0b20');
  if (name.includes('sonali') || name.includes('সোনালী')) return style('#0033cc', '#001a66');
  if (name.includes('rupali') || name.includes('রূপালী')) return style('#00a651', '#007336');
  if (name.includes('pubali') || name.includes('পুবালী')) return style('#f7941d', '#b86b0b');
  if (startsWord('prime') || name.includes('প্রাইম')) return style('#e31e24', '#a61419');
  if (name.includes('bank') || name.includes('ব্যাংক')) return style('#0f766e', '#115e59');

  // === Fallback ===
  const fallbacks = [
    style('#a855f7', '#7e22ce'),
    style('#ec4899', '#be185d'),
    style('#f59e0b', '#b45309'),
    style('#84cc16', '#4d7c0f'),
    style('#14b8a6', '#0f766e'),
    style('#64748b', '#334155'),
    style('#06b6d4', '#0e7490'),
    style('#6366f1', '#4338ca'),
    style('#f43f5e', '#be123c')
  ];
  return fallbacks[(fallbackIndex || 0) % fallbacks.length];
}

// 🔧 hex → rgba
function hexToRgba(hex, alpha) {
  hex = String(hex || '').replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  if (hex.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// 🔧 নিজস্ব confirm/alert ডায়ালগ
function showDialog({ message, confirmText = "ঠিক আছে", cancelText = null, danger = false }) {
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

    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:10px;justify-content:center;";

    const close = (value) => { backdrop.remove(); resolve(value); };
    const makeBtn = (text, bg, value) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.style.cssText =
        "flex:1;padding:10px 14px;border:none;border-radius:10px;color:#fff;font-weight:600;" +
        "cursor:pointer;background:" + bg + ";";
      b.addEventListener("click", () => close(value));
      return b;
    };

    if (cancelText) btnRow.appendChild(makeBtn(cancelText, "#4b5563", false));
    btnRow.appendChild(makeBtn(confirmText, danger ? "#dc2626" : "#2563eb", true));

    box.appendChild(msg);
    box.appendChild(btnRow);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
  });
}

function customAlert(message) {
  return showDialog({ message });
}

function customConfirm(message, confirmText = "নিশ্চিত করুন") {
  return showDialog({ message, confirmText, cancelText: "বাতিল", danger: true });
}

// তৈরির সময় helper
function createdMillis(t) {
  if (t.timestamp && typeof t.timestamp.toMillis === "function") return t.timestamp.toMillis();
  const parsed = Date.parse(t.createdAt || "");
  return isNaN(parsed) ? 0 : parsed;
}

// XSS escape
function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function userCol(name) {
  return firebase.firestore().collection("users").doc(currentUser.uid).collection(name);
}

// 🔧 ডিলিট
async function deleteTransactionById(docId) {
  const db = firebase.firestore();
  const walletsCol = userCol("wallets");
  const txRef = userCol("transactions").doc(docId);

  await db.runTransaction(async (tx) => {
    const txSnap = await tx.get(txRef);
    if (!txSnap.exists) throw new Error("ট্রানজেকশনটি আগেই মুছে ফেলা হয়েছে");

    const t = txSnap.data();
    const amount = Number(t.amount) || 0;

    const deltas = {};
    const add = (id, d) => { if (id) deltas[id] = (deltas[id] || 0) + d; };

    if (t.category === "ওয়ালেট ট্রান্সফার") {
      add(t.fromWalletId, amount);
      add(t.toWalletId, -amount);
    } else if (t.walletId) {
      add(t.walletId, t.type === "income" ? -amount : amount);
    }

    const ids = Object.keys(deltas);
    const snaps = await Promise.all(ids.map(id => tx.get(walletsCol.doc(id))));

    snaps.forEach((snap, i) => {
      if (!snap.exists) return;
      const delta = deltas[ids[i]];
      const newBal = (Number(snap.data().balance) || 0) + delta;
      if (delta < 0 && newBal < 0) {
        throw new Error(`"${snap.data().name}" ওয়ালেটের ব্যালেন্স ঋণাত্মক (${newBal} ৳) হয়ে যাবে, তাই ডিলিট করা যাচ্ছে না`);
      }
    });

    snaps.forEach((snap, i) => {
      if (!snap.exists) return;
      tx.update(snap.ref, { balance: firebase.firestore.FieldValue.increment(deltas[ids[i]]) });
    });
    tx.delete(txRef);
  });
}

// ------------------ ট্রানজেকশন লোড ------------------
function loadTransactions() {
  const content = document.getElementById("content");
  if (!content) return;

  content.innerHTML = `
    <h2 class="titel">ট্রানজেকশন</h2>

    <div id="walletSummary"></div>

    <div class="Filter-tabel">
      <div id="filterButtons">
        <button data-filter="all" class="filterBtn active">সব</button>
        <button data-filter="income" class="filterBtn">শুধু আয়</button>
        <button data-filter="expense" class="filterBtn">শুধু ব্যয়</button>
      </div>

      <div id="summary"></div>

      <table id="transactionTable">
        <thead>
          <tr>
            <th>তারিখ</th>
            <th>টাইপ</th>
            <th>ক্যাটেগরি</th>
            <th>ওয়ালেট</th>
            <th>টাকা</th>
            <th>অ্যাকশন</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>

    <div class="chart-container" style="max-width: 450px; height: 350px; margin: 20px auto; background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px;">
      <canvas id="incomeExpenseChart"></canvas>
    </div>
  `;

  document.querySelectorAll("#filterButtons .filterBtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#filterButtons .filterBtn").forEach((b) =>
        b.classList.remove("active")
      );
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTransactionTable();
      renderSummary(allTransactions);
      renderIncomeExpenseCategoryChart(allTransactions, currentFilter);
    });
  });

  const tbody = document.querySelector("#transactionTable tbody");
  if (tbody) {
    tbody.addEventListener("click", async (e) => {
      if (e.target.classList.contains("edit_Btn")) {
        showFixedOverlay(e.target.dataset.id);
      }

      if (e.target.classList.contains("delete_Btn")) {
        const btn = e.target;
        if (btn.disabled) return;
        let ok;
        try {
          ok = await customConfirm("আপনি কি সত্যিই ডিলিট করতে চান?", "মুছে ফেলুন");
        } catch (dialogErr) {
          console.error("ডায়ালগ দেখাতে সমস্যা:", dialogErr);
          ok = window.confirm("আপনি কি সত্যিই ডিলিট করতে চান?");
        }
        if (!ok) return;

        btn.disabled = true;
        try {
          await deleteTransactionById(btn.dataset.id);
        } catch (err) {
          customAlert("ডিলিটে সমস্যা: " + err.message);
          btn.disabled = false;
        }
      }
    });
  }

  loadWalletsForTransactions();
  fetchTransactionsRealtime();
}

function loadWalletsForTransactions() {
  if (!currentUser) return;
  if (unsubscribeWallets) unsubscribeWallets();

  const db = firebase.firestore();
  unsubscribeWallets = db
    .collection("users")
    .doc(currentUser.uid)
    .collection("wallets")
    .onSnapshot(snapshot => {
      allWallets = [];
      snapshot.forEach(doc => {
        allWallets.push({ id: doc.id, ...doc.data() });
      });

      renderWalletSummary();

      if (document.querySelector("#transactionTable tbody")) {
        renderTransactionTable();
      }
    }, err => console.error("ওয়ালেট লোডে সমস্যা:", err));
}

// ============================================
// 🎨 ওয়ালেট সারাংশ — Flat brand color pie + Gradient legend
// ============================================
function renderWalletSummary() {
  const div = document.getElementById('walletSummary');
  if (!div) return;

  if (allWallets.length === 0) {
    div.innerHTML = `
      <p style="text-align:center; padding:14px; background:rgba(255,255,255,0.05); border-radius:12px; color:#fff; border:1px solid rgba(255,255,255,0.1);">
        💼 এখনো কোনো ওয়ালেট নেই। সেটিংস → ওয়ালেট ম্যানেজ থেকে যোগ করুন।
      </p>`;
    return;
  }

  const sorted = [...allWallets].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));

  let total = 0;
  const activeWallets = [];
  const zeroWallets = [];

  sorted.forEach(w => {
    const bal = Number(w.balance) || 0;
    total += bal;
    if (bal > 0) activeWallets.push(w);
    else zeroWallets.push(w);
  });

  const chartLabels = [];
  const chartData = [];
  const chartBgColors = [];
  let legendHtml = '';

  // 🎨 Active wallets
  activeWallets.forEach((w, index) => {
    const bal = Number(w.balance) || 0;
    const percent = total > 0 ? ((bal / total) * 100).toFixed(0) : 0;
    const style = getWalletBrandStyle(w, index);

    chartLabels.push(w.name);
    chartData.push(bal);
    chartBgColors.push(style.color);  // flat brand color for pie slice

    legendHtml += `
      <div class="wallet-legend-item" style="
        background: ${style.gradient};
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 10px;
        box-shadow: 0 8px 20px -4px ${hexToRgba(style.color, 0.5)},
                    0 4px 8px -2px rgba(0, 0, 0, 0.3);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        color: white;
        position: relative;
        overflow: hidden;
      ">
        <div style="
          position:absolute; top:-50%; left:-20%;
          width:150%; height:150%;
          background: radial-gradient(circle, rgba(255,255,255,0.25) 0%, transparent 70%);
          transform: rotate(25deg);
          pointer-events: none;
        "></div>

        <div class="legend-left" style="
          display:flex; align-items:center; gap:10px;
          min-width:0; position:relative; z-index:1;
        ">
          <span class="legend-dot" style="
            background: #ffffff;
            box-shadow: 0 0 10px rgba(255,255,255,0.9), 0 0 3px #fff;
            width:11px; height:11px; border-radius:50%; flex-shrink:0;
          "></span>
          <span class="legend-name" style="
            color:#fff; font-weight:700; font-size:14px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
            white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
          ">${escapeHtml(w.name || '—')}</span>
        </div>

        <div class="legend-right" style="
          display:flex; align-items:center; gap:12px;
          flex-shrink:0; position:relative; z-index:1;
        ">
          <span class="legend-percent" style="
            color:#fff; font-weight:700; font-size:13px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
            background: rgba(255,255,255,0.22);
            padding: 2px 8px; border-radius: 8px;
          ">${toBanglaNumberLocal(percent)}%</span>
          <span class="legend-amount" style="
            color:#fff; font-weight:800; font-size:14px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
          ">৳ ${toBanglaNumberLocal(bal)}</span>
        </div>
      </div>
    `;
  });

  // 💧 Zero wallets — faded
  zeroWallets.forEach((w, i) => {
    const realBal = Number(w.balance) || 0;
    const style = getWalletBrandStyle(w, i);
    legendHtml += `
      <div class="wallet-legend-item" style="
        background: ${style.gradient};
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 10px;
        box-shadow: 0 4px 12px -4px ${hexToRgba(style.color, 0.3)};
        opacity: 0.55;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        color: white;
        position: relative;
        overflow: hidden;
      ">
        <div style="
          position:absolute; top:-50%; left:-20%;
          width:150%; height:150%;
          background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
          transform: rotate(25deg);
          pointer-events: none;
        "></div>

        <div class="legend-left" style="
          display:flex; align-items:center; gap:10px;
          min-width:0; position:relative; z-index:1;
        ">
          <span class="legend-dot" style="
            background: #ffffff;
            width:11px; height:11px; border-radius:50%; flex-shrink:0;
          "></span>
          <span class="legend-name" style="
            color:#fff; font-weight:700; font-size:14px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
            white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
          ">${escapeHtml(w.name || '—')}</span>
        </div>

        <div class="legend-right" style="
          display:flex; align-items:center; gap:12px;
          flex-shrink:0; position:relative; z-index:1;
        ">
          <span class="legend-percent" style="
            color:#fff; font-weight:700; font-size:13px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
            background: rgba(255,255,255,0.22);
            padding: 2px 8px; border-radius: 8px;
          ">০%</span>
          <span class="legend-amount" style="
            color:#fff; font-weight:800; font-size:14px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.35);
          ">৳ ${toBanglaNumberLocal(realBal)}</span>
        </div>
      </div>
    `;
  });

  div.innerHTML = `
    <div class="wallet-overview-card" style="
      background: var(--glass-bg);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid var(--glass-border);
      border-radius: 14px;
      padding: 15px;
    ">
      <div class="wallet-header" style="
        display:flex; align-items:center; gap:10px;
        margin-bottom:15px; color:#fff; font-weight:700; font-size:16px;
      ">
        <i class="fas fa-chart-pie"></i> Wallet Overview
      </div>

      <div class="wallet-content">
        <div class="wallet-chart-container" style="position:relative; max-width:260px; height:260px; margin:0 auto;">
          <canvas id="walletDoughnutChart"></canvas>
          <div class="chart-center-text" style="
            position:absolute; top:50%; left:50%;
            transform:translate(-50%,-50%);
            text-align:center; color:#fff; pointer-events:none;
          ">
            <h2 style="margin:0; font-size:20px; font-weight:800; text-shadow: 0 2px 6px rgba(0,0,0,0.4);">৳ ${toBanglaNumberLocal(total)}</h2>
            <p style="margin:4px 0 0; font-size:12px; opacity:0.8;">Total Balance</p>
          </div>
        </div>

        <div class="wallet-legend-container" style="margin-top:16px;">
          ${legendHtml}
        </div>
      </div>
    </div>
  `;

  // 🍩 Doughnut chart — FLAT brand colors (এটা সব version-এ কাজ করে)
  const canvas = document.getElementById('walletDoughnutChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (walletChartInstance) {
    try { walletChartInstance.destroy(); } catch (e) {}
    walletChartInstance = null;
  }

  const hasData = chartData.length > 0;
  const safeLabels = hasData ? chartLabels : ['কোনো ব্যালেন্স নেই'];
  const safeData = hasData ? chartData : [1];
  const safeColors = hasData ? chartBgColors : ['#374151'];

  walletChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: safeLabels,
      datasets: [{
        data: safeData,
        backgroundColor: safeColors,  // ✅ FLAT array — guaranteed to work
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.35)',
        hoverOffset: hasData ? 8 : 0,
        hoverBorderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '72%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }
      }
    }
  });
}

// চার্ট (আয় ও ব্যয়)
function renderIncomeExpenseCategoryChart(transactions, filter) {
  const canvas = document.getElementById("incomeExpenseChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (incomeExpenseChart) {
    try { incomeExpenseChart.destroy(); } catch (e) {}
    incomeExpenseChart = null;
  }

  const categoryTotals = {};
  (transactions || []).forEach((t) => {
    if (t.type === "transfer") return;

    const cat = t.category || "অন্যান্য";
    const type = t.type || "expense";
    const amount = Number(t.amount) || 0;

    if (type !== "income" && type !== "expense") return;
    if (!categoryTotals[cat]) categoryTotals[cat] = { income: 0, expense: 0 };
    categoryTotals[cat][type] += amount;
  });

  let labels = [];
  let data = [];
  let colors = [];

  const greenColors = ["rgba(0, 128, 0, 0.85)", "rgba(34, 139, 34, 0.85)", "rgba(50, 205, 50, 0.85)", "rgba(0, 100, 0, 0.85)", "rgba(144, 238, 144, 0.85)"];
  const redColors = ["rgba(255, 0, 0, 0.85)", "rgba(220, 20, 60, 0.85)", "rgba(178, 34, 34, 0.85)", "rgba(139, 0, 0, 0.85)", "rgba(255, 99, 71, 0.85)"];

  if (filter === "income") {
    labels = Object.keys(categoryTotals).filter(c => categoryTotals[c].income > 0);
    data = labels.map(cat => categoryTotals[cat].income);
    colors = labels.map((_, i) => greenColors[i % greenColors.length]);
  } else if (filter === "expense") {
    labels = Object.keys(categoryTotals).filter(c => categoryTotals[c].expense > 0);
    data = labels.map(cat => categoryTotals[cat].expense);
    colors = labels.map((_, i) => redColors[i % redColors.length]);
  } else {
    Object.keys(categoryTotals).forEach((cat, i) => {
      if (categoryTotals[cat].income > 0) {
        labels.push(cat + " (আয়)");
        data.push(categoryTotals[cat].income);
        colors.push(greenColors[i % greenColors.length]);
      }
      if (categoryTotals[cat].expense > 0) {
        labels.push(cat + " (ব্যয়)");
        data.push(categoryTotals[cat].expense);
        colors.push(redColors[i % redColors.length]);
      }
    });
  }

  const totalSum = data.reduce((a, b) => a + b, 0);
  const hasData = data.length > 0 && totalSum > 0;

  function formatBanglaPercent(value) {
    const banglaDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    const num = Number(value);
    if (!Number.isFinite(num)) return '০%';
    let str = num.toFixed(1) + '%';
    return str.replace(/\d/g, d => banglaDigits[d]);
  }

  const safeLabels = hasData ? labels : ['কোনো ডাটা নেই'];
  const safeData = hasData ? data : [1];
  const safeColors = hasData ? colors : ['rgba(156, 163, 175, 0.85)'];

  incomeExpenseChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: safeLabels,
      datasets: [{
        data: safeData,
        backgroundColor: safeColors,
        borderWidth: 2,
        borderColor: 'rgba(0, 0, 0, 0.7)'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      plugins: {
        legend: {
          display: hasData,
          position: window.innerWidth < 480 ? "bottom" : "right",
          labels: {
            color: '#ffffff',
            font: { size: 13, weight: 'bold' },
            padding: 12,
            boxWidth: 14
          }
        },
        tooltip: {
          enabled: hasData,
          callbacks: {
            label: function (context) {
              const label = context.label || '';
              const value = Number(context.parsed) || 0;
              const percentage = totalSum === 0 ? 0 : ((value / totalSum) * 100).toFixed(1);
              return `${label}: ${toBanglaNumberLocal(value)} ৳ (${formatBanglaPercent(percentage)})`;
            }
          }
        },
        datalabels: {
          color: '#fff',
          textStrokeColor: 'rgba(0, 0, 0, 0.8)',
          textStrokeWidth: 2,
          font: { weight: 'bold', size: 12 },
          formatter: (value, ctx) => {
            if (totalSum === 0) return '';
            const percentage = (value / totalSum) * 100;
            if (percentage < 5) return formatBanglaPercent(percentage);
            const label = ctx.chart.data.labels[ctx.dataIndex];
            return `${label}\n${formatBanglaPercent(percentage)}`;
          },
          anchor: 'center',
          align: 'center',
          display: (ctx) => {
            const value = ctx.dataset.data[ctx.dataIndex];
            const percentage = (value / totalSum) * 100;
            return percentage > 5;
          }
        }
      }
    },
    plugins: [ChartDataLabels]
  });
}

// ডেটা ফেচ
function fetchTransactionsRealtime() {
  if (!currentUser) return;
  if (unsubscribeTransaction) unsubscribeTransaction();

  allTransactions = [];

  const db = firebase.firestore();
  unsubscribeTransaction = db
    .collection("users")
    .doc(currentUser.uid)
    .collection("transactions")
    .onSnapshot((snapshot) => {
      allTransactions = [];
      snapshot.forEach((doc) => {
        allTransactions.push({ id: doc.id, ...doc.data() });
      });

      allTransactions.sort((a, b) => {
        const d = String(b.date || "").localeCompare(String(a.date || ""));
        if (d !== 0) return d;
        return createdMillis(b) - createdMillis(a);
      });

      renderTransactionTable();
      renderSummary(allTransactions);
      renderIncomeExpenseCategoryChart(allTransactions, currentFilter);
    }, err => console.error("Transactions realtime error:", err));
}

function renderTransactionTable() {
  const tbody = document.querySelector("#transactionTable tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const filtered = allTransactions.filter(
    t => (currentFilter === "all" || (t.type || "") === currentFilter)
  );

  filtered.forEach((t) => {
    const type = t.type || "";
    const row = document.createElement("tr");

    if (type === "transfer") {
      row.style.background = "rgba(59, 130, 246, 0.15)";
      row.style.borderLeft = "4px solid #3b82f6";
    } else {
      row.className = type === "income" ? "income-row" : "expense-row";
    }

    if (t.category === "লোন গ্রহণ") row.classList.add("loan-taken");
    else if (t.category === "লোন পরিশোধ") row.classList.add("loan-repaid");

    let walletName = '—';
    let displayCategory = t.category || "";
    const isTransfer = t.category === "ওয়ালেট ট্রান্সফার";

    if (isTransfer) {
      // colspan
    } else if (t.walletId) {
      const w = allWallets.find(x => x.id === t.walletId);
      if (w) walletName = w.name || '—';
    }

    let typeLabel = "";
    if (type === "income") typeLabel = "আয়";
    else if (type === "expense") typeLabel = "ব্যয়";
    else if (type === "transfer") typeLabel = "ট্রান্সফার";

    row.innerHTML = `
      <td>${escapeHtml(t.date || "")}</td>
      <td style="white-space:nowrap; min-width:80px;">${typeLabel}</td>
      ${isTransfer
        ? `<td colspan="2" style="text-align:center;">
             <div>ট্রান্সফার ওয়ালেট</div>
             <div style="margin-top:4px; font-weight:600;">${escapeHtml(t.fromWalletName || '—')} ➡️ ${escapeHtml(t.toWalletName || '—')}</div>
           </td>`
        : `<td>${escapeHtml(displayCategory)}</td>
           <td>${escapeHtml(walletName)}</td>`}
      <td style="font-weight:bold; color:${type === 'income' ? '#059669' : (type === 'transfer' ? '#3b82f6' : '#dc2626')}">
        ${toBanglaNumberLocal(Number(t.amount) || 0)}
      </td>
      <td>
        <button class="edit_Btn" data-id="${escapeHtml(t.id)}">পরিবর্তন</button>
        <button class="delete_Btn" data-id="${escapeHtml(t.id)}">মুছে ফেলো</button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// Mini Overview Bar
function renderSummary(transactions) {
  const summaryDiv = document.getElementById("summary");
  if (!summaryDiv) return;

  const filtered = (transactions || []).filter(
    t => (currentFilter === "all" || (t.type || "") === currentFilter)
  );

  const totalIncome = filtered.filter((t) => t.type === "income").reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const totalExpense = filtered.filter((t) => t.type === "expense").reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const balance = totalIncome - totalExpense;

  summaryDiv.innerHTML = `
    <div class="mini-overview-wrapper">
      <div class="mini-stat-box">
        <div class="mini-stat-icon income">
          <i class="fas fa-arrow-down"></i>
        </div>
        <div class="mini-stat-data">
          <span class="mini-stat-label">মোট আয়</span>
          <span class="mini-stat-value">${toBanglaNumberLocal(totalIncome)} ৳</span>
        </div>
      </div>

      <div class="mini-stat-divider"></div>

      <div class="mini-stat-box">
        <div class="mini-stat-icon expense">
          <i class="fas fa-arrow-up"></i>
        </div>
        <div class="mini-stat-data">
          <span class="mini-stat-label">মোট ব্যয়</span>
          <span class="mini-stat-value">${toBanglaNumberLocal(totalExpense)} ৳</span>
        </div>
      </div>

      <div class="mini-stat-divider"></div>

      <div class="mini-stat-box">
        <div class="mini-stat-icon balance">
          <i class="fas fa-wallet"></i>
        </div>
        <div class="mini-stat-data">
          <span class="mini-stat-label">বর্তমান ব্যালেন্স</span>
          <span class="mini-stat-value">${toBanglaNumberLocal(balance)} ৳</span>
        </div>
      </div>
    </div>
  `;
}

// ============================================
// 🔧 Edit Overlay
// ============================================
async function showFixedOverlay(id) {
  if (!currentUser) return;

  const db = firebase.firestore();
  const docRef = db.collection("users").doc(currentUser.uid).collection("transactions").doc(id);

  let data;
  try {
    const doc = await docRef.get();
    if (!doc.exists) return customAlert("ডাটা পাওয়া যায়নি!");
    data = doc.data();
    if (!data) return customAlert("ডাটা পাওয়া যায়নি!");
  } catch (err) {
    return customAlert("ডাটা লোডে সমস্যা: " + err.message);
  }

  if (data.category === "ওয়ালেট ট্রান্সফার") {
    return customAlert("ওয়ালেট ট্রান্সফার এন্ট্রি এখান থেকে সরাসরি এডিট করা যাবে না। ডিলিট করে আবার করুন।");
  }

  const existing = document.querySelector(".edit-overlay-fixed");
  if (existing) existing.remove();

  document.body.style.overflow = "hidden";

  const overlay = document.createElement("div");
  overlay.className = "edit-overlay-fixed";

  overlay.innerHTML = `
    <h3>ট্রানজেকশন এডিট করুন</h3>
    <input type="date" value="${escapeHtml(data.date || '')}" class="form-input date-input"/>
    <select class="form-input type-select">
      <option value="income" ${data.type === 'income' ? 'selected' : ''}>আয়</option>
      <option value="expense" ${data.type === 'expense' ? 'selected' : ''}>ব্যয়</option>
    </select>
    <select class="form-input category-select">
      <option value="">ক্যাটেগরি নির্বাচন করুন</option>
    </select>
    <select class="form-input wallet-select">
      <option value="">ওয়ালেট নির্বাচন করুন</option>
    </select>
    <input type="number" value="${Number(data.amount) || 0}" class="form-input amount-input"/>
    <button class="save-btn">সংরক্ষণ করুন</button>
    <button class="cancel-btn">বাতিল</button>
  `;

  document.body.appendChild(overlay);

  const typeSelect = overlay.querySelector(".type-select");
  const categorySelect = overlay.querySelector(".category-select");
  const walletSelect = overlay.querySelector(".wallet-select");

  async function loadCategories(type) {
    try {
      const snapshot = await db.collection("users").doc(currentUser.uid)
        .collection("categories").where("type", "==", type).get();

      categorySelect.innerHTML = `<option value="">ক্যাটেগরি নির্বাচন করুন</option>`;
      snapshot.docs.forEach(d => {
        const opt = document.createElement("option");
        opt.value = d.data().name;
        opt.textContent = d.data().name;
        if (d.data().name === data.category) opt.selected = true;
        categorySelect.appendChild(opt);
      });
    } catch (err) {
      console.error("Category load error:", err);
    }
  }

  function loadWalletsDropdown() {
    walletSelect.innerHTML = `<option value="">ওয়ালেট নির্বাচন করুন</option>`;
    allWallets.forEach(w => {
      const opt = document.createElement("option");
      opt.value = w.id;
      opt.textContent = `${w.name} (${toBanglaNumberLocal(Number(w.balance) || 0)} ৳)`;
      if (w.id === data.walletId) opt.selected = true;
      walletSelect.appendChild(opt);
    });
  }

  await loadCategories(data.type || "income");
  loadWalletsDropdown();

  typeSelect.addEventListener("change", () => loadCategories(typeSelect.value));

  const saveBtn = overlay.querySelector(".save-btn");
  const cancelBtn = overlay.querySelector(".cancel-btn");

  function closeOverlay() {
    overlay.remove();
    document.body.style.overflow = "";
  }

  saveBtn.addEventListener("click", async () => {
    if (saveBtn.disabled) return;

    const dateInput = overlay.querySelector(".date-input");
    const amountInput = overlay.querySelector(".amount-input");
    const newWalletId = walletSelect.value;
    const newAmount = parseFloat(amountInput.value);

    if (!dateInput.value || !typeSelect.value || !categorySelect.value || isNaN(newAmount) || newAmount <= 0) {
      return customAlert("সব ফিল্ড পূরণ করুন!");
    }
    if (!newWalletId) {
      return customAlert("ওয়ালেট নির্বাচন করুন!");
    }

    saveBtn.disabled = true;

    try {
      const walletsCol = userCol("wallets");

      await db.runTransaction(async (tx) => {
        const freshSnap = await tx.get(docRef);
        if (!freshSnap.exists) throw new Error("ট্রানজেকশনটি আর নেই!");

        const old = freshSnap.data();
        if (old.category === "ওয়ালেট ট্রান্সফার") {
          throw new Error("ওয়ালেট ট্রান্সফার এন্ট্রি এডিট করা যাবে না।");
        }

        const oldAmount = Number(old.amount) || 0;
        const oldType = old.type || "expense";
        const oldWalletId = old.walletId;

        const deltas = {};
        const add = (wid, d) => { if (wid) deltas[wid] = (deltas[wid] || 0) + d; };

        add(oldWalletId, oldType === "income" ? -oldAmount : oldAmount);
        add(newWalletId, typeSelect.value === "income" ? newAmount : -newAmount);

        const ids = Object.keys(deltas);
        const snaps = await Promise.all(ids.map(wid => tx.get(walletsCol.doc(wid))));

        snaps.forEach((snap, i) => {
          const wid = ids[i];
          if (!snap.exists) {
            if (wid === newWalletId) throw new Error("নির্বাচিত ওয়ালেট পাওয়া যায়নি!");
            return;
          }
          const delta = deltas[wid];
          const newBal = (Number(snap.data().balance) || 0) + delta;
          if (delta < 0 && newBal < 0) {
            throw new Error(`পর্যাপ্ত ব্যালেন্স নেই! "${snap.data().name}"-এ থাকবে ${newBal} ৳`);
          }
        });

        snaps.forEach((snap, i) => {
          if (!snap.exists) return;
          tx.update(snap.ref, { balance: firebase.firestore.FieldValue.increment(deltas[ids[i]]) });
        });

        tx.update(docRef, {
          date: dateInput.value,
          type: typeSelect.value,
          category: categorySelect.value,
          amount: newAmount,
          walletId: newWalletId,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });

      closeOverlay();
    } catch (err) {
      customAlert("আপডেটে সমস্যা: " + err.message);
      saveBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener("click", closeOverlay);
}