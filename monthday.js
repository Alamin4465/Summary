// ============================================
// monthday.js — সম্পূর্ণ (Realtime Update)
// ✅ Single onSnapshot — সব transaction মেমরিতে
// ✅ Date/Month/Type/Category filter — সব realtime
// ✅ Filter change-এ 0 Firestore reads
// ✅ Category rename/delete → auto update
// ✅ Chart colors — dark theme safe
// ✅ Listener leak — self-cleanup
// ============================================

// 🔧 Chart instances
let _monthdayTypeChart = null;
let _monthdaySummaryChart = null;

// 🔧 Listener state
let _monthdayCategoryUnsub = null;
let _monthdayTransactionsUnsub = null;
let _monthdayAllTransactions = [];

// 🔧 Filter state
let _monthdayState = {
  date: '',
  month: '',
  type: '',
  category: ''
};


function transactionFilter() {
  const content = document.getElementById('content');
  if (!content) return;

  // ─── Cleanup ───
  if (_monthdayTypeChart) { try { _monthdayTypeChart.destroy(); } catch(e){} _monthdayTypeChart = null; }
  if (_monthdaySummaryChart) { try { _monthdaySummaryChart.destroy(); } catch(e){} _monthdaySummaryChart = null; }
  if (_monthdayCategoryUnsub) { try { _monthdayCategoryUnsub(); } catch(e){} _monthdayCategoryUnsub = null; }
  if (_monthdayTransactionsUnsub) { try { _monthdayTransactionsUnsub(); } catch(e){} _monthdayTransactionsUnsub = null; }

  // ─── Reset state ───
  _monthdayState = { date: '', month: '', type: '', category: '' };
  _monthdayAllTransactions = [];

  // ─── HTML ───
  content.innerHTML = `
   <h2 class="titel">লেনদেন ফিল্টার</h2>
<div class="tabs">
  <button class="tab-btn active" onclick="showFilterTab(event, 'dateFilterTab')">তারিখ/মাস ফিল্টার</button>
  <button class="tab-btn" onclick="showFilterTab(event, 'typeFilterTab')">টাইপ/ক্যাটাগরি ফিল্টার</button>
</div>

<div id="dateFilterTab" class="tab-content" style="display: block;">
  <div class="Filter-monthday">
    <div class="monthday">
      <h2>মাস ও তারিখ ফিল্টার</h2>
      <div class="filter-row">
        <div class="filter-group">
          <label for="dateFilter">তারিখ নির্বাচন করুন:</label>
          <input type="date" id="dateFilter" />
        </div>
        <div class="filter-group">
          <label for="monthFilter">মাস নির্বাচন করুন:</label>
          <input type="month" id="monthFilter" />
        </div>
        <div class="reset-group">
          <button id="resetFilterBtn">রিসেট</button>
        </div>
      </div>
    </div>

    <div class="monthdaytable" style="width: 100%;">
      <table id="filteredTable" class="transaction-table">
        <thead>
          <tr>
            <th>তারিখ/মাস</th>
            <th>ক্যাটাগরি</th>
            <th>আয় টাকা</th>
            <th>ব্যয় টাকা</th>
          </tr>
        </thead>
        <tbody>
          <tr><td colspan='4' class='message'>ফিল্টার প্রয়োগ করুন</td></tr>
        </tbody>
      </table>

      <table id="monthlySummary" class="transaction-table" style="display:none;"></table>
    </div>

    <div class="chart-container" style="height: 350px; margin-top: 20px;">
      <canvas id="filterSummaryChart"></canvas>
    </div>
  </div>
</div>

<div id="typeFilterTab" class="tab-content" style="display: none;">
  <div class="Filter-monthday">
    <div class="monthday">
      <h2>টাইপ/ক্যাটাগরি ফিল্টার</h2>
      <label for="typeSelector">টাইপ:</label>
      <select id="typeSelector" class="form-input">
        <option value="">-- নির্বাচন করুন --</option>
        <option value="income">আয়</option>
        <option value="expense">ব্যয়</option>
      </select>
      <label for="categorySelector">ক্যাটাগরি:</label>
      <select id="categorySelector" class="form-input" disabled>
        <option value="">প্রথমে টাইপ নির্বাচন করুন</option>
      </select>
    </div>

    <div class="table-section" style="width: 100%;">
      <table id="typeFilteredTable" class="transaction-table">
        <thead>
          <tr>
            <th>তারিখ</th>
            <th>ক্যাটাগরি</th>
            <th>টাকা</th>
          </tr>
        </thead>
        <tbody id="typeFilteredTbody">
          <tr><td colspan="3" class="message">টাইপ নির্বাচন করুন</td></tr>
        </tbody>
      </table>
    </div>

    <div class="chart-container" style="height: 350px; margin-top: 20px; background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px;">
      <canvas id="typeCategoryChart"></canvas>
    </div>
  </div>
</div>
`;

  const db = firebase.firestore();
  const currentUid = firebase.auth().currentUser?.uid;

  // ─── Helpers ───
  function formatTaka(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return "৳০";
    return num.toLocaleString("bn-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0
    });
  }

  function isTransfer(data) {
    return data.type === "transfer" || data.category === "ওয়ালেট ট্রান্সফার";
  }

  // ─── DOM refs ───
  const dateFilter = document.getElementById("dateFilter");
  const monthFilter = document.getElementById("monthFilter");
  const resetBtn = document.getElementById("resetFilterBtn");
  const typeSelector = document.getElementById("typeSelector");
  const categorySelector = document.getElementById("categorySelector");

  // ─── Event listeners (শুধু state change + render) ───
  resetBtn?.addEventListener("click", () => {
    if (dateFilter) dateFilter.value = "";
    if (monthFilter) monthFilter.value = "";
    _monthdayState.date = '';
    _monthdayState.month = '';
    _monthdayRenderDateFilter();
  });

  dateFilter?.addEventListener("change", () => {
    if (monthFilter) monthFilter.value = "";
    _monthdayState.date = dateFilter.value;
    _monthdayState.month = '';
    _monthdayRenderDateFilter();
  });

  monthFilter?.addEventListener("change", () => {
    if (dateFilter) dateFilter.value = "";
    _monthdayState.month = monthFilter.value;
    _monthdayState.date = '';
    _monthdayRenderDateFilter();
  });

  typeSelector?.addEventListener("change", () => {
    _monthdayState.type = typeSelector.value;
    _monthdayState.category = '';
    if (_monthdayState.type) {
      loadCategories(_monthdayState.type);
    } else {
      categorySelector.innerHTML = '<option value="">প্রথমে টাইপ নির্বাচন করুন</option>';
      categorySelector.disabled = true;
    }
    _monthdayRenderTypeFilter();
  });

  categorySelector?.addEventListener("change", () => {
    _monthdayState.category = categorySelector.value;
    _monthdayRenderTypeFilter();
  });

  // ─── Category dropdown (realtime) ───
  function loadCategories(type) {
    if (!type) return;
    if (_monthdayCategoryUnsub) { try { _monthdayCategoryUnsub(); } catch(e){} _monthdayCategoryUnsub = null; }
    if (!currentUid) return;

    _monthdayCategoryUnsub = db.collection("users").doc(currentUid)
      .collection("categories").where("type", "==", type)
      .onSnapshot(snapshot => {
        const prevSelected = categorySelector.value;

        categorySelector.innerHTML = '<option value="">-- সব ক্যাটাগরি --</option>';
        categorySelector.disabled = snapshot.empty;
        if (snapshot.empty) return;

        snapshot.docs
          .sort((a, b) => (a.data().name || '').localeCompare(b.data().name || '', "bn-BD"))
          .forEach(doc => {
            const opt = document.createElement("option");
            opt.value = doc.data().name;
            opt.textContent = doc.data().name;
            opt.dataset.docId = doc.id;
            if (doc.data().name === prevSelected) opt.selected = true;
            categorySelector.appendChild(opt);
          });
      }, err => console.error("Category listener:", err));
  }

  // ─── Single transactions listener — সব realtime magic এখানে ───
  if (currentUid) {
    _monthdayTransactionsUnsub = db
      .collection("users").doc(currentUid)
      .collection("transactions")
      .onSnapshot(snapshot => {
        _monthdayAllTransactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Self-cleanup — page ছেড়ে গেলে
        if (!document.getElementById('dateFilterTab')) {
          try { _monthdayTransactionsUnsub(); } catch(e){}
          _monthdayTransactionsUnsub = null;
          return;
        }

        // নতুন data এসেছে — দুই filter-ই re-render
        _monthdayRenderDateFilter();
        _monthdayRenderTypeFilter();
      }, err => console.error("Transactions listener:", err));
  }

  // ─── Date/Month filter render ───
  function _monthdayRenderDateFilter() {
    const tbody = document.querySelector("#filteredTable tbody");
    const summaryTable = document.getElementById("monthlySummary");
    if (!tbody) return;

    // কিছু select না থাকলে placeholder
    if (!_monthdayState.date && !_monthdayState.month) {
      tbody.innerHTML = "<tr><td colspan='4' class='message'>ফিল্টার প্রয়োগ করুন</td></tr>";
      if (summaryTable) { summaryTable.style.display = 'none'; summaryTable.innerHTML = ''; }
      if (_monthdaySummaryChart) { try { _monthdaySummaryChart.destroy(); } catch(e){} _monthdaySummaryChart = null; }
      return;
    }

    // Filter
    const filtered = _monthdayAllTransactions
      .filter(t => !isTransfer(t))
      .filter(t => {
        if (_monthdayState.date) return t.date === _monthdayState.date;
        if (_monthdayState.month) return t.date && t.date.startsWith(_monthdayState.month + '-');
        return false;
      })
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    // Table render
    tbody.innerHTML = '';
    if (filtered.length === 0) {
      tbody.innerHTML = "<tr><td colspan='4' class='message'>কোনো লেনদেন নেই</td></tr>";
    } else {
      filtered.forEach(data => {
        const income = data.type === "income" ? formatTaka(data.amount) : "";
        const expense = data.type === "expense" ? formatTaka(data.amount) : "";

        const row = document.createElement("tr");
        if (data.type === "income") row.classList.add("income-row");
        else if (data.type === "expense") row.classList.add("expense-row");
        if (data.category === "লোন গ্রহণ") row.classList.add("loan-taken");
        else if (data.category === "লোন পরিশোধ") row.classList.add("loan-repaid");

        row.innerHTML = `
          <td>${data.date || ""}</td>
          <td>${data.category || ""}</td>
          <td>${income}</td>
          <td>${expense}</td>
        `;
        tbody.appendChild(row);
      });
    }

    // Summary + chart
    if (_monthdayState.date) {
      _monthdayCalculateSummary(_monthdayState.date, 'day');
    } else {
      _monthdayCalculateSummary(_monthdayState.month + '-01', 'month');
    }
  }

  // ─── Summary (daily/monthly — একই ফাংশন) ───
  function _monthdayCalculateSummary(cutoffDate, mode) {
    // prevBalance = cutoff-এর আগের সব (transfer বাদ)
    let prevBalance = 0;
    _monthdayAllTransactions.forEach(d => {
      if (isTransfer(d)) return;
      if (!d.date || d.date >= cutoffDate) return;
      const amt = Number(d.amount) || 0;
      if (d.type === 'income') prevBalance += amt;
      else if (d.type === 'expense') prevBalance -= amt;
    });

    // current period-এর income/expense
    let income = 0, expense = 0;
    _monthdayAllTransactions.forEach(d => {
      if (isTransfer(d)) return;
      if (!d.date) return;

      const match = mode === 'day'
        ? d.date === _monthdayState.date
        : d.date.startsWith(_monthdayState.month + '-');
      if (!match) return;

      const amt = Number(d.amount) || 0;
      if (d.type === 'income') income += amt;
      else if (d.type === 'expense') expense += amt;
    });

    const periodTotal = income - expense;
    const total = prevBalance + periodTotal;

    // Label
    let label;
    if (mode === 'day') {
      try {
        label = new Date(_monthdayState.date).toLocaleDateString("bn-BD", {
          year: "numeric", month: "short", day: "numeric"
        });
      } catch(e) { label = _monthdayState.date; }
    } else {
      const [y, m] = _monthdayState.month.split("-").map(Number);
      try {
        label = new Date(y, m - 1, 1).toLocaleString("bn-BD", { year: 'numeric', month: 'long' });
      } catch(e) { label = _monthdayState.month; }
    }

    const summaryTable = document.getElementById("monthlySummary");
    if (!summaryTable) return;

    const headerLabel = mode === 'day' ? 'তারিখ' : 'মাস';

    summaryTable.style.display = "table";
    summaryTable.innerHTML = `
      <colgroup>
        <col style="width: 15%">
        <col style="width: 25%">
        <col style="width: 20%">
        <col style="width: 20%">
        <col style="width: 20%">
      </colgroup>
      <thead>
        <tr>
          <th>${headerLabel}</th>
          <th>বিবরণ</th>
          <th>আয় টাকা</th>
          <th>ব্যয় টাকা</th>
          <th>টাকা</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="4" class="summary-date-cell">${label}</td>
          <td>শেষ টাকা</td>
          <td class="summary-amount"></td>
          <td class="summary-amount"></td>
          <td class="summary-amount">${formatTaka(prevBalance)}</td>
        </tr>
        <tr>
          <td>আয়</td>
          <td class="summary-amount">${formatTaka(income)}</td>
          <td class="summary-amount"></td>
          <td class="summary-amount"></td>
        </tr>
        <tr>
          <td>ব্যয়</td>
          <td class="summary-amount"></td>
          <td class="summary-amount">${formatTaka(expense)}</td>
          <td class="summary-amount">${formatTaka(periodTotal)}</td>
        </tr>
        <tr class="summary-total-row">
          <td colspan="3">মোট</td>
          <td class="summary-amount">${formatTaka(total)}</td>
        </tr>
      </tbody>
    `;

    _monthdayDrawSummaryChart(`${label} — আয় / ব্যয় / নিট`, income, expense);
  }

  // ─── Summary bar chart ───
  function _monthdayDrawSummaryChart(title, income, expense) {
    const total = income - expense;
    const canvas = document.getElementById("filterSummaryChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (_monthdaySummaryChart) { try { _monthdaySummaryChart.destroy(); } catch(e){} _monthdaySummaryChart = null; }

    _monthdaySummaryChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["আয়", "ব্যয়", "নিট টাকা"],
        datasets: [{
          label: "পরিমাণ",
          data: [income, expense, total],
          backgroundColor: [
            "#2ecc71",
            "#e74c3c",
            total >= 0 ? "#3498db" : "#f39c12"
          ],
          borderColor: "#fff",
          borderWidth: 2,
          borderRadius: 8,
          maxBarThickness: 80
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1000, easing: "easeOutQuart" },
        layout: { padding: { top: 20 } },
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: title,
            font: { size: 16, weight: "bold" },
            color: "#ffffff",
            padding: { bottom: 15 }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = Number(ctx.raw) || 0;
                const sign = v < 0 ? "−" : "";
                return `${ctx.label}: ${sign}৳${Math.abs(v).toLocaleString("bn-BD")}`;
              }
            }
          },
          datalabels: {
            color: "#ffffff",
            textStrokeColor: "rgba(0,0,0,0.8)",
            textStrokeWidth: 3,
            font: { weight: "bold", size: 12 },
            anchor: (ctx) => ctx.dataset.data[ctx.datasetIndex] < 0 ? "start" : "end",
            align: (ctx) => ctx.dataset.data[ctx.datasetIndex] < 0 ? "bottom" : "top",
            offset: 6,
            formatter: (value) => {
              const v = Number(value) || 0;
              const sign = v < 0 ? "−" : "";
              return sign + "৳" + Math.abs(v).toLocaleString("bn-BD");
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "rgba(255,255,255,0.1)" },
            ticks: {
              color: "#e5e7eb",
              callback: (v) => {
                const n = Number(v) || 0;
                const sign = n < 0 ? "−" : "";
                return sign + "৳" + Math.abs(n).toLocaleString("bn-BD");
              }
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              color: "#ffffff",
              font: { weight: "bold", size: 13 }
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  // ─── Type/Category filter render ───
  function _monthdayRenderTypeFilter() {
    const tbody = document.querySelector("#typeFilteredTable tbody");
    if (!tbody) return;

    if (!_monthdayState.type) {
      tbody.innerHTML = '<tr><td colspan="3" class="message">টাইপ নির্বাচন করুন</td></tr>';
      if (_monthdayTypeChart) { try { _monthdayTypeChart.destroy(); } catch(e){} _monthdayTypeChart = null; }
      return;
    }

    const filtered = _monthdayAllTransactions
      .filter(t => !isTransfer(t))
      .filter(t => t.type === _monthdayState.type)
      .filter(t => _monthdayState.category ? t.category === _monthdayState.category : true)
      .sort((a, b) => {
        const aT = a.timestamp?.seconds || 0;
        const bT = b.timestamp?.seconds || 0;
        if (aT && bT) return bT - aT;
        return String(b.date || '').localeCompare(String(a.date || ''));
      });

    tbody.innerHTML = '';
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="message">কোনো লেনদেন পাওয়া যায়নি</td></tr>';
      if (_monthdayTypeChart) { try { _monthdayTypeChart.destroy(); } catch(e){} _monthdayTypeChart = null; }
      return;
    }

    let totalAmount = 0;
    filtered.forEach(tx => {
      totalAmount += Number(tx.amount) || 0;
      const tr = document.createElement("tr");
      tr.classList.add(tx.type === "income" ? "income-row" : "expense-row");
      tr.innerHTML = `
        <td>${tx.date || "N/A"}</td>
        <td>${tx.category || "N/A"}</td>
        <td>${formatTaka(tx.amount)}</td>
      `;
      tbody.appendChild(tr);
    });

    const totalRow = document.createElement("tr");
    totalRow.classList.add("total-row");
    totalRow.innerHTML = `
      <td colspan="2" style="text-align:left;"><strong>মোট টাকা</strong></td>
      <td><strong>${formatTaka(totalAmount)}</strong></td>
    `;
    tbody.appendChild(totalRow);

    _monthdayDrawTypeChart(_monthdayState.type, filtered);
  }

  // ─── Type filter line chart ───
  function _monthdayDrawTypeChart(type, transactions) {
    const canvas = document.getElementById("typeCategoryChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (_monthdayTypeChart) { try { _monthdayTypeChart.destroy(); } catch(e){} _monthdayTypeChart = null; }

    // Group by date + category
    const dateCategoryMap = {};
    const categorySet = new Set();

    transactions.forEach(tx => {
      const date = tx.date || "N/A";
      const category = tx.category || "অন্যান্য";
      const amt = Number(tx.amount) || 0;

      if (!dateCategoryMap[date]) dateCategoryMap[date] = {};
      dateCategoryMap[date][category] = (dateCategoryMap[date][category] || 0) + amt;
      categorySet.add(category);
    });

    const sortedDates = Object.keys(dateCategoryMap).sort((a, b) => _parseDateSafe(a) - _parseDateSafe(b));
    const categories = Array.from(categorySet);
    const hasData = sortedDates.length > 0 && categories.length > 0;

    const greenPalette = ['#4caf50', '#22c55e', '#16a34a', '#15803d', '#166534', '#86efac', '#bbf7d0'];
    const redPalette = ['#f44336', '#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#fca5a5', '#fecaca'];
    const palette = type === "income" ? greenPalette : redPalette;

    const datasets = categories.map((cat, i) => {
      const color = palette[i % palette.length];
      const data = sortedDates.map(date => (dateCategoryMap[date][cat] || 0));
      return {
        label: cat,
        data: data,
        borderColor: color,
        backgroundColor: color + '33',
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.35,
        fill: categories.length === 1,
        borderWidth: 2.5
      };
    });

    const safeLabels = hasData ? sortedDates : ['কোনো ডাটা নেই'];
    const safeDatasets = hasData ? datasets : [{
      label: 'কোনো ডাটা নেই',
      data: [0],
      borderColor: '#9ca3af',
      backgroundColor: 'rgba(156,163,175,0.2)',
      pointRadius: 0
    }];

    _monthdayTypeChart = new Chart(ctx, {
      type: 'line',
      data: { labels: safeLabels, datasets: safeDatasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 800, easing: 'easeOutQuart' },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: hasData && categories.length <= 8,
            position: 'bottom',
            labels: {
              color: '#e5e7eb',
              font: { size: 12, weight: 'bold' },
              padding: 12,
              boxWidth: 14,
              usePointStyle: true,
              pointStyle: 'circle'
            }
          },
          tooltip: {
            enabled: hasData,
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            titleColor: '#fff',
            bodyColor: '#e5e7eb',
            borderColor: 'rgba(255,255,255,0.2)',
            borderWidth: 1,
            padding: 12,
            titleFont: { size: 14, weight: 'bold' },
            bodyFont: { size: 13 },
            callbacks: {
              title: (items) => `তারিখ: ${_convertToBanglaDate(items[0].label)}`,
              label: (context) => `${context.dataset.label}: ${formatTaka(context.parsed.y)}`,
              footer: (items) => `মোট: ${formatTaka(items.reduce((s, it) => s + (Number(it.parsed.y) || 0), 0))}`
            }
          },
          title: {
            display: true,
            text: hasData
              ? (type === "income" ? "আয়ের ক্যাটাগরি প্রবণতা" : "ব্যয়ের ক্যাটাগরি প্রবণতা")
              : "কোনো ডাটা নেই",
            font: { size: 16, weight: 'bold' },
            color: "#ffffff",
            padding: { bottom: 15 }
          },
          datalabels: { display: false }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.08)' },
            ticks: {
              color: '#e5e7eb',
              font: { size: 12 },
              maxRotation: 45,
              minRotation: 0,
              autoSkip: true,
              maxTicksLimit: 10
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.1)' },
            ticks: {
              color: '#e5e7eb',
              font: { size: 12 },
              callback: (v) => '৳' + Number(v).toLocaleString('bn-BD')
            }
          }
        }
      }
    });
  }

  // ─── Parse helpers ───
  function _parseDateSafe(dateStr) {
    if (!dateStr) return new Date(0);
    const s = String(dateStr).trim();
    if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? new Date(0) : d;
  }

  function _convertToBanglaDate(dateStr) {
    const bnNums = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    return String(dateStr).replace(/\d/g, d => bnNums[d]);
  }
}


// ─── Tab switcher ───
function showFilterTab(event, tabId) {
  document.querySelectorAll("#dateFilterTab, #typeFilterTab").forEach(t => t.style.display = 'none');
  document.querySelectorAll("#content .tab-btn").forEach(b => b.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.style.display = 'block';
  if (event && event.currentTarget) event.currentTarget.classList.add('active');
}