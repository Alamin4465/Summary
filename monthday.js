// ============================================
// monthday.js — সম্পূর্ণ
//   ✅ Custom legend-এ % এর পাশে ৳ Taka amount
//   ✅ সব ক্যাটাগরি আলাদা (কোনো "অন্যান্য" নেই)
//   ✅ Category select → Line chart (date-wise)
//   ✅ মাস ফিল্টারে transparent gap
// ============================================

let _monthdayFilterChart = null;
let _monthdayTypeChart = null;

let _monthdayCategoryUnsub = null;
let _monthdayTypeUnsub = null;
let _monthdayDateUnsubs = [];
let _monthdayMonthUnsubs = [];
let _monthdayDailySummaryUnsubs = [];
let _monthdayMonthlySummaryUnsubs = [];

let _monthdayActiveMonthFilter = null;

const _MONTHDAY_INCOME_SHADES = [
  '#4caf50', '#66bb6a', '#43a047', '#81c784',
  '#2e7d32', '#388e3c', '#a5d6a7', '#8bc34a',
];
const _MONTHDAY_EXPENSE_SHADES = [
  '#f44336', '#e53935', '#ef5350', '#e57373',
  '#d32f2f', '#ff7043', '#b71c1c', '#ff8a80',
];
const _MONTHDAY_SPECIAL_COLORS = {
  'লোন গ্রহণ':       'rgba(251, 191, 36, 0.9)',
  'লোন পরিশোধ':      'rgba(234, 88, 12, 0.9)',
  'সঞ্চয় ট্রান্সফার': 'rgba(6, 182, 212, 0.85)',
  'সঞ্চয়':           'rgba(14, 116, 144, 0.85)',
};

const _MONTHDAY_INCOME_EXTENDED = [
  '#4caf50', '#66bb6a', '#43a047', '#81c784', '#2e7d32', '#388e3c',
  '#a5d6a7', '#8bc34a', '#00bcd4', '#009688', '#26a69a', '#80cbc4',
  '#7cb342', '#cddc39', '#aed581', '#dce775',
];
const _MONTHDAY_EXPENSE_EXTENDED = [
  '#f44336', '#e53935', '#ef5350', '#e57373', '#d32f2f', '#ff7043',
  '#b71c1c', '#ff8a80', '#ff5722', '#ff9800', '#ffab91', '#e64a19',
  '#d84315', '#bf360c', '#f4511e', '#ffcc80',
];

function _monthdayBuildCategoryColorMap(categories, familyShades) {
  const map = {};
  let shadeIdx = 0;
  (categories || []).forEach(cat => {
    if (_MONTHDAY_SPECIAL_COLORS[cat]) {
      map[cat] = _MONTHDAY_SPECIAL_COLORS[cat];
    } else {
      map[cat] = familyShades[shadeIdx % familyShades.length];
      shadeIdx++;
    }
  });
  return map;
}

function _monthdayLoanPercent(taken, repaid) {
  taken = Number(taken) || 0;
  repaid = Number(repaid) || 0;
  if (taken <= 0) return repaid > 0 ? 100 : 0;
  if (repaid <= 0) return 0;
  if (repaid >= taken - 0.004) return 100;
  const raw = (repaid / taken) * 100;
  return Math.min(99, Math.max(1, Math.floor(raw)));
}

function _monthdayNextMonthStr(month) {
  const [y, m] = String(month || '').split("-").map(Number);
  if (!y || !m) return null;
  const next = new Date(y, m, 1);
  const ny = next.getFullYear();
  const nm = String(next.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

function _cleanupAllMonthdayListeners() {
  [_monthdayDateUnsubs, _monthdayMonthUnsubs, _monthdayDailySummaryUnsubs, _monthdayMonthlySummaryUnsubs]
    .forEach(arr => {
      arr.forEach(fn => { try { fn(); } catch(e){} });
      arr.length = 0;
    });
  if (_monthdayTypeUnsub)     { try { _monthdayTypeUnsub(); }     catch(e){} _monthdayTypeUnsub = null; }
  if (_monthdayCategoryUnsub) { try { _monthdayCategoryUnsub(); } catch(e){} _monthdayCategoryUnsub = null; }
}

function _cleanupDateMonthListeners() {
  [_monthdayDateUnsubs, _monthdayMonthUnsubs, _monthdayDailySummaryUnsubs, _monthdayMonthlySummaryUnsubs]
    .forEach(arr => {
      arr.forEach(fn => { try { fn(); } catch(e){} });
      arr.length = 0;
    });
}

function transactionFilter() {
  const content = document.getElementById('content');
  if (!content) return;

  if (_monthdayFilterChart) { try { _monthdayFilterChart.destroy(); } catch(e){} _monthdayFilterChart = null; }
  if (_monthdayTypeChart)   { try { _monthdayTypeChart.destroy(); }   catch(e){} _monthdayTypeChart = null; }

  _cleanupAllMonthdayListeners();
  _monthdayActiveMonthFilter = null;

  content.innerHTML = `
   <style>
     #monthlySummary {
       border-collapse: collapse;
       table-layout: fixed;
     }
     #monthlySummary td,
     #monthlySummary th {
       vertical-align: middle;
       overflow: hidden;
       text-overflow: ellipsis;
     }
     #monthlySummary .summary-amount {
       white-space: nowrap;
       text-align: right;
       vertical-align: middle;
     }
     #monthlySummary .summary-date-cell {
       white-space: normal;
       vertical-align: middle;
       text-align: center;
       padding: 6px 4px;
       line-height: 1.4;
       word-break: break-word;
     }

     #filteredTable tr.date-spacer td {
       height: 18px;
       padding: 0 !important;
       border: none !important;
       background: transparent !important;
     }

     #typeFilteredTable {
       width: 100%;
       border-collapse: collapse;
     }
     #typeFilteredTable thead th {
       text-align: left;
       padding: 8px 10px;
     }
     #typeFilteredTable tbody td {
       padding: 8px 10px;
       vertical-align: middle;
     }
     #typeFilteredTable .amount-cell {
       font-weight: bold;
       text-align: right;
       white-space: nowrap;
     }

     #typeCategoryLegend::-webkit-scrollbar { width: 6px; }
     #typeCategoryLegend::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); border-radius: 3px; }
     #typeCategoryLegend::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.25); border-radius: 3px; }
     #typeCategoryLegend::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.4); }
   </style>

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
        <tbody></tbody>
      </table>

      <table id="monthlySummary" class="transaction-table"></table>
    </div>

    <div class="chart-container" style="height: 400px; margin-top: 20px;">
      <canvas id="filterCategoryChart"></canvas>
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
          <tr>
            <td colspan="3" class="message">টাইপ নির্বাচন করুন</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="chart-container" style="height: auto; min-height: 520px; margin-top: 20px; background: var(--glass-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid var(--glass-border); border-radius: 14px; padding: 15px; display: flex; flex-direction: column;">
      <div style="flex: 1; min-height: 280px; position: relative;">
        <canvas id="typeCategoryChart"></canvas>
      </div>
      <div id="typeCategoryLegend" style="max-height: 220px; overflow-y: auto; margin-top: 12px; padding-right: 4px;"></div>
    </div>
  </div>
</div>
`;

  const db = firebase.firestore();

  function formatTaka(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return "৳০";
    const abs = Math.abs(num);
    const sign = num < 0 ? "−" : "";
    const formatted = abs.toLocaleString("bn-BD", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
    return sign + "৳" + formatted;
  }

  function formatBanglaPercent(value) {
    const banglaDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    const num = Number(value);
    if (!Number.isFinite(num)) return '০%';
    let str = num.toFixed(1) + '%';
    return str.replace(/\d/g, d => banglaDigits[d]);
  }

  function formatDateBn(dateStr) {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString("bn-BD", {
        year: "numeric", month: "long", day: "numeric"
      });
    } catch (e) { return String(dateStr); }
  }

  function formatShortDateBn(dateStr) {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString("bn-BD", {
        month: "short", day: "numeric"
      });
    } catch (e) { return String(dateStr); }
  }

  function isTransfer(data) {
    return data.type === "transfer" || data.category === "ওয়ালেট ট্রান্সফার";
  }

  const dateFilter = document.getElementById("dateFilter");
  const monthFilter = document.getElementById("monthFilter");
  const resetBtn = document.getElementById("resetFilterBtn");
  const filteredTable = document.querySelector("#filteredTable tbody");
  const summaryEl = document.getElementById("monthlySummary");

  resetBtn?.addEventListener("click", () => {
    if (dateFilter) dateFilter.value = "";
    if (monthFilter) monthFilter.value = "";
    _monthdayActiveMonthFilter = null;
    _cleanupDateMonthListeners();
    if (filteredTable) filteredTable.innerHTML = "<tr><td colspan='4' class='message'>ফিল্টার প্রয়োগ করুন</td></tr>";
    if (summaryEl) {
      summaryEl.innerHTML = '';
      summaryEl.style.display = "none";
    }
    if (_monthdayFilterChart) { try { _monthdayFilterChart.destroy(); } catch (e) {} _monthdayFilterChart = null; }
    loadFilteredTransactionsAndDrawChart();
  });

  dateFilter?.addEventListener("change", () => {
    if (monthFilter) monthFilter.value = "";
    _cleanupDateMonthListeners();
    _monthdayActiveMonthFilter = null;

    const date = dateFilter.value;
    const user = firebase.auth().currentUser;
    if (user && date) {
      filterByDate(user.uid, date);
      calculateDailySummary(user.uid, date);
    }
    loadFilteredTransactionsAndDrawChart();
  });

  monthFilter?.addEventListener("change", () => {
    if (dateFilter) dateFilter.value = "";
    _cleanupDateMonthListeners();

    const month = monthFilter.value;
    const user = firebase.auth().currentUser;
    if (user && month) {
      _monthdayActiveMonthFilter = month;
      filterByMonth(user.uid, month);
      calculateMonthlySummary(user.uid, month);
    } else {
      _monthdayActiveMonthFilter = null;
    }
    loadFilteredTransactionsAndDrawChart();
  });

  initTypeFilter();

  function initTypeFilter() {
    const typeSelector = document.getElementById("typeSelector");
    const categorySelector = document.getElementById("categorySelector");
    if (!typeSelector || !categorySelector) return;

    function loadCategories(type) {
      if (!type) return;
      if (_monthdayCategoryUnsub) {
        try { _monthdayCategoryUnsub(); } catch(e) {}
        _monthdayCategoryUnsub = null;
      }

      if (!currentUser) {
        console.warn("লগইন নেই");
        return;
      }

      _monthdayCategoryUnsub = db.collection("users").doc(currentUser.uid)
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

          loadFilteredTransactionsAndDrawChart();
        }, err => console.error("ক্যাটাগরি লোডে সমস্যা:", err.message));
    }

    typeSelector.addEventListener("change", () => {
      const selectedType = typeSelector.value;
      if (selectedType) {
        categorySelector.value = "";
        loadCategories(selectedType);
      } else {
        categorySelector.innerHTML = '<option value="">প্রথমে টাইপ নির্বাচন করুন</option>';
        categorySelector.disabled = true;
      }
      loadFilteredTransactionsAndDrawChart();
    });

    categorySelector.addEventListener("change", loadFilteredTransactionsAndDrawChart);

    categorySelector.innerHTML = '<option value="">প্রথমে টাইপ নির্বাচন করুন</option>';
    categorySelector.disabled = true;
    loadFilteredTransactionsAndDrawChart();
  }

  function loadFilteredTransactionsAndDrawChart() {
    const typeSelector = document.getElementById("typeSelector");
    const categorySelector = document.getElementById("categorySelector");
    const tbody = document.querySelector("#typeFilteredTable tbody");
    if (!typeSelector || !categorySelector || !tbody) return;

    if (_monthdayTypeUnsub) {
      try { _monthdayTypeUnsub(); } catch(e) {}
      _monthdayTypeUnsub = null;
    }

    const selectedType = typeSelector.value;
    const selectedCategory = categorySelector.value;

    tbody.innerHTML = '<tr><td colspan="3" class="message">লোড হচ্ছে...</td></tr>';

    if (!currentUser) {
      tbody.innerHTML = '<tr><td colspan="3" class="error">অনুগ্রহ করে লগইন করুন</td></tr>';
      clearTypeChart();
      return;
    }

    if (!selectedType) {
      tbody.innerHTML = '<tr><td colspan="3" class="message">টাইপ নির্বাচন করুন</td></tr>';
      clearTypeChart();
      return;
    }

    let query = db.collection("users").doc(currentUser.uid)
      .collection("transactions")
      .where("type", "==", selectedType);

    if (selectedCategory) {
      query = query.where("category", "==", selectedCategory);
    }

    _monthdayTypeUnsub = query.onSnapshot(snapshot => {
      let transactions = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(tx => !isTransfer(tx));

      const activeMonth = _monthdayActiveMonthFilter;
      if (activeMonth) {
        const nextMonth = _monthdayNextMonthStr(activeMonth);
        if (nextMonth) {
          transactions = transactions.filter(tx => {
            const d = tx.date || '';
            return d >= activeMonth + "-01" && d < nextMonth + "-01";
          });
        }
      }

      const dateMap = {};
      transactions.forEach(tx => {
        const date = tx.date || "অজানা";
        const cat = tx.category || "অন্যান্য";
        const amt = Number(tx.amount) || 0;
        if (!dateMap[date]) dateMap[date] = {};
        dateMap[date][cat] = (dateMap[date][cat] || 0) + amt;
      });

      const dates = Object.keys(dateMap).sort((a, b) => parseDateSafe(a) - parseDateSafe(b));

      tbody.innerHTML = "";

      if (dates.length === 0) {
        const msg = activeMonth
          ? 'এই মাসে কোনো লেনদেন পাওয়া যায়নি'
          : 'কোনো লেনদেন পাওয়া যায়নি';
        tbody.innerHTML = `<tr><td colspan="3" class="message">${msg}</td></tr>`;
        clearTypeChart();
        return;
      }

      let grandTotal = 0;

      dates.forEach(date => {
        const cats = Object.entries(dateMap[date]).sort((a, b) => b[1] - a[1]);
        const dateLabel = formatDateBn(date);

        cats.forEach(([cat, amt], idx) => {
          grandTotal += amt;

          const tr = document.createElement("tr");
          tr.classList.add(selectedType === "income" ? "income-row" : "expense-row");
          if (cat === "লোন গ্রহণ") tr.classList.add("loan-taken");
          else if (cat === "লোন পরিশোধ") tr.classList.add("loan-repaid");

          const dateCell = idx === 0
            ? `<td rowspan="${cats.length}" style="
                 vertical-align: middle;
                 text-align: center;
                 font-weight: 700;
                 padding: 10px 8px;
                 line-height: 1.5;
                 word-break: break-word;
                 min-width: 110px;
                 background-color: rgba(255, 255, 255, 0.06);
                 border-right: 1px solid rgba(255, 255, 255, 0.15);
               ">${dateLabel}</td>`
            : "";

          tr.innerHTML = `
            ${dateCell}
            <td>${cat}</td>
            <td class="amount-cell">${formatTaka(amt)}</td>
          `;
          tbody.appendChild(tr);
        });
      });

      const totalRow = document.createElement("tr");
      totalRow.classList.add("total-row");
      totalRow.style.background = "rgba(255,255,255,0.12)";
      totalRow.innerHTML = `
        <td colspan="2" style="text-align:left;"><strong>মোট টাকা</strong></td>
        <td class="amount-cell"><strong>${formatTaka(grandTotal)}</strong></td>
      `;
      tbody.appendChild(totalRow);

      drawTypeCategoryChart(selectedType, transactions, selectedCategory);

    }, error => {
      console.error("Firestore Error:", error);
      if (error.code === 'failed-precondition') {
        tbody.innerHTML = `<tr><td colspan="3" class="error">
          এই ফিল্টারের জন্য Firestore composite index প্রয়োজন।<br>
          Console-এর লিংকে ক্লিক করে index তৈরি করুন, তারপর রিফ্রেশ করুন।
        </td></tr>`;
      } else {
        tbody.innerHTML = `<tr><td colspan="3" class="error">ডেটা লোডে সমস্যা: ${error.code || error.message}</td></tr>`;
      }
      clearTypeChart();
    });
  }

  function drawTypeCategoryChart(type, transactions, selectedCategory) {
    if (selectedCategory) {
      clearTypeLegend();
      drawTypeCategoryLineChart(type, transactions, selectedCategory);
    } else {
      drawTypeCategoryDoughnut(type, transactions);
    }
  }

  function clearTypeLegend() {
    const legendEl = document.getElementById('typeCategoryLegend');
    if (legendEl) legendEl.innerHTML = '';
  }

  // ============================================
  // ✅ Custom HTML Legend — % + ৳ Taka
  // ============================================
  function renderCustomLegend(cats, values, colors, total) {
    const legendEl = document.getElementById('typeCategoryLegend');
    if (!legendEl) return;

    if (!cats.length || total <= 0) {
      legendEl.innerHTML = '';
      return;
    }

    const banglaDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];

    let html = '';
    cats.forEach((cat, i) => {
      const val = values[i];
      const pct = total > 0 ? (val / total) * 100 : 0;
      const pctStr = pct.toFixed(1).replace(/\d/g, d => banglaDigits[d]);
      const amtStr = formatTaka(val);

      html += `
        <div style="
          display: flex; flex-direction: column; gap: 3px;
          padding: 6px 8px;
          background: rgba(255,255,255,0.06);
          border-radius: 6px;
          color: #ffffff;
          min-width: 0;
        " title="${cat} — ${amtStr} (${pctStr}%)">
          <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
            <span style="
              width: 10px; height: 10px; border-radius: 50%;
              background: ${colors[i]};
              flex-shrink: 0;
              box-shadow: 0 0 0 1px rgba(255,255,255,0.4);
            "></span>
            <span style="
              flex: 1;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              font-weight: 600;
              font-size: 11px;
            ">${cat}</span>
          </div>
          <div style="
            display: flex; justify-content: space-between;
            align-items: baseline; gap: 6px;
            padding-left: 16px;
          ">
            <span style="
              font-weight: 800; font-size: 11px;
              color: #ffffff;
              white-space: nowrap;
            ">${pctStr}%</span>
            <span style="
              font-weight: 700; font-size: 10px;
              color: #cbd5e1;
              white-space: nowrap;
            ">${amtStr}</span>
          </div>
        </div>
      `;
    });

    legendEl.innerHTML = `
      <div style="
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: 6px;
      ">
        ${html}
      </div>
    `;
  }

  function drawTypeCategoryLineChart(type, transactions, selectedCategory) {
    const canvas = document.getElementById("typeCategoryChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (_monthdayTypeChart) {
      try { _monthdayTypeChart.destroy(); } catch (e) {}
      _monthdayTypeChart = null;
    }

    const dateMap = {};
    (transactions || []).forEach(tx => {
      const date = tx.date || 'অজানা';
      dateMap[date] = (dateMap[date] || 0) + (Number(tx.amount) || 0);
    });

    const sortedDates = Object.keys(dateMap).sort((a, b) => parseDateSafe(a) - parseDateSafe(b));
    const values = sortedDates.map(d => dateMap[d]);
    const hasData = sortedDates.length > 0;

    const color = type === 'income' ? '#4caf50' : '#f44336';
    const bgColor = type === 'income' ? 'rgba(76, 175, 80, 0.18)' : 'rgba(244, 67, 54, 0.18)';
    const dateLabels = sortedDates.map(d => formatShortDateBn(d));

    let dateRange = '';
    if (sortedDates.length === 1) {
      dateRange = formatDateBn(sortedDates[0]);
    } else if (sortedDates.length > 1) {
      dateRange = `${formatDateBn(sortedDates[0])} — ${formatDateBn(sortedDates[sortedDates.length - 1])}`;
    }
    const title = `${selectedCategory} — ${dateRange}`;

    const safeLabels = hasData ? dateLabels : ['কোনো ডাটা নেই'];
    const safeValues = hasData ? values : [0];

    _monthdayTypeChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: safeLabels,
        datasets: [{
          label: selectedCategory,
          data: safeValues,
          borderColor: color,
          backgroundColor: bgColor,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: color,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7,
          borderWidth: 2.5,
          hidden: !hasData
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 8, bottom: 6, left: 6, right: 6 } },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          title: {
            display: hasData,
            text: title,
            color: '#ffffff',
            font: { size: 13, weight: 'bold', family: 'SolaimanLipi, sans-serif' },
            padding: { bottom: 10, top: 2 }
          },
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            backgroundColor: 'rgba(0,0,0,0.85)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: 'rgba(255,255,255,0.2)',
            borderWidth: 1,
            padding: 10,
            titleFont: { size: 12, weight: 'bold' },
            bodyFont: { size: 12 },
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex;
                if (idx === undefined) return '';
                return formatDateBn(sortedDates[idx]);
              },
              label: (item) => {
                const v = Number(item.raw) || 0;
                return `${selectedCategory}: ${formatTaka(v)}`;
              }
            }
          },
          datalabels: {
            display: (c) => hasData && safeValues.length <= 15,
            color: '#ffffff',
            textStrokeColor: 'rgba(0,0,0,0.7)',
            textStrokeWidth: 2,
            font: { weight: 'bold', size: 10 },
            anchor: 'end',
            align: 'top',
            offset: 4,
            formatter: (value) => {
              const v = Number(value) || 0;
              return '৳' + v.toLocaleString('bn-BD', { maximumFractionDigits: 0 });
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.08)' },
            ticks: {
              color: '#e5e7eb',
              font: { size: 11 },
              maxRotation: 45,
              minRotation: 0,
              autoSkip: true,
              maxTicksLimit: 10
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.12)' },
            ticks: {
              color: '#e5e7eb',
              font: { size: 11 },
              callback: (v) => {
                const n = Number(v) || 0;
                return '৳' + Math.abs(n).toLocaleString('bn-BD');
              }
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  function drawTypeCategoryDoughnut(type, transactions) {
    const canvas = document.getElementById("typeCategoryChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (_monthdayTypeChart) {
      try { _monthdayTypeChart.destroy(); } catch (e) {}
      _monthdayTypeChart = null;
    }

    const categoryTotals = {};
    (transactions || []).forEach(tx => {
      const cat = tx.category || "অন্যান্য";
      const amt = Number(tx.amount) || 0;
      categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
    });

    const cats = Object.keys(categoryTotals).sort((a, b) => categoryTotals[b] - categoryTotals[a]);
    const values = cats.map(c => categoryTotals[c]);
    const total = values.reduce((s, v) => s + v, 0);

    const palette = type === "income" ? _MONTHDAY_INCOME_EXTENDED : _MONTHDAY_EXPENSE_EXTENDED;
    const colors = cats.map((c, i) => {
      if (_MONTHDAY_SPECIAL_COLORS[c]) return _MONTHDAY_SPECIAL_COLORS[c];
      return palette[i % palette.length];
    });

    const hasData = cats.length > 0 && total > 0;

    const allDates = (transactions || [])
      .map(tx => tx.date)
      .filter(d => d)
      .sort((a, b) => parseDateSafe(a) - parseDateSafe(b));

    let dateRangeText = '';
    if (allDates.length > 0) {
      const first = allDates[0];
      const last = allDates[allDates.length - 1];
      if (first === last) {
        dateRangeText = `তারিখ: ${formatDateBn(first)}`;
      } else {
        dateRangeText = `তারিখ: ${formatDateBn(first)} — ${formatDateBn(last)}`;
      }
    }

    const banglaDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];

    const centerTextPlugin = {
      id: 'centerText',
      afterDraw(chart) {
        const area = chart.chartArea;
        if (!area) return;
        const c = chart.ctx;
        const cx = (area.left + area.right) / 2;
        const cy = (area.top + area.bottom) / 2;
        const R = Math.min(area.right - area.left, area.bottom - area.top) / 2;
        const holeR = R * 0.55;
        if (holeR < 18) return;

        const labelText = type === "income" ? "মোট আয়" : "মোট ব্যয়";
        const valueText = formatTaka(total);
        const maxW = holeR * 1.7;
        const fontFamily = 'SolaimanLipi, sans-serif';

        let valueSize = Math.min(22, holeR * 0.42);
        c.save();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowBlur = 8;
        c.fillStyle = '#ffffff';

        while (valueSize > 9) {
          c.font = `800 ${valueSize}px ${fontFamily}`;
          if (c.measureText(valueText).width <= maxW) break;
          valueSize -= 1;
        }

        let labelSize = Math.max(8, Math.min(11, holeR * 0.2));
        c.font = `700 ${labelSize}px ${fontFamily}`;
        c.globalAlpha = 0.9;
        c.fillText(labelText, cx, cy - valueSize * 0.72);

        c.globalAlpha = 1;
        c.font = `800 ${valueSize}px ${fontFamily}`;
        c.fillText(valueText, cx, cy + labelSize * 0.65);
        c.restore();
      }
    };

    _monthdayTypeChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasData ? cats : ['কোনো ডাটা নেই'],
        datasets: [{
          data: hasData ? values : [1],
          backgroundColor: hasData ? colors : ['rgba(255,255,255,0.12)'],
          borderColor: '#ffffff',
          borderWidth: hasData ? 2 : 0,
          hoverOffset: hasData ? 6 : 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '55%',
        layout: { padding: { top: 8, bottom: 8, left: 8, right: 8 } },
        plugins: {
          title: {
            display: hasData && dateRangeText !== '',
            text: dateRangeText,
            color: '#ffffff',
            font: { size: 13, weight: 'bold', family: 'SolaimanLipi, sans-serif' },
            padding: { bottom: 12, top: 2 }
          },
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            backgroundColor: 'rgba(0,0,0,0.9)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: 'rgba(255,255,255,0.25)',
            borderWidth: 1,
            padding: 12,
            titleFont: { size: 13, weight: 'bold' },
            bodyFont: { size: 12 },
            callbacks: {
              title: (items) => items[0]?.label || '',
              label: (item) => {
                const v = Number(item.raw) || 0;
                const pct = total > 0 ? (v / total) * 100 : 0;
                const pctStr = pct.toFixed(1).replace(/\d/g, d => banglaDigits[d]);
                return `${formatTaka(v)} (${pctStr}%)`;
              }
            }
          },
          datalabels: {
            display: (c) => {
              if (!hasData) return false;
              const v = Number(c.dataset.data[c.dataIndex]) || 0;
              return total > 0 && (v / total) >= 0.08;
            },
            color: '#ffffff',
            textStrokeColor: 'rgba(0,0,0,0.8)',
            textStrokeWidth: 2.5,
            font: { weight: 'bold', size: 10, family: 'SolaimanLipi, sans-serif' },
            textAlign: 'center',
            anchor: 'center',
            align: 'center',
            formatter: (value, c) => {
              const pct = total > 0 ? (value / total) * 100 : 0;
              const pctText = Math.round(pct).toString().replace(/\d/g, d => banglaDigits[d]) + '%';
              if (pct >= 15) {
                let catName = c.chart.data.labels[c.dataIndex] || '';
                if (catName.length > 10) catName = catName.slice(0, 9) + '…';
                return `${catName}\n${pctText}`;
              }
              return pctText;
            }
          }
        }
      },
      plugins: [ChartDataLabels, centerTextPlugin]
    });

    renderCustomLegend(cats, values, colors, total);
  }

  function parseDateSafe(dateStr) {
    if (!dateStr) return new Date(0);
    const s = String(dateStr).trim();
    if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) return d;
    }
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (m) {
      let day = parseInt(m[1], 10);
      let month = parseInt(m[2], 10);
      let year = parseInt(m[3], 10);
      if (year < 100) year += 2000;
      const d = new Date(year, month - 1, day);
      if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? new Date(0) : d;
  }

  function convertToBanglaDate(dateStr) {
    const bnNums = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    return String(dateStr).replace(/\d/g, d => bnNums[d]);
  }

  function clearTypeChart() {
    if (_monthdayTypeChart) {
      try { _monthdayTypeChart.destroy(); } catch (e) {}
      _monthdayTypeChart = null;
    }
    clearTypeLegend();
  }

  function filterByDate(userId, date) {
    const tbody = document.querySelector("#filteredTable tbody");
    if (!tbody) return;

    _monthdayDateUnsubs.forEach(fn => { try { fn(); } catch(e){} });
    _monthdayDateUnsubs.length = 0;

    tbody.innerHTML = "<tr><td colspan='4' class='message'>লোড হচ্ছে...</td></tr>";

    const unsub = db.collection("users").doc(userId)
      .collection("transactions")
      .where("date", "==", date)
      .onSnapshot(snapshot => {
        const categoryTotals = {};

        snapshot.forEach(doc => {
          const data = doc.data();
          if (isTransfer(data)) return;
          const cat = data.category || "অন্যান্য";
          const amt = Number(data.amount) || 0;
          if (!categoryTotals[cat]) categoryTotals[cat] = { income: 0, expense: 0 };
          if (data.type === "income") categoryTotals[cat].income += amt;
          else if (data.type === "expense") categoryTotals[cat].expense += amt;
        });

        const entries = Object.entries(categoryTotals);
        if (entries.length === 0) {
          tbody.innerHTML = "<tr><td colspan='4' class='message'>এই তারিখে কোনো লেনদেন নেই</td></tr>";
          return;
        }

        tbody.innerHTML = "";
        let grandIncome = 0, grandExpense = 0;

        const dateLabel = formatDateBn(date);
        const rowspan = entries.length + 1;

        entries
          .sort((a, b) => (b[1].income + b[1].expense) - (a[1].income + a[1].expense))
          .forEach(([cat, totals], catIdx) => {
            grandIncome += totals.income;
            grandExpense += totals.expense;

            const row = document.createElement("tr");
            if (totals.income > 0 && totals.expense === 0) row.classList.add("income-row");
            else if (totals.expense > 0 && totals.income === 0) row.classList.add("expense-row");
            if (cat === "লোন গ্রহণ") row.classList.add("loan-taken");
            else if (cat === "লোন পরিশোধ") row.classList.add("loan-repaid");

            const dateCell = catIdx === 0
              ? `<td rowspan="${rowspan}" style="vertical-align:middle; text-align:center; font-weight:700;">${dateLabel}</td>`
              : "";

            row.innerHTML = `
              ${dateCell}
              <td>${cat}</td>
              <td>${totals.income > 0 ? formatTaka(totals.income) : ""}</td>
              <td>${totals.expense > 0 ? formatTaka(totals.expense) : ""}</td>
            `;
            tbody.appendChild(row);
          });

        const totalRow = document.createElement("tr");
        totalRow.classList.add("total-row");
        totalRow.innerHTML = `
          <td style="text-align:left;"><strong>মোট</strong></td>
          <td><strong>${formatTaka(grandIncome)}</strong></td>
          <td><strong>${formatTaka(grandExpense)}</strong></td>
        `;
        tbody.appendChild(totalRow);
      }, err => {
        console.error("filterByDate error:", err);
        if (err.code === 'failed-precondition') {
          tbody.innerHTML = `<tr><td colspan='4' class='message'>Firestore index প্রয়োজন — Console দেখুন</td></tr>`;
        } else {
          tbody.innerHTML = `<tr><td colspan='4' class='message'>লোডে সমস্যা: ${err.code || err.message}</td></tr>`;
        }
      });

    _monthdayDateUnsubs.push(unsub);
  }

  function filterByMonth(userId, month) {
    const tbody = document.querySelector("#filteredTable tbody");
    if (!tbody) return;

    _monthdayMonthUnsubs.forEach(fn => { try { fn(); } catch(e){} });
    _monthdayMonthUnsubs.length = 0;

    tbody.innerHTML = "<tr><td colspan='4' class='message'>লোড হচ্ছে...</td></tr>";

    const monthPrefix = month;
    const nextMonth = _monthdayNextMonthStr(month);

    if (!nextMonth) {
      tbody.innerHTML = "<tr><td colspan='4' class='message'>ভুল মাস ফরম্যাট</td></tr>";
      return;
    }

    const unsub = db.collection("users").doc(userId)
      .collection("transactions")
      .where("date", ">=", monthPrefix + "-01")
      .where("date", "<", nextMonth + "-01")
      .onSnapshot(snapshot => {
        const dateMap = {};

        snapshot.forEach(doc => {
          const data = doc.data();
          if (isTransfer(data)) return;
          const date = data.date || "অজানা";
          const cat = data.category || "অন্যান্য";
          const amt = Number(data.amount) || 0;
          if (!dateMap[date]) dateMap[date] = {};
          if (!dateMap[date][cat]) dateMap[date][cat] = { income: 0, expense: 0 };
          if (data.type === "income") dateMap[date][cat].income += amt;
          else if (data.type === "expense") dateMap[date][cat].expense += amt;
        });

        const dates = Object.keys(dateMap).sort((a, b) => parseDateSafe(a) - parseDateSafe(b));

        if (dates.length === 0) {
          tbody.innerHTML = "<tr><td colspan='4' class='message'>এই মাসে কোনো লেনদেন নেই</td></tr>";
          return;
        }

        tbody.innerHTML = "";
        let grandIncome = 0, grandExpense = 0;

        dates.forEach((date, dateIdx) => {
          if (dateIdx > 0) {
            const spacer = document.createElement("tr");
            spacer.classList.add("date-spacer");
            spacer.innerHTML = `<td colspan="4" style="height:18px; padding:0 !important; border:none !important; background:transparent !important;"></td>`;
            tbody.appendChild(spacer);
          }

          const cats = Object.entries(dateMap[date]).sort(
            (a, b) => (b[1].income + b[1].expense) - (a[1].income + a[1].expense)
          );

          const dateLabel = formatDateBn(date);
          const rowspan = cats.length + 1;

          let dayIncome = 0, dayExpense = 0;

          cats.forEach(([cat, totals], catIdx) => {
            dayIncome += totals.income;
            dayExpense += totals.expense;
            grandIncome += totals.income;
            grandExpense += totals.expense;

            const row = document.createElement("tr");
            if (totals.income > 0 && totals.expense === 0) row.classList.add("income-row");
            else if (totals.expense > 0 && totals.income === 0) row.classList.add("expense-row");
            if (cat === "লোন গ্রহণ") row.classList.add("loan-taken");
            else if (cat === "লোন পরিশোধ") row.classList.add("loan-repaid");

            const dateCell = catIdx === 0
              ? `<td rowspan="${rowspan}" style="vertical-align:middle; text-align:center; font-weight:700;">${dateLabel}</td>`
              : "";

            row.innerHTML = `
              ${dateCell}
              <td>${cat}</td>
              <td>${totals.income > 0 ? formatTaka(totals.income) : ""}</td>
              <td>${totals.expense > 0 ? formatTaka(totals.expense) : ""}</td>
            `;
            tbody.appendChild(row);
          });

          const dayTotalRow = document.createElement("tr");
          dayTotalRow.classList.add("total-row");
          dayTotalRow.style.background = "rgba(255,255,255,0.05)";
          dayTotalRow.innerHTML = `
            <td style="text-align:left; font-style:italic;"><strong>মোট</strong></td>
            <td><strong>${formatTaka(dayIncome)}</strong></td>
            <td><strong>${formatTaka(dayExpense)}</strong></td>
          `;
          tbody.appendChild(dayTotalRow);
        });

        const grandTotalRow = document.createElement("tr");
        grandTotalRow.classList.add("total-row");
        grandTotalRow.style.background = "rgba(255,255,255,0.12)";
        grandTotalRow.innerHTML = `
          <td colspan="2" style="text-align:left;"><strong>মাসের মোট</strong></td>
          <td><strong>${formatTaka(grandIncome)}</strong></td>
          <td><strong>${formatTaka(grandExpense)}</strong></td>
        `;
        tbody.appendChild(grandTotalRow);
      }, err => {
        console.error("filterByMonth error:", err);
        if (err.code === 'failed-precondition') {
          tbody.innerHTML = `<tr><td colspan='4' class='message'>Firestore index প্রয়োজন — Console দেখুন</td></tr>`;
        } else {
          tbody.innerHTML = `<tr><td colspan='4' class='message'>লোডে সমস্যা: ${err.code || err.message}</td></tr>`;
        }
      });

    _monthdayMonthUnsubs.push(unsub);
  }

  function calculateDailySummary(userId, date) {
    _monthdayDailySummaryUnsubs.forEach(fn => { try { fn(); } catch(e){} });
    _monthdayDailySummaryUnsubs.length = 0;

    const ref = db.collection("users").doc(userId).collection("transactions");

    const unsub = ref.where("date", "<=", date).onSnapshot(snapshot => {
      let income = 0, expense = 0, prevBalance = 0;
      const incomeByCategory = {};
      const expenseByCategory = {};

      snapshot.forEach(doc => {
        const d = doc.data();
        if (isTransfer(d)) return;
        const amt = Number(d.amount) || 0;
        const cat = d.category || "অন্যান্য";
        if (d.date === date) {
          if (d.type === "income") {
            income += amt;
            incomeByCategory[cat] = (incomeByCategory[cat] || 0) + amt;
          } else if (d.type === "expense") {
            expense += amt;
            expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
          }
        } else {
          if (d.type === "income") prevBalance += amt;
          else if (d.type === "expense") prevBalance -= amt;
        }
      });

      const daytotal = income - expense;
      const total = prevBalance + income - expense;
      const dateLabel = (() => {
        try {
          return new Date(date).toLocaleDateString("bn-BD", {
            year: "numeric", month: "short", day: "numeric"
          });
        } catch (e) { return date; }
      })();

      const summaryTable = document.getElementById("monthlySummary");
      if (!summaryTable) return;

      summaryTable.style.display = "table";
      summaryTable.innerHTML = `
        <colgroup>
          <col style="width: 18%">
          <col style="width: 22%">
          <col style="width: 20%">
          <col style="width: 20%">
          <col style="width: 20%">
        </colgroup>
        <thead>
          <tr>
            <th>তারিখ</th>
            <th>বিবরণ</th>
            <th>আয় টাকা</th>
            <th>ব্যয় টাকা</th>
            <th>টাকা</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td rowspan="4" class="summary-date-cell">${dateLabel}</td>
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
            <td class="summary-amount">${formatTaka(daytotal)}</td>
          </tr>
          <tr class="summary-total-row">
            <td colspan="3">মোট</td>
            <td class="summary-amount">${formatTaka(total)}</td>
          </tr>
        </tbody>
      `;
      drawFilterCategoryDoughnut(incomeByCategory, expenseByCategory);
    }, err => {
      console.error("calculateDailySummary error:", err);
      const summaryTable = document.getElementById("monthlySummary");
      if (summaryTable) {
        summaryTable.style.display = "table";
        summaryTable.innerHTML = `<tr><td colspan="5" class="message">ডেটা লোডে সমস্যা: ${err.code || err.message}</td></tr>`;
      }
    });

    _monthdayDailySummaryUnsubs.push(unsub);
  }

  function calculateMonthlySummary(userId, month) {
    const [year, mon] = month.split("-").map(Number);
    if (!year || !mon) return;

    _monthdayMonthlySummaryUnsubs.forEach(fn => { try { fn(); } catch(e){} });
    _monthdayMonthlySummaryUnsubs.length = 0;

    const monthPrefix = month;
    const nextMonth = _monthdayNextMonthStr(month);

    const ref = db.collection("users").doc(userId).collection("transactions");

    const unsub = ref.where("date", "<", nextMonth + "-01").onSnapshot(snapshot => {
      let income = 0, expense = 0, prevBalance = 0;
      const incomeByCategory = {};
      const expenseByCategory = {};

      snapshot.forEach(doc => {
        const d = doc.data();
        if (isTransfer(d)) return;
        const amt = Number(d.amount) || 0;
        const cat = d.category || "অন্যান্য";
        if (d.date >= monthPrefix + "-01") {
          if (d.type === "income") {
            income += amt;
            incomeByCategory[cat] = (incomeByCategory[cat] || 0) + amt;
          } else if (d.type === "expense") {
            expense += amt;
            expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
          }
        } else {
          if (d.type === "income") prevBalance += amt;
          else if (d.type === "expense") prevBalance -= amt;
        }
      });

      const monthtotal = income - expense;
      const total = prevBalance + income - expense;
      const monthLabel = (() => {
        try {
          return new Date(year, mon - 1, 1).toLocaleString("bn-BD", {
            year: 'numeric', month: 'long'
          });
        } catch (e) { return month; }
      })();

      const summaryTable = document.getElementById("monthlySummary");
      if (!summaryTable) return;

      summaryTable.style.display = "table";
      summaryTable.innerHTML = `
        <colgroup>
          <col style="width: 18%">
          <col style="width: 22%">
          <col style="width: 20%">
          <col style="width: 20%">
          <col style="width: 20%">
        </colgroup>
        <thead>
          <tr>
            <th>মাস</th>
            <th>বিবরণ</th>
            <th>আয় টাকা</th>
            <th>ব্যয় টাকা</th>
            <th>টাকা</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td rowspan="4" class="summary-date-cell">${monthLabel}</td>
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
            <td class="summary-amount">${formatTaka(monthtotal)}</td>
          </tr>
          <tr class="summary-total-row">
            <td colspan="3">মোট</td>
            <td class="summary-amount">${formatTaka(total)}</td>
          </tr>
        </tbody>
      `;
      drawFilterCategoryDoughnut(incomeByCategory, expenseByCategory);
    }, err => {
      console.error("calculateMonthlySummary error:", err);
      const summaryTable = document.getElementById("monthlySummary");
      if (summaryTable) {
        summaryTable.style.display = "table";
        summaryTable.innerHTML = `<tr><td colspan="5" class="message">ডেটা লোডে সমস্যা: ${err.code || err.message}</td></tr>`;
      }
    });

    _monthdayMonthlySummaryUnsubs.push(unsub);
  }

  function drawFilterCategoryDoughnut(incomeData, expenseData) {
    const canvas = document.getElementById("filterCategoryChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (_monthdayFilterChart) {
      try { _monthdayFilterChart.destroy(); } catch (e) {}
      _monthdayFilterChart = null;
    }

    incomeData = incomeData || {};
    expenseData = expenseData || {};

    const loanTaken = Number(incomeData['লোন গ্রহণ']) || 0;
    const loanRepaid = Number(expenseData['লোন পরিশোধ']) || 0;

    const pureIncomeCats = Object.keys(incomeData).filter(c => c !== 'লোন গ্রহণ' && incomeData[c] > 0);
    const pureExpenseCats = Object.keys(expenseData).filter(c => c !== 'লোন পরিশোধ' && expenseData[c] > 0);
    const pureIncomeValues = pureIncomeCats.map(c => incomeData[c]);
    const pureExpenseValues = pureExpenseCats.map(c => expenseData[c]);

    const totalIncomeAll = pureIncomeValues.reduce((s, v) => s + v, 0) + loanTaken;
    const totalExpenseAll = pureExpenseValues.reduce((s, v) => s + v, 0) + loanRepaid;
    const netBalance = totalIncomeAll - totalExpenseAll;

    const incomeColorMap = _monthdayBuildCategoryColorMap(pureIncomeCats, _MONTHDAY_INCOME_SHADES);
    const expenseColorMap = _monthdayBuildCategoryColorMap(pureExpenseCats, _MONTHDAY_EXPENSE_SHADES);

    let repaidPart = 0, remainingPart = 0;
    if (loanTaken > 0) {
      repaidPart = Math.min(loanRepaid, loanTaken);
      remainingPart = Math.max(loanTaken - loanRepaid, 0);
      if (remainingPart < 0.005) remainingPart = 0;
    } else {
      repaidPart = loanRepaid;
    }

    const loanCats = [], loanVals = [], loanCols = [];
    if (repaidPart > 0) {
      loanCats.push('পরিশোধিত'); loanVals.push(repaidPart);
      loanCols.push(_MONTHDAY_SPECIAL_COLORS['লোন পরিশোধ']);
    }
    if (remainingPart > 0) {
      loanCats.push('বাকি লোন'); loanVals.push(remainingPart);
      loanCols.push(_MONTHDAY_SPECIAL_COLORS['লোন গ্রহণ']);
    }

    const loanPcts = [];
    if (loanCats.length === 2) {
      const p = _monthdayLoanPercent(loanTaken, loanRepaid);
      loanPcts.push(p, 100 - p);
    } else if (loanCats.length === 1) {
      loanPcts.push(100);
    }

    const rings = [
      { name: 'আয়',  pos: 'বাইরে', legendColor: '#4caf50', minPct: 15,
        cats: pureIncomeCats,  values: pureIncomeValues,
        colors: pureIncomeCats.map(c => incomeColorMap[c]) },
      { name: 'লোন', pos: 'মাঝে',  legendColor: _MONTHDAY_SPECIAL_COLORS['লোন গ্রহণ'], minPct: 5,
        cats: loanCats,        values: loanVals,
        colors: loanCols, pcts: loanPcts },
      { name: 'ব্যয়', pos: 'ভেতরে', legendColor: '#f44336', minPct: 15,
        cats: pureExpenseCats, values: pureExpenseValues,
        colors: pureExpenseCats.map(c => expenseColorMap[c]) }
    ];

    const PLACEHOLDER_LABEL = 'কোনো ডাটা নেই';
    const PLACEHOLDER_COLOR = 'rgba(255, 255, 255, 0.12)';
    const labels = [];
    const placeholderIdx = new Set();

    rings.forEach(r => {
      r.placeholder = !r.values.some(v => v > 0);
      if (r.placeholder) {
        r.cats = [PLACEHOLDER_LABEL];
        r.values = [1];
        r.colors = [PLACEHOLDER_COLOR];
        r.pcts = null;
      }
      r.start = labels.length;
      r.cats.forEach((c, i) => {
        labels.push(c);
        if (r.placeholder) placeholderIdx.add(r.start + i);
      });
    });

    const N = labels.length;

    const datasets = rings.map(r => {
      const data = new Array(N).fill(0);
      const bg = new Array(N).fill('rgba(0,0,0,0)');
      const bw = new Array(N).fill(0);
      r.values.forEach((v, i) => {
        data[r.start + i] = v;
        bg[r.start + i] = r.colors[i];
        bw[r.start + i] = r.placeholder ? 0 : 1.5;
      });
      return {
        label: r.name,
        data: data,
        backgroundColor: bg,
        borderColor: '#ffffff',
        borderWidth: bw,
        hoverOffset: r.placeholder ? 0 : 4
      };
    });

    const ringTotals = datasets.map(ds => ds.data.reduce((s, v) => s + (Number(v) || 0), 0));

    const slicePct = (dsIndex, dataIndex) => {
      const r = rings[dsIndex];
      if (r.pcts && r.pcts.length) {
        const k = dataIndex - r.start;
        if (k >= 0 && k < r.pcts.length) return r.pcts[k];
      }
      const total = ringTotals[dsIndex] || 0;
      const v = Number(datasets[dsIndex].data[dataIndex]) || 0;
      return total > 0 ? (v / total) * 100 : 0;
    };

    const CATEGORY_CHART_CUTOUT = 0.50;

    const centerTextPlugin = {
      id: 'centerText',
      afterDraw(chart) {
        const area = chart.chartArea;
        if (!area) return;
        const c = chart.ctx;
        const cx = (area.left + area.right) / 2;
        const cy = (area.top + area.bottom) / 2;
        const R = Math.min(area.right - area.left, area.bottom - area.top) / 2;
        const holeR = R * CATEGORY_CHART_CUTOUT;
        if (holeR < 18) return;

        const labelText = 'মোট ব্যালেন্স';
        const valueText = formatTaka(netBalance);
        const maxW = holeR * 1.7;
        const fontFamily = 'SolaimanLipi, sans-serif';

        let valueSize = Math.min(24, holeR * 0.44);
        c.save();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowBlur = 8;
        c.fillStyle = '#ffffff';

        while (valueSize > 9) {
          c.font = `800 ${valueSize}px ${fontFamily}`;
          if (c.measureText(valueText).width <= maxW) break;
          valueSize -= 1;
        }

        let labelSize = Math.max(8, Math.min(11, holeR * 0.2));
        c.font = `700 ${labelSize}px ${fontFamily}`;
        c.globalAlpha = 0.9;
        c.fillText(labelText, cx, cy - valueSize * 0.75);

        c.globalAlpha = 1;
        c.font = `800 ${valueSize}px ${fontFamily}`;
        c.fillText(valueText, cx, cy + labelSize * 0.6);
        c.restore();
      }
    };

    const banglaDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];

    _monthdayFilterChart = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: labels, datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: Math.round(CATEGORY_CHART_CUTOUT * 100) + '%',
        layout: { padding: 6 },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            onClick: () => {},
            labels: {
              color: '#ffffff',
              font: { size: 11, weight: 'bold' },
              boxWidth: 10,
              boxHeight: 10,
              padding: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              generateLabels: () => rings.map((r, i) => ({
                text: `${r.name} (${r.pos})`,
                fillStyle: r.legendColor,
                strokeStyle: '#ffffff',
                lineWidth: 1,
                hidden: false,
                index: i,
                pointStyle: 'circle'
              }))
            }
          },
          tooltip: {
            filter: (item) => !placeholderIdx.has(item.dataIndex) && Number(item.raw) > 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: 'rgba(255,255,255,0.2)',
            borderWidth: 1,
            padding: 10,
            titleFont: { size: 12, weight: 'bold' },
            bodyFont: { size: 12 },
            callbacks: {
              title: (items) => items.length ? rings[items[0].datasetIndex].name : '',
              label: (item) => {
                const v = Number(item.raw) || 0;
                const pct = slicePct(item.datasetIndex, item.dataIndex);
                const isLoanRing = !!(rings[item.datasetIndex].pcts && rings[item.datasetIndex].pcts.length);
                const pctStr = isLoanRing ? String(Math.round(pct)) : pct.toFixed(1);
                const pctText = pctStr.replace(/\d/g, d => banglaDigits[d]);
                return `${item.label}: ${formatTaka(v)} (${pctText}%)`;
              },
              afterLabel: (item) => {
                const isLoanRing = !!(rings[item.datasetIndex].pcts && rings[item.datasetIndex].pcts.length);
                return (isLoanRing && loanTaken > 0)
                  ? `মোট লোন গ্রহণ: ${formatTaka(loanTaken)}`
                  : '';
              }
            }
          },
          datalabels: {
            display: (c) => {
              if (placeholderIdx.has(c.dataIndex)) return false;
              const val = Number(c.dataset.data[c.dataIndex]) || 0;
              if (val <= 0) return false;
              return slicePct(c.datasetIndex, c.dataIndex) >= rings[c.datasetIndex].minPct;
            },
            color: '#ffffff',
            textStrokeColor: 'rgba(0,0,0,0.7)',
            textStrokeWidth: 2,
            font: { weight: 'bold', size: 10 },
            formatter: (value, c) => {
              const pct = Math.round(slicePct(c.datasetIndex, c.dataIndex));
              return String(pct).replace(/\d/g, d => banglaDigits[d]) + '%';
            }
          }
        }
      },
      plugins: [ChartDataLabels, centerTextPlugin]
    });
  }
}

function showFilterTab(event, tabId) {
  document.querySelectorAll("#dateFilterTab, #typeFilterTab").forEach(t => t.style.display = 'none');
  document.querySelectorAll("#content .tab-btn").forEach(b => b.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.style.display = 'block';
  if (event && event.currentTarget) event.currentTarget.classList.add('active');
}