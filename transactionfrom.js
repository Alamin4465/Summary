// ============================================
// transactionfrom.js — সম্পূর্ণ
// (savings delete/edit + runTransaction read-before-write ফিক্স
//  + milestone restore ফিক্স + white font + 220px chart + 2-card compact summary
//  + checkTodaySaving refresh after commit)
// ============================================
//
// সূচিপত্র:
//  ০১. গ্লোবাল ভ্যারিয়েবল
//  ০২. বাংলা নাম্বার helper
//  ০৩. ওয়ালেট ব্র্যান্ড কালার
//  ০৪. hex → rgba
//  ০৫. ডায়ালগ হেল্পার
//  ০৬. সাধারণ হেল্পার
//  ০৭. লেনদেন ডিলিট (savings transfer special handling) ✅ ফিক্সড
//  ০৮. MAIN ENTRY — loadTransactions
//  ০৯. ওয়ালেট রিয়েলটাইম লিসেনার
// ১০. Wallet Overview (220px chart, white font)
// ১১. আয়/ব্যয় পাই চার্ট
// ১২. লেনদেন রিয়েলটাইম ডাটা লোড
// ১৩. লেনদেন টেবিল রেন্ডার
// ১৪. Mini Overview — ২টি compact কার্ড
// ১৫. Edit Overlay router
// ১৬. Savings Transfer Edit Overlay ✅ ফিক্সড
// ============================================


// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
// ============================================
let unsubscribeTransaction = null;
let allTransactions = [];
let currentFilter = "all";

let allWallets = [];
let unsubscribeWallets = null;
let walletChartInstance = null;
let incomeExpenseChart = null;


// ============================================
// 📌 সেকশন ০২: বাংলা নাম্বার helper
// ============================================
function toBanglaNumberLocal(number) {
  if (typeof number !== "number") number = parseFloat(number);
  if (!Number.isFinite(number)) number = 0;
  return number.toLocaleString('bn-BD', { maximumFractionDigits: 2 });
}


// ============================================
// 📌 সেকশন ০৩: ওয়ালেট ব্র্যান্ড কালার (dashboard.js থেকে শেয়ার্ড)
// ============================================
const _WALLET_STYLE_FALLBACK = {
  color: '#64748b',
  color2: '#334155',
  gradient: 'linear-gradient(135deg, #64748b 0%, #334155 100%)'
};

function getWalletBrandStyle(name, fallbackIndex) {
  if (typeof window.getWalletBrandStyle === 'function') {
    return window.getWalletBrandStyle(name, fallbackIndex);
  }
  return _WALLET_STYLE_FALLBACK;
}


// ============================================
// 📌 সেকশন ০৪: hex → rgba helper
// ============================================
function hexToRgba(hex, alpha) {
  hex = String(hex || '').replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  if (hex.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


// ============================================
// 📌 সেকশন ০৫: ডায়ালগ হেল্পার (alert + confirm)
// ============================================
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
        "cursor:pointer;background:" + bg + ";font-family:inherit;";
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


// ============================================
// 📌 সেকশন ০৬: সাধারণ হেল্পার
// ============================================
function createdMillis(t) {
  if (t.timestamp && typeof t.timestamp.toMillis === "function") return t.timestamp.toMillis();
  const parsed = Date.parse(t.createdAt || "");
  return isNaN(parsed) ? 0 : parsed;
}

function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function userCol(name) {
  return firebase.firestore().collection("users").doc(currentUser.uid).collection(name);
}


// ============================================
// 📌 সেকশন ০৭: লেনদেন ডিলিট (savings transfer সাপোর্ট)
// --------------------------------------------
// ✅ সঞ্চয় ট্রান্সফার ডিলিট:
//    - Wallet balance থেকে amount কাটে (ঋণাত্মক চেক সহ)
//    - totalTransferredSavings reverse
//    - lastTransferredCount ← prevMilestone (শুধু সর্বশেষ ট্রান্সফার হলে)
// ✅ FIX: Firestore transaction-এ সব read আগে, তারপর সব write
// ============================================
async function deleteTransactionById(docId) {
  const db = firebase.firestore();
  const walletsCol = userCol("wallets");
  const userRef = firebase.firestore().collection("users").doc(currentUser.uid);
  const txRef = userCol("transactions").doc(docId);

  await db.runTransaction(async (tx) => {
    const txSnap = await tx.get(txRef);
    if (!txSnap.exists) throw new Error("ট্রানজেকশনটি আগেই মুছে ফেলা হয়েছে");

    const t = txSnap.data();
    const amount = Number(t.amount) || 0;

    // ============================================
    // ✅ সঞ্চয় ট্রান্সফার — special handling
    // ============================================
    if (t.category === "সঞ্চয় ট্রান্সফার") {
      const walletId = t.toWalletId || t.walletId;

      // ---- ধাপ ১: সব READ আগে ----
      const walletSnap = walletId ? await tx.get(walletsCol.doc(walletId)) : null;
      const userSnap = await tx.get(userRef);

      // ---- ধাপ ২: চেক ----
      if (walletSnap && walletSnap.exists) {
        const currentBal = Number(walletSnap.data().balance) || 0;
        if (currentBal - amount < 0) {
          throw new Error(
            `"${walletSnap.data().name}" ওয়ালেটে এখন ${currentBal} ৳ আছে। ` +
            `${amount} ৳ ডিলিট করতে হলে আগে ওই ওয়ালেটে অন্তত ${amount} ৳ যোগ করুন।`
          );
        }
      }

      // ---- ধাপ ৩: সব WRITE ----
      // ১) Wallet থেকে টাকা কাটি
      if (walletSnap && walletSnap.exists) {
        tx.update(walletSnap.ref, {
          balance: firebase.firestore.FieldValue.increment(-amount)
        });
      }

      // ২) totalTransferredSavings reverse + milestone restore
      if (userSnap.exists) {
        const ud = userSnap.data();
        const lastCount = Number(ud.lastTransferredCount) || 0;
        const upd = {
          totalTransferredSavings: Math.max(0, (Number(ud.totalTransferredSavings) || 0) - amount)
        };

        if (typeof t.milestoneCount === 'number') {
          // শুধু সর্বশেষ ট্রান্সফার ডিলিট হলেই মাইলস্টোন ফেরত যাবে
          if (t.milestoneCount === lastCount) {
            upd.lastTransferredCount = Number(t.prevMilestone) || 0;
          }
        } else {
          // পুরনো এন্ট্রি (মাইলস্টোন ফিল্ড নেই)
          upd.lastTransferredCount = Math.max(0, lastCount - 100);
        }

        tx.update(userRef, upd);
      }

      // ৩) ট্রানজেকশন মুছি
      tx.delete(txRef);
      return;
    }

    // ============================================
    // সাধারণ delete (income/expense/wallet transfer)
    // ============================================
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


// ============================================
// 📌 সেকশন ০৮: MAIN ENTRY — ট্রানজেকশন পেজ লোড
// ============================================
function loadTransactions() {
  const content = document.getElementById("content");
  if (!content) return;

  // --------------------------------------------
  // ৮.১) HTML skeleton
  // --------------------------------------------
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

    <div class="chart-container" style="max-width: 350px; height: 350px; margin: 20px auto; background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px;">
      <canvas id="incomeExpenseChart"></canvas>
    </div>
  `;

  // --------------------------------------------
  // ৮.২) ফিল্টার বাটন ইভেন্ট
  // --------------------------------------------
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

  // --------------------------------------------
  // ৮.৩) টেবিলে edit/delete button delegation
  // ✅ Delete-এর পর checkTodaySavingFromTransactions কল
  // --------------------------------------------
  const table = document.getElementById("transactionTable");
  if (table) {
    table.addEventListener("click", async (e) => {
      const editBtn = e.target.closest(".edit_Btn");
      const deleteBtn = e.target.closest(".delete_Btn");

      // ---- Edit ----
      if (editBtn) {
        e.preventDefault();
        e.stopPropagation();
        showFixedOverlay(editBtn.dataset.id);
        return;
      }

      // ---- Delete ----
      if (deleteBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (deleteBtn.disabled) return;

        const confirmed = window.confirm(
          "আপনি কি সত্যিই এই লেনদেনটি ডিলিট করতে চান?\n\nএই কাজটি ফিরিয়ে আনা যাবে না।"
        );
        if (!confirmed) return;

        const originalText = deleteBtn.textContent;
        deleteBtn.disabled = true;
        deleteBtn.textContent = "অপেক্ষা...";

        try {
          await deleteTransactionById(deleteBtn.dataset.id);

          // ✅ সঞ্চয় status রিফ্রেশ
          if (typeof checkTodaySavingFromTransactions === 'function' && currentUser) {
            checkTodaySavingFromTransactions(currentUser.uid);
          }
        } catch (err) {
          window.alert("ডিলিটে সমস্যা: " + err.message);
          deleteBtn.disabled = false;
          deleteBtn.textContent = originalText;
        }
      }
    });
  }

  // --------------------------------------------
  // ৮.৪) ডাটা লোড শুরু
  // --------------------------------------------
  loadWalletsForTransactions();
  fetchTransactionsRealtime();
}


// ============================================
// 📌 সেকশন ০৯: ওয়ালেট রিয়েলটাইম লিসেনার
// ============================================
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
// 📌 সেকশন ১০: Wallet Overview
// --------------------------------------------
// ✅ Chart 220px (আগে 340px ছিল — অনেক বড়)
// ✅ Pure inline style — কোনো CSS class নেই → সব font guaranteed white
// ✅ Legend compact (padding 10px, font 12-13px)
// ✅ % সব সারিতে একই কলামে align, কোনো বক্স নেই
// ✅ চার্টের ভেতরের সংখ্যা সাদা ফন্টে
// ============================================
// ---- ওয়ালেট লিস্টের এক সারি (সব সারির % একই কলামে, কোনো বক্স/ব্যাকগ্রাউন্ড ছাড়া) ----
function buildWalletLegendRow(name, bal, percentText, style, faded) {
  return `
    <div style="
      background: ${style.gradient};
      border-radius: 12px;
      padding: 10px 12px;
      margin-bottom: 8px;
      box-shadow: 0 ${faded ? 2 : 4}px ${faded ? 8 : 12}px -2px ${hexToRgba(style.color, faded ? 0.3 : 0.4)};
      ${faded ? 'opacity: 0.55;' : ''}
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      color: #ffffff;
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

      <!-- বাম: ডট + নাম -->
      <div style="
        display: flex; align-items: center; gap: 8px;
        min-width: 0; flex: 1;
        position: relative; z-index: 1;
      ">
        <span style="
          background: #ffffff;
          ${faded ? '' : 'box-shadow: 0 0 8px rgba(255,255,255,0.9);'}
          width: 9px; height: 9px; border-radius: 50%;
          flex-shrink: 0;
        "></span>
        <span style="
          color: #ffffff;
          font-weight: 700;
          font-size: 13px;
          text-shadow: 0 1px 3px rgba(0,0,0,0.5);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        ">${escapeHtml(name || '—')}</span>
      </div>

      <!-- ডান: % (নির্দিষ্ট প্রস্থ, ডানে align) + টাকা (নির্দিষ্ট প্রস্থ, ডানে align) -->
      <div style="
        display: flex; align-items: center; gap: 8px;
        flex-shrink: 0; position: relative; z-index: 1;
      ">
        <span style="
          display: inline-block;
          width: 42px;
          text-align: right;
          color: #ffffff;
          font-weight: 700;
          font-size: 12px;
          text-shadow: 0 1px 3px rgba(0,0,0,0.5);
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        ">${percentText}</span>
        <span style="
          display: inline-block;
          min-width: 96px;
          text-align: right;
          color: #ffffff;
          font-weight: 800;
          font-size: 13px;
          text-shadow: 0 1px 3px rgba(0,0,0,0.5);
          white-space: nowrap;
        ">৳ ${toBanglaNumberLocal(bal)}</span>
      </div>
    </div>
  `;
}

function renderWalletSummary() {
  const div = document.getElementById('walletSummary');
  if (!div) return;

  if (allWallets.length === 0) {
    div.innerHTML = `
      <p style="text-align:center; padding:14px; background:rgba(255,255,255,0.05); border-radius:12px; color:#ffffff; border:1px solid rgba(255,255,255,0.1);">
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

  // ---- ১০.১) Active wallets ----
  activeWallets.forEach((w, index) => {
    const bal = Number(w.balance) || 0;
    const percent = total > 0 ? ((bal / total) * 100).toFixed(0) : 0;
    const style = getWalletBrandStyle(w.name, index);

    chartLabels.push(w.name);
    chartData.push(bal);
    chartBgColors.push(style.color);

    legendHtml += buildWalletLegendRow(w.name, bal, `${toBanglaNumberLocal(percent)}%`, style, false);
  });

  // ---- ১০.২) Zero wallets (faded) ----
  zeroWallets.forEach((w, i) => {
    const realBal = Number(w.balance) || 0;
    const style = getWalletBrandStyle(w.name, i);
    legendHtml += buildWalletLegendRow(w.name, realBal, '০%', style, true);
  });

  // ---- ১০.৩) কার্ড + চার্ট (220px) ----
  div.innerHTML = `
    <div class="wallet-overview-card" style="
      background: var(--glass-bg);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid var(--glass-border);
      border-radius: 14px;
      padding: 15px;
    ">
      <div style="
        display:flex; align-items:center; gap:10px;
        margin-bottom:12px; color:#ffffff; font-weight:700; font-size:15px;
      ">
        <i class="fas fa-chart-pie"></i> Wallet Overview
      </div>

      <div style="
        display: flex;
        flex-direction: column;
        gap: 14px;
      ">
        <div style="
          position: relative;
          width: 220px;
          height: 220px;
          margin: 0 auto;
        ">
          <canvas id="walletDoughnutChart"></canvas>
          <div style="
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            pointer-events: none;
            width: 65%;
          ">
            <h2 style="
              margin: 0;
              font-size: 17px;
              font-weight: 800;
              color: #ffffff;
              text-shadow: 0 2px 6px rgba(0,0,0,0.4);
              line-height: 1.2;
            ">৳ ${toBanglaNumberLocal(total)}</h2>
            <p style="
              margin: 2px 0 0;
              font-size: 10px;
              color: #ffffff;
              opacity: 0.9;
              font-weight: 500;
              letter-spacing: 0.3px;
            ">Total Balance</p>
          </div>
        </div>

        <div style="
          display: flex;
          flex-direction: column;
          gap: 0;
        ">
          ${legendHtml}
        </div>
      </div>
    </div>
  `;

  // ---- ১০.৪) Doughnut chart রেন্ডার ----
  const canvas = document.getElementById('walletDoughnutChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (walletChartInstance) {
    try { walletChartInstance.destroy(); } catch (e) {}
    walletChartInstance = null;
  }

  const hasData = chartData.length > 0;
  const chartTotal = chartData.reduce((a, b) => a + b, 0);
  const safeLabels = hasData ? chartLabels : ['কোনো ব্যালেন্স নেই'];
  const safeData = hasData ? chartData : [1];
  const safeColors = hasData ? chartBgColors : ['#374151'];

  walletChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: safeLabels,
      datasets: [{
        data: safeData,
        backgroundColor: safeColors,
        borderWidth: 2.5,
        borderColor: 'rgba(255,255,255,0.35)',
        hoverOffset: hasData ? 6 : 0,
        hoverBorderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },

        // ✅ চার্টের ভেতরের সংখ্যা: সাদা ফন্ট + বাংলা সংখ্যা
        // ✅ ৫% এর কম স্লাইসে লেখা দেখাবে না (ছোট স্লাইসে লেখা ওভারল্যাপ করত)
        datalabels: {
          display: (c) => {
            if (!hasData || chartTotal <= 0) return false;
            const v = Number(c.dataset.data[c.dataIndex]) || 0;
            return (v / chartTotal) >= 0.05;
          },
          color: '#ffffff',
          font: { weight: 'bold', size: 11 },
          textStrokeColor: 'rgba(0, 0, 0, 0.55)',
          textStrokeWidth: 2,
          formatter: (v) => toBanglaNumberLocal(v)
        }
      }
    }
  });
}


// ============================================
// 📌 সেকশন ১১: আয়/ব্যয় ক্যাটেগরি পাই চার্ট
// ============================================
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


// ============================================
// 📌 সেকশন ১২: লেনদেন রিয়েলটাইম ডাটা লোড
// ============================================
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


// ============================================
// 📌 সেকশন ১৩: লেনদেন টেবিল রেন্ডার
// ============================================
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

    if (!isTransfer && t.walletId) {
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


// ============================================
// 📌 সেকশন ১৪: Mini Overview — ২টি compact কার্ড
// --------------------------------------------
// ✅ Font ছোট: 0.65rem label / 0.88rem value
// ✅ Padding কম: 10px 12px
// ✅ Grid: 1fr 1fr (নির্দিষ্ট ২ কলাম)
// ✅ Text ellipsis — কাটা পড়বে না
// ============================================
function renderSummary(transactions) {
  const summaryDiv = document.getElementById("summary");
  if (!summaryDiv) return;

  const filtered = (transactions || []).filter(
    t => (currentFilter === "all" || (t.type || "") === currentFilter)
  );

  const totalIncome = filtered.filter((t) => t.type === "income").reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const totalExpense = filtered.filter((t) => t.type === "expense").reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  summaryDiv.innerHTML = `
    <div style="
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 12px 0;
    ">
      <!-- ✅ Income Card (compact) -->
      <div style="
        background: rgba(16, 185, 129, 0.15);
        border: 1px solid rgba(16, 185, 129, 0.35);
        border-left: 3px solid #10b981;
        border-radius: 12px;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #ffffff;
        overflow: hidden;
      ">
        <div style="
          width: 34px; height: 34px; border-radius: 50%;
          background: rgba(16, 185, 129, 0.25);
          color: #10b981;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.85rem; flex-shrink: 0;
        ">
          <i class="fas fa-arrow-down"></i>
        </div>
        <div style="min-width: 0; flex: 1;">
          <div style="
            font-size: 0.65rem;
            color: #ffffff;
            opacity: 0.9;
            font-weight: 600;
            margin-bottom: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          ">মোট আয়</div>
          <div style="
            font-size: 0.88rem;
            font-weight: 800;
            color: #10b981;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          ">${toBanglaNumberLocal(totalIncome)} ৳</div>
        </div>
      </div>

      <!-- ✅ Expense Card (compact) -->
      <div style="
        background: rgba(225, 29, 72, 0.15);
        border: 1px solid rgba(225, 29, 72, 0.35);
        border-left: 3px solid #e11d48;
        border-radius: 12px;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #ffffff;
        overflow: hidden;
      ">
        <div style="
          width: 34px; height: 34px; border-radius: 50%;
          background: rgba(225, 29, 72, 0.25);
          color: #e11d48;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.85rem; flex-shrink: 0;
        ">
          <i class="fas fa-arrow-up"></i>
        </div>
        <div style="min-width: 0; flex: 1;">
          <div style="
            font-size: 0.65rem;
            color: #ffffff;
            opacity: 0.9;
            font-weight: 600;
            margin-bottom: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          ">মোট ব্যয়</div>
          <div style="
            font-size: 0.88rem;
            font-weight: 800;
            color: #e11d48;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          ">${toBanglaNumberLocal(totalExpense)} ৳</div>
        </div>
      </div>
    </div>
  `;
}


// ============================================
// 📌 সেকশন ১৫: Edit Overlay Router
// --------------------------------------------
// ✅ সঞ্চয় ট্রান্সফার → special overlay (শুধু date + amount)
// ✅ ওয়ালেট ট্রান্সফার → block
// ✅ সাধারণ income/expense → full overlay
// ✅ Save-এর পর checkTodaySavingFromTransactions কল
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

  // ---- ১) সঞ্চয় ট্রান্সফার: special overlay ----
  if (data.category === "সঞ্চয় ট্রান্সফার") {
    return showSavingsTransferEditOverlay(docRef, data);
  }

  // ---- ২) ওয়ালেট ট্রান্সফার: block ----
  if (data.category === "ওয়ালেট ট্রান্সফার" || data.type === "transfer") {
    return customAlert("ওয়ালেট ট্রান্সফার এন্ট্রি এখান থেকে সরাসরি এডিট করা যাবে না। ডিলিট করে আবার করুন।");
  }

  // ---- ৩) সাধারণ income/expense ----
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

      // ✅ সঞ্চয় status রিফ্রেশ (যদি সঞ্চয় ক্যাটেগরি হয়)
      if (typeof checkTodaySavingFromTransactions === 'function' && currentUser) {
        checkTodaySavingFromTransactions(currentUser.uid);
      }

      closeOverlay();
    } catch (err) {
      customAlert("আপডেটে সমস্যা: " + err.message);
      saveBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener("click", closeOverlay);
}


// ============================================
// 📌 সেকশন ১৬: Savings Transfer Edit Overlay
// --------------------------------------------
// শুধু পরিমাণ ও তারিখ বদলানো যাবে।
// Wallet/type/category locked (data corruption এড়াতে)
// Delta positive: wallet + , totalTransferred +
// Delta negative: wallet - , totalTransferred - (negative check সহ)
// ✅ FIX: userSnap read এখন সব write-এর আগে
// ============================================
async function showSavingsTransferEditOverlay(docRef, data) {
  const db = firebase.firestore();

  const existing = document.querySelector(".edit-overlay-fixed");
  if (existing) existing.remove();

  document.body.style.overflow = "hidden";

  const overlay = document.createElement("div");
  overlay.className = "edit-overlay-fixed";

  overlay.innerHTML = `
    <h3>সঞ্চয় ট্রান্সফার এডিট</h3>
    <p style="font-size:12px; opacity:0.75; margin:0 0 12px; text-align:center; line-height:1.5;">
      শুধু <strong>পরিমাণ</strong> ও <strong>তারিখ</strong> বদলানো যাবে।<br>
      ওয়ালেট বদলাতে চাইলে ডিলিট করে নতুন ট্রান্সফার করুন।
    </p>

    <label style="font-size:12px; opacity:0.7; align-self:flex-start; margin-left:4px;">তারিখ</label>
    <input type="date" value="${escapeHtml(data.date || '')}" class="form-input date-input"/>

    <label style="font-size:12px; opacity:0.7; align-self:flex-start; margin-left:4px;">পরিমাণ (৳)</label>
    <input type="number" value="${Number(data.amount) || 0}" class="form-input amount-input" min="1" step="0.01"/>

    <div style="
      display:flex; justify-content:space-between; width:100%;
      padding:10px 12px; background:rgba(59,130,246,0.15);
      border-radius:8px; font-size:12px; margin-top:4px;
    ">
      <span style="opacity:0.8;">ওয়ালেট:</span>
      <strong>${escapeHtml(data.toWalletName || '—')}</strong>
    </div>

    <button class="save-btn">সংরক্ষণ করুন</button>
    <button class="cancel-btn">বাতিল</button>
  `;

  document.body.appendChild(overlay);

  const dateInput = overlay.querySelector(".date-input");
  const amountInput = overlay.querySelector(".amount-input");
  const saveBtn = overlay.querySelector(".save-btn");
  const cancelBtn = overlay.querySelector(".cancel-btn");

  function closeOverlay() {
    overlay.remove();
    document.body.style.overflow = "";
  }

  saveBtn.addEventListener("click", async () => {
    if (saveBtn.disabled) return;

    const newDate = dateInput.value;
    const newAmount = parseFloat(amountInput.value);

    if (!newDate || isNaN(newAmount) || newAmount <= 0) {
      return customAlert("সঠিক তারিখ ও পরিমাণ দিন!");
    }

    const oldAmount = Number(data.amount) || 0;
    const delta = newAmount - oldAmount;
    const walletId = data.toWalletId || data.walletId;

    if (!walletId) {
      return customAlert("এই ট্রান্সফারে ওয়ালেট সংযুক্ত নেই!");
    }

    // কিছুই বদলায়নি
    if (delta === 0 && newDate === data.date) {
      return closeOverlay();
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "সংরক্ষণ হচ্ছে...";

    try {
      const userRef = db.collection("users").doc(currentUser.uid);
      const walletRef = userRef.collection("wallets").doc(walletId);

      await db.runTransaction(async (tx) => {
        // ---- ধাপ ১: সব READ আগে ----
        const fresh = await tx.get(docRef);
        if (!fresh.exists) throw new Error("ট্রানজেকশনটি আর নেই!");

        const walletSnap = await tx.get(walletRef);
        if (!walletSnap.exists) throw new Error("ওয়ালেট পাওয়া যায়নি!");

        const userSnap = await tx.get(userRef);

        // ---- ধাপ ২: চেক ----
        const currentBal = Number(walletSnap.data().balance) || 0;
        const newBal = currentBal + delta;
        if (newBal < 0) {
          throw new Error(`পর্যাপ্ত ব্যালেন্স নেই! "${walletSnap.data().name}"-এ থাকবে ${newBal} ৳`);
        }

        // ---- ধাপ ৩: সব WRITE ----
        if (delta !== 0) {
          // ১) Wallet balance adjust (delta)
          tx.update(walletRef, { balance: firebase.firestore.FieldValue.increment(delta) });

          // ২) totalTransferredSavings adjust
          if (userSnap.exists) {
            const ud = userSnap.data();
            const newTotal = Math.max(0, (Number(ud.totalTransferredSavings) || 0) + delta);
            tx.update(userRef, { totalTransferredSavings: newTotal });
          }
        }

        // ৩) Transaction আপডেট
        tx.update(docRef, {
          date: newDate,
          amount: newAmount,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });

      // ✅ সঞ্চয় status রিফ্রেশ
      if (typeof checkTodaySavingFromTransactions === 'function' && currentUser) {
        checkTodaySavingFromTransactions(currentUser.uid);
      }

      closeOverlay();
    } catch (err) {
      customAlert("আপডেটে সমস্যা: " + err.message);
      saveBtn.disabled = false;
      saveBtn.textContent = "সংরক্ষণ করুন";
    }
  });

  cancelBtn.addEventListener("click", closeOverlay);
}
