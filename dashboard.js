// সূচিপত্র:
//  ০১. গ্লোবাল ভ্যারিয়েবল
//  ০২. ক্যাটেগরি-ভিত্তিক কালার প্যালেট
//  ০২.৫ ওয়ালেট ব্র্যান্ড কালার
//  ০৩. ওয়ালেট স্লাইডার CSS
//  ০৩.৫ 2-Card Summary CSS
//  ০৩.৭ Chart Backgrounds CSS
//  ০৪. ড্যাশবোর্ড ক্লিনআপ
//  ০৫. লোন কার্ড CSS
//  ০৫.৫ Line Chart Card CSS
//  ০৬. MAIN DASHBOARD
//  ০৭. ওয়ালেট স্লাইডার লজিক
//  ০৮. ট্রেন্ড/পার্সেন্টেজ UI
//  ০৯. রেট → কালার
//  ১০. সেভিংস গেজ (ApexCharts radialBar)
//  ১১. সামারি ডোনাট চার্ট (৩-কালার ৩৬০° সরু + গ্লাস)
//  ১২. 3-Layer Concentric Doughnut Category Chart
//  ১৩. লোন সারসংক্ষেপ কার্ড
//  ১৪. infoBox Plugin
//  ১৫. লাইন চার্ট
//  ১৬. স্লাইডার সেটআপ
//  ১৭. নাম্বার ফরম্যাটিং (✅ 2-decimal always — main.js formatTaka-র সাথে consistent)
// ============================================


// ============================================
// 📌 সেকশন ০১: গ্লোবাল ভ্যারিয়েবল
// ============================================
let unsubUserDoc = null;
let unsubTransactions = null;
let unsubWallets = null;
let allWalletData = [];
let dashboardUserName = 'ব্যবহারকারী';
window._currentBalancePercent = 0;
window._currentSavingRate = 0;


// ============================================
// 📌 সেকশন ০২: ক্যাটেগরি-ভিত্তিক কালার প্যালেট
// ============================================
const INCOME_SHADES = [
  '#4caf50', '#66bb6a', '#43a047', '#81c784',
  '#2e7d32', '#388e3c', '#a5d6a7', '#8bc34a',
];
const EXPENSE_SHADES = [
  '#f44336', '#e53935', '#ef5350', '#e57373',
  '#d32f2f', '#ff7043', '#b71c1c', '#ff8a80',
];

const SPECIAL_CATEGORY_COLORS = {
  'লোন গ্রহণ':       'rgba(251, 191, 36, 0.9)',
  'লোন পরিশোধ':      'rgba(234, 88, 12, 0.9)',
  'সঞ্চয় ট্রান্সফার': 'rgba(6, 182, 212, 0.85)',
  'সঞ্চয়':           'rgba(14, 116, 144, 0.85)',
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
// 📌 সেকশন ০২.৫: ওয়ালেট ব্র্যান্ড কালার
// ============================================
const WALLET_BRAND_COLORS = {
  bkash:   { c1: '#e2136e', c2: '#9e0b4c' },
  nagad:   { c1: '#f7941d', c2: '#ed1c24' },
  rocket:  { c1: '#8c3494', c2: '#521859' },
  upay:    { c1: '#0054a6', c2: '#f59e0b' },
  cellfin: { c1: '#008751', c2: '#0ea5e9' },
  tap:     { c1: '#059669', c2: '#064e3b' },
  mcash:   { c1: '#16a34a', c2: '#14532d' },
  ok:      { c1: '#ea580c', c2: '#1e3a8a' },
  cash:    { c1: '#16a34a', c2: '#15803d' },
  dbbl:    { c1: '#004b8d', c2: '#002d54' },
  ebl:     { c1: '#0066b3', c2: '#0c2945' },
  asia:    { c1: '#1e3a8a', c2: '#7f1d1d' },
  mtb:     { c1: '#15803d', c2: '#7c2d12' },
  scb:     { c1: '#0072aa', c2: '#21aa47' },
  ibbl:    { c1: '#007a3d', c2: '#004d26' },
  city:    { c1: '#c8102e', c2: '#7f0a1e' },
  brac:    { c1: '#00549a', c2: '#002d56' },
  sibl:    { c1: '#007b3e', c2: '#004d26' },
  ucb:     { c1: '#e31837', c2: '#a61227' },
  agrani:  { c1: '#00509e', c2: '#003366' },
  janata:  { c1: '#c8102e', c2: '#8c0b20' },
  sonali:  { c1: '#1d4ed8', c2: '#0f2461' },
  rupali:  { c1: '#00a651', c2: '#007336' },
  pubali:  { c1: '#f7941d', c2: '#b86b0b' },
  prime:   { c1: '#0284c7', c2: '#0c4a6e' },
  bank:    { c1: '#0f766e', c2: '#115e59' },
  purple:  { c1: '#a855f7', c2: '#7e22ce' },
  pink:    { c1: '#ec4899', c2: '#be185d' },
  amber:   { c1: '#f59e0b', c2: '#b45309' },
  lime:    { c1: '#84cc16', c2: '#4d7c0f' },
  teal:    { c1: '#14b8a6', c2: '#0f766e' },
  slate:   { c1: '#64748b', c2: '#334155' },
  cyan:    { c1: '#06b6d4', c2: '#0e7490' },
  indigo:  { c1: '#6366f1', c2: '#4338ca' },
  rose:    { c1: '#f43f5e', c2: '#be123c' }
};

function detectWalletBrandKey(name) {
  const n = String(name || '').toLowerCase();
  const startsWord = (t) => new RegExp('(^|[^a-z0-9])' + t).test(n);

  if (n.includes('bkash') || n.includes('বিকাশ')) return 'bkash';
  if (n.includes('nagad') || n.includes('nagod') || n.includes('নগদ')) return 'nagad';
  if (n.includes('rocket') || n.includes('roket') || n.includes('রকেট')) return 'rocket';
  if (n.includes('upay') || n.includes('উপায়')) return 'upay';
  if (n.includes('cellfin') || n.includes('cell fin')) return 'cellfin';
  if (n.includes('taptap') || startsWord('tap') || n.includes('ট্যাপ')) return 'tap';
  if (n.includes('mcash') || n.includes('এমক্যাশ')) return 'mcash';
  if (n.includes('ok wallet') || n.includes('okwallet') || startsWord('ok') || n.includes('ওকে ওয়ালেট')) return 'ok';
  if (n.includes('cash') || n.includes('ক্যাশ')) return 'cash';
  if (startsWord('dbbl') || n.includes('dutch') || n.includes('ডাচ')) return 'dbbl';
  if (n.includes('eastern') || startsWord('ebl') || n.includes('ইস্টার্ন')) return 'ebl';
  if (n.includes('asia') || n.includes('এশিয়া')) return 'asia';
  if (n.includes('mtb') || n.includes('mutual trust') || n.includes('মিউচুয়াল')) return 'mtb';
  if (n.includes('standard chartered') || n.includes('chartered') || startsWord('scb') || n.includes('স্ট্যান্ডার্ড')) return 'scb';
  if (n.includes('islami') || startsWord('ibbl') || n.includes('ইসলামী')) return 'ibbl';
  if (startsWord('city') || n.includes('সিটি')) return 'city';
  if (startsWord('brac') || n.includes('ব্র্যাক')) return 'brac';
  if (startsWord('sibl') || n.includes('সিবিএল')) return 'sibl';
  if (startsWord('ucb') || n.includes('ইউসিবি') || n.includes('ইউসিবিএল')) return 'ucb';
  if (n.includes('agrani') || n.includes('অগ্রণী')) return 'agrani';
  if (n.includes('janata') || n.includes('জনতা')) return 'janata';
  if (n.includes('sonali') || n.includes('সোনালী')) return 'sonali';
  if (n.includes('rupali') || n.includes('রূপালী')) return 'rupali';
  if (n.includes('pubali') || n.includes('পুবালী')) return 'pubali';
  if (startsWord('prime') || n.includes('প্রাইম')) return 'prime';
  if (n.includes('bank') || n.includes('ব্যাংক')) return 'bank';
  return null;
}

window.WALLET_BRAND_COLORS = WALLET_BRAND_COLORS;
window.getWalletBrandStyle = function (name, fallbackIndex) {
  const key = detectWalletBrandKey(name);
  if (key && WALLET_BRAND_COLORS[key]) {
    const c = WALLET_BRAND_COLORS[key];
    return {
      color: c.c1, color2: c.c2,
      gradient: `linear-gradient(135deg, ${c.c1} 0%, ${c.c2} 100%)`
    };
  }
  const keys = ['purple', 'pink', 'amber', 'lime', 'teal', 'slate', 'cyan', 'indigo', 'rose'];
  const fk = keys[(fallbackIndex || 0) % keys.length];
  const c = WALLET_BRAND_COLORS[fk];
  return {
    color: c.c1, color2: c.c2,
    gradient: `linear-gradient(135deg, ${c.c1} 0%, ${c.c2} 100%)`
  };
};


// ============================================
// 📌 সেকশন ০৩: ওয়ালেট স্লাইডার CSS
// ============================================
(function injectWalletSliderCSS() {
  if (document.getElementById('wallet-slider-style')) return;
  const style = document.createElement('style');
  style.id = 'wallet-slider-style';
  style.textContent = `
    .wallet-slider-wrapper {
      width: 100%; max-width: 360px;
      position: relative; overflow: hidden;
      border-radius: 18px; touch-action: pan-y;
      user-select: none; cursor: grab; margin: 0 auto;
    }
    .wallet-slider-wrapper:active { cursor: grabbing; }
    .wallet-slider-track {
      display: flex;
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }
    .wallet-slider-track.dragging { transition: none; }

    .wallet-card {
      min-width: 100%; height: 220px; border-radius: 18px;
      padding: 20px 22px;
      display: flex; flex-direction: column; justify-content: space-between;
      color: white; position: relative; overflow: hidden;
      box-shadow: 0 10px 22px rgba(15, 23, 42, 0.14);
      flex-shrink: 0; box-sizing: border-box;
    }
    .wallet-card::before,
    .wallet-card::after {
      content: ""; position: absolute; border-radius: 50%;
      background: rgba(255, 255, 255, 0.09); pointer-events: none;
    }
    .wallet-card::before { top: -40px; right: -35px; width: 145px; height: 145px; }
    .wallet-card::after { bottom: -65px; left: -20px; width: 125px; height: 125px; }

    .wallet-card.card-bkash   { background: linear-gradient(135deg, #e2136e, #9e0b4c); }
    .wallet-card.card-nagad   { background: linear-gradient(135deg, #f7941d, #ed1c24); }
    .wallet-card.card-rocket  { background: linear-gradient(135deg, #8c3494, #521859); }
    .wallet-card.card-upay    { background: linear-gradient(135deg, #0054a6, #f59e0b); }
    .wallet-card.card-tap     { background: linear-gradient(135deg, #059669, #064e3b); }
    .wallet-card.card-mcash   { background: linear-gradient(135deg, #16a34a, #14532d); }
    .wallet-card.card-ok      { background: linear-gradient(135deg, #ea580c, #1e3a8a); }
    .wallet-card.card-cash    { background: linear-gradient(135deg, #16a34a, #15803d); }
    .wallet-card.card-dbbl    { background: linear-gradient(135deg, #004b8d, #002d54); }
    .wallet-card.card-ebl     { background: linear-gradient(135deg, #0066b3, #0c2945); }
    .wallet-card.card-asia    { background: linear-gradient(135deg, #1e3a8a, #7f1d1d); }
    .wallet-card.card-mtb     { background: linear-gradient(135deg, #15803d, #7c2d12); }
    .wallet-card.card-scb     { background: linear-gradient(135deg, #0072aa, #21aa47); }
    .wallet-card.card-ibbl    { background: linear-gradient(135deg, #007a3d, #004d26); }
    .wallet-card.card-city    { background: linear-gradient(135deg, #c8102e, #7f0a1e); }
    .wallet-card.card-brac    { background: linear-gradient(135deg, #00549a, #002d56); }
    .wallet-card.card-sibl    { background: linear-gradient(135deg, #007b3e, #004d26); }
    .wallet-card.card-ucb     { background: linear-gradient(135deg, #e31837, #a61227); }
    .wallet-card.card-agrani  { background: linear-gradient(135deg, #00509e, #003366); }
    .wallet-card.card-janata  { background: linear-gradient(135deg, #c8102e, #8c0b20); }
    .wallet-card.card-sonali  { background: linear-gradient(135deg, #1d4ed8, #0f2461); }
    .wallet-card.card-rupali  { background: linear-gradient(135deg, #00a651, #007336); }
    .wallet-card.card-pubali  { background: linear-gradient(135deg, #f7941d, #b86b0b); }
    .wallet-card.card-prime   { background: linear-gradient(135deg, #0284c7, #0c4a6e); }
    .wallet-card.card-bank    { background: linear-gradient(135deg, #0f766e, #115e59); }

    .wallet-card.card-purple  { background: linear-gradient(135deg, #a855f7, #7e22ce); }
    .wallet-card.card-pink    { background: linear-gradient(135deg, #ec4899, #be185d); }
    .wallet-card.card-amber   { background: linear-gradient(135deg, #f59e0b, #b45309); }
    .wallet-card.card-lime    { background: linear-gradient(135deg, #84cc16, #4d7c0f); }
    .wallet-card.card-teal    { background: linear-gradient(135deg, #14b8a6, #0f766e); }
    .wallet-card.card-cyan    { background: linear-gradient(135deg, #06b6d4, #0e7490); }
    .wallet-card.card-indigo  { background: linear-gradient(135deg, #6366f1, #4338ca); }
    .wallet-card.card-rose    { background: linear-gradient(135deg, #f43f5e, #be123c); }
    .wallet-card.card-slate   { background: linear-gradient(135deg, #64748b, #334155); }

    .wallet-card.card-total {
      background: linear-gradient(135deg, #008751 0%, #07969d 50%, #0ea5e9 100%);
      border: 1px solid rgba(255, 255, 255, 0.25);
    }
    .wallet-card.card-cellfin {
      background: linear-gradient(135deg, #6366f1 0%, #4338ca 50%, #312e81 100%);
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    .wallet-card.wallet-card-loading,
    .wallet-card.wallet-card-empty {
      background: linear-gradient(135deg, #374151 0%, #1f2937 100%);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .wallet-card.wallet-card-loading::before,
    .wallet-card.wallet-card-loading::after,
    .wallet-card.wallet-card-empty::before,
    .wallet-card.wallet-card-empty::after { display: none; }

    .wallet-card .chip {
      width: 40px; height: 30px;
      background: linear-gradient(145deg, #e6c27a, #b89b4b);
      border-radius: 6px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: inset 0 -2px 5px rgba(0, 0, 0, 0.2), 0 2px 5px rgba(0, 0, 0, 0.25);
      position: relative; flex-shrink: 0;
    }
    .wallet-card .chip::before {
      content: ''; position: absolute; width: 100%; height: 1px;
      background: rgba(0, 0, 0, 0.2); top: 50%; transform: translateY(-50%);
    }
    .wallet-card .chip::after {
      content: ''; width: 24px; height: 16px;
      border: 1px solid rgba(0, 0, 0, 0.25); border-radius: 3px;
      background: repeating-linear-gradient(45deg, #c9a84b, #c9a84b 3px, #e6c27a 3px, #e6c27a 6px);
    }

    .wallet-card .card-header {
      display: flex; justify-content: space-between; align-items: center;
      position: relative; z-index: 2; gap: 10px;
    }
    .wallet-card .brand-row {
      display: flex; align-items: center; gap: 10px;
      min-width: 0; flex: 1;
    }
    .wallet-card .brand-name {
      font-size: 17px; font-weight: 800; letter-spacing: -0.3px;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .wallet-card .tag {
      font-size: 9px; background: rgba(255, 255, 255, 0.22);
      padding: 4px 9px; border-radius: 20px; font-weight: 700;
      white-space: nowrap; text-transform: uppercase;
      letter-spacing: 0.5px; flex-shrink: 0;
    }

    .wallet-card .card-middle { position: relative; z-index: 2; margin: 4px 0; }
    .wallet-card .balance-label {
      font-size: 9px; letter-spacing: 1.2px; opacity: 0.85;
      text-transform: uppercase; margin-bottom: 3px; font-weight: 600;
    }
    .wallet-card .balance-amount {
      font-size: 24px; font-weight: 800; letter-spacing: -0.5px;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
      display: flex; align-items: baseline; gap: 5px; line-height: 1.1;
    }
    .wallet-card .balance-amount .currency { font-size: 14px; font-weight: 600; opacity: 0.9; }

    .wallet-card .card-middle-split {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .wallet-card .middle-main { min-width: 0; flex: 1; }
    .wallet-card .saving-big { flex-shrink: 0; text-align: right; line-height: 1; }
    .wallet-card .saving-big-num {
      font-size: 44px; font-weight: 800; letter-spacing: -1px; color: #ffffff;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    }
    .wallet-card .saving-big-num small { font-size: 20px; font-weight: 700; margin-left: 1px; letter-spacing: 0; }
    .wallet-card .saving-big-label {
      display: inline-flex; align-items: center; gap: 5px; margin-top: 6px;
      font-size: 9px; letter-spacing: 1.2px; text-transform: uppercase;
      font-weight: 700; opacity: 0.95;
    }
    .wallet-card .saving-big-dot {
      width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
      box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.85);
    }

    .wallet-card .saving-bar-wrap { position: relative; z-index: 2; margin-bottom: 10px; }
    .wallet-card .saving-bar-track {
      height: 12px; border-radius: 999px; overflow: hidden;
      background: rgba(0, 0, 0, 0.28);
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.15);
    }
    .wallet-card .saving-bar-fill {
      height: 100%; border-radius: 999px;
      transition: width 0.6s ease, background 0.6s ease;
    }

    .wallet-card .card-footer {
      display: flex; justify-content: space-between; align-items: flex-end;
      position: relative; z-index: 2; gap: 10px;
      padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.15);
    }
    .wallet-card .account-info,
    .wallet-card .holder-info { display: flex; flex-direction: column; min-width: 0; }
    .wallet-card .account-info { flex: 1; }
    .wallet-card .holder-info { flex-shrink: 0; text-align: right; }
    .wallet-card .label {
      font-size: 8px; letter-spacing: 1px; opacity: 0.75;
      text-transform: uppercase; margin-bottom: 2px;
    }
    .wallet-card .account-number {
      font-size: 12px; font-weight: 600; letter-spacing: 0.5px;
      font-family: 'Courier New', monospace;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .wallet-card .holder-name {
      font-size: 11px; font-weight: 700; letter-spacing: 0.3px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      max-width: 130px;
    }

    .wallet-slider-dots {
      display: flex; gap: 8px; margin-top: 16px; justify-content: center;
    }
    .wallet-slider-dot {
      width: 9px; height: 9px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.25);
      transition: all 0.3s ease; cursor: pointer;
    }
    .wallet-slider-dot.active {
      background: #ffffff; width: 26px; border-radius: 6px;
    }

    @media (max-width: 400px) {
      .wallet-card { height: 210px; padding: 18px 20px; }
      .wallet-card .balance-amount { font-size: 22px; }
      .wallet-card .brand-name { font-size: 15px; }
      .wallet-card .account-number { font-size: 11px; }
      .wallet-card .holder-name { font-size: 10px; }
      .wallet-card .chip { width: 36px; height: 28px; }
      .wallet-card .tag { font-size: 8px; padding: 3px 7px; }
      .wallet-card .saving-bar-wrap { margin-bottom: 8px; }
      .wallet-card .saving-big-num { font-size: 36px; }
      .wallet-card .saving-big-num small { font-size: 17px; }
    }
  `;
  document.head.appendChild(style);
})();


// ============================================
// 📌 সেকশন ০৩.৫: 2-Card Summary CSS
// ============================================
(function injectTwoCardSummaryCSS() {
  const old = document.getElementById('two-card-summary-style');
  if (old) old.remove();

  const style = document.createElement('style');
  style.id = 'two-card-summary-style';
  style.textContent = `
    #summary.summary-container {
      display: grid !important;
      grid-template-columns: repeat(2, 1fr) !important;
      gap: 18px; margin-bottom: 24px;
    }
    #summary .summary-card {
      padding: 22px 24px !important; min-height: 130px !important;
      border-radius: 18px !important; border: none !important;
      border-top: none !important; position: relative;
      overflow: hidden; opacity: 0;
      animation: summarySlideUp 0.55s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
      isolation: isolate;
    }
    #summary .summary-card::before {
      content: ""; position: absolute; top: -55px; right: -55px;
      width: 170px; height: 170px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.10);
      pointer-events: none; z-index: 0;
    }
    #summary .summary-card::after {
      content: ""; position: absolute; bottom: -65px; left: -35px;
      width: 140px; height: 140px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.06);
      pointer-events: none; z-index: 0;
    }
    #summary .summary-card.income {
      background: linear-gradient(135deg, #10b981 0%, #047857 100%) !important;
      box-shadow: 0 12px 28px -10px rgba(16, 185, 129, 0.55),
                  0 4px 12px -4px rgba(0, 0, 0, 0.2);
      animation-delay: 0.1s;
    }
    #summary .summary-card.income:hover {
      transform: translateY(-5px);
      box-shadow: 0 18px 38px -10px rgba(16, 185, 129, 0.7),
                  0 8px 16px -6px rgba(0, 0, 0, 0.3);
    }
    #summary .summary-card.expense {
      background: linear-gradient(135deg, #f43f5e 0%, #9f1239 100%) !important;
      box-shadow: 0 12px 28px -10px rgba(244, 63, 94, 0.55),
                  0 4px 12px -4px rgba(0, 0, 0, 0.2);
      animation-delay: 0.2s;
    }
    #summary .summary-card.expense:hover {
      transform: translateY(-5px);
      box-shadow: 0 18px 38px -10px rgba(244, 63, 94, 0.7),
                  0 8px 16px -6px rgba(0, 0, 0, 0.3);
    }
    #summary .summary-card .card-top {
      position: relative; z-index: 2;
      gap: 16px !important; align-items: center !important;
    }
    #summary .summary-icon-bg {
      width: 54px !important; height: 54px !important;
      border-radius: 15px !important;
      background: rgba(255, 255, 255, 0.22) !important;
      color: #ffffff !important;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3),
                  0 4px 12px rgba(0, 0, 0, 0.15) !important;
      font-size: 1.5rem !important;
      transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    }
    #summary .summary-card:hover .summary-icon-bg {
      transform: scale(1.12) rotate(-6deg);
    }
    #summary .card-info { flex: 1; min-width: 0; }
    #summary .card-info h3 {
      color: rgba(255, 255, 255, 0.92) !important;
      font-size: 0.78rem !important; font-weight: 700 !important;
      letter-spacing: 1.2px !important; text-transform: uppercase !important;
      margin-bottom: 6px !important;
    }
    #summary .card-info p {
      color: #ffffff !important; font-size: 1.9rem !important;
      font-weight: 800 !important;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.25) !important;
      margin-bottom: 8px !important;
      white-space: normal !important; overflow: visible !important;
      text-overflow: clip !important; line-height: 1.1 !important;
      letter-spacing: -0.5px !important;
    }
    #summary .trend {
      display: inline-flex !important; align-items: center !important;
      gap: 5px !important; padding: 4px 10px !important;
      border-radius: 8px !important;
      background: rgba(255, 255, 255, 0.22) !important;
      color: #ffffff !important; font-size: 0.78rem !important;
      font-weight: 700 !important; width: fit-content !important;
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
    }
    #summary .trend i { font-size: 0.72rem !important; }

    @keyframes summarySlideUp {
      0% { opacity: 0; transform: translateY(24px) scale(0.96); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }

    @media (max-width: 768px) {
      #summary.summary-container { gap: 12px !important; margin-bottom: 16px; }
      #summary .summary-card { padding: 14px 16px !important; min-height: 105px !important; border-radius: 14px !important; }
      #summary .summary-card .card-top { gap: 10px !important; }
      #summary .summary-icon-bg { width: 38px !important; height: 38px !important; border-radius: 11px !important; font-size: 1.05rem !important; }
      #summary .card-info h3 { font-size: 0.66rem !important; letter-spacing: 0.6px !important; margin-bottom: 4px !important; }
      #summary .card-info p { font-size: 1.15rem !important; margin-bottom: 5px !important; }
      #summary .trend { font-size: 0.64rem !important; padding: 3px 7px !important; }
    }
    @media (max-width: 480px) {
      #summary.summary-container { gap: 10px !important; }
      #summary .summary-card { padding: 12px 12px !important; min-height: 95px !important; }
      #summary .summary-card .card-top { gap: 8px !important; }
      #summary .summary-icon-bg { width: 32px !important; height: 32px !important; border-radius: 9px !important; font-size: 0.88rem !important; }
      #summary .card-info h3 { font-size: 0.6rem !important; margin-bottom: 3px !important; }
      #summary .card-info p { font-size: 1rem !important; margin-bottom: 4px !important; }
      #summary .trend { font-size: 0.55rem !important; padding: 2px 6px !important; }
    }
  `;
  document.head.appendChild(style);
})();


// ============================================
// 📌 সেকশন ০৩.৭: Chart Backgrounds CSS
// ============================================
(function injectChartBackgroundsCSS() {
  const old = document.getElementById('chart-bg-style');
  if (old) old.remove();

  const style = document.createElement('style');
  style.id = 'chart-bg-style';
  style.textContent = `
    #content > div > .chart-wrapper,
    #content > div > div[style*="height: 380px"],
    .line-chart-card,
    .loan-dash-card {
      background: linear-gradient(135deg, #008751 0%, #07969d 50%, #0ea5e9 100%) !important;
      border: 1px solid rgba(255, 255, 255, 0.25) !important;
      border-radius: 18px !important;
      box-shadow: 0 10px 22px rgba(15, 23, 42, 0.14) !important;
      position: relative !important;
      overflow: hidden !important;
      isolation: isolate !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    #content > div > .chart-wrapper::before,
    #content > div > div[style*="height: 380px"]::before,
    .line-chart-card::before,
    .loan-dash-card::before {
      content: "";
      position: absolute;
      top: -40px; right: -35px;
      width: 145px; height: 145px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.10);
      pointer-events: none;
      z-index: 0;
    }

    #content > div > .chart-wrapper::after,
    #content > div > div[style*="height: 380px"]::after,
    .line-chart-card::after,
    .loan-dash-card::after {
      content: "";
      position: absolute;
      bottom: -65px; left: -20px;
      width: 125px; height: 125px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.10);
      pointer-events: none;
      z-index: 0;
    }

    #content > div > .chart-wrapper > *,
    #content > div > div[style*="height: 380px"] > *,
    .line-chart-card > *,
    .loan-dash-card > * {
      position: relative;
      z-index: 1;
    }

    #savingTrendGauge,
    #savingTrendGauge > div,
    #savingTrendGauge .apexcharts-canvas,
    #savingTrendGauge .apexcharts-svg {
      background: transparent !important;
    }

    #summaryChart,
    #categoryChart,
    #lineChart {
      background: transparent !important;
    }

    #content > div > .chart-wrapper:hover,
    #content > div > div[style*="height: 380px"]:hover,
    .line-chart-card:hover,
    .loan-dash-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 18px 38px rgba(15, 23, 42, 0.25) !important;
    }

    body.dark-theme #content > div > .chart-wrapper,
    body.dark-theme #content > div > div[style*="height: 380px"],
    body.dark-theme .line-chart-card,
    body.dark-theme .loan-dash-card {
      background: linear-gradient(135deg, #006340 0%, #056b71 50%, #0a7ba8 100%) !important;
    }
  `;
  document.head.appendChild(style);
})();


// ============================================
// 📌 সেকশন ০৪: ড্যাশবোর্ড ক্লিনআপ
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
   savingTrendGaugeInstance].forEach(chart => {
    if (chart) { try { chart.destroy(); } catch (e) {} }
  });
  window._summaryChartInstance = null;
  window._categoryChartInstance = null;
  lineChartInstance = null;
  _lineChartDateData = null;
  savingTrendGaugeInstance = null;
  _lineChartDays = 15;
}

function isDashboardVisible() {
  return !!document.getElementById('walletSliderTrack');
}


// ============================================
// 📌 সেকশন ০৫: লোন কার্ড CSS
// ============================================
(function injectLoanCardCSS() {
  if (document.getElementById('loan-card-style')) return;
  const style = document.createElement('style');
  style.id = 'loan-card-style';
  style.textContent = `
    .loan-dash-card {
      width: 100%; max-width: 500px; min-height: 300px;
      box-sizing: border-box; border-radius: 14px; padding: 15px;
      color: #fff;
      display: flex; flex-direction: column; justify-content: center;
    }
    .loan-dash-head {
      padding: 10px;
      border-bottom: 2px solid rgba(255,255,255,0.15);
      text-align: center;
    }
    .loan-dash-head i { font-size: 20px; }
    .loan-dash-main {
      margin: 18px 0 16px;
      text-align: center;
      padding: 12px 14px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(15px);
      -webkit-backdrop-filter: blur(15px);
    }
    .loan-dash-amount { font-size: 34px; font-weight: 800; line-height: 1.2; }
    .loan-dash-sub { font-size: 14px; opacity: 0.8; margin-top: 2px; }
    .loan-dash-bar { height: 14px; border-radius: 999px; background: rgba(255, 255, 255, 0.15); overflow: hidden; }
    .loan-dash-fill { height: 100%; border-radius: 999px; transition: width 0.6s ease, background 0.6s ease; }
    .loan-dash-percent { font-size: 15px; margin-top: 8px; text-align: right; font-weight: 700; }
    .loan-dash-stats { display: flex; gap: 12px; margin-top: 16px; }
    .loan-dash-stat {
      flex: 1; display: flex; flex-direction: column; gap: 4px;
      padding: 12px 14px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.2);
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
// 📌 সেকশন ০৫.৫: Line Chart Card CSS
// ============================================
(function injectLineChartCardCSS() {
  if (document.getElementById('line-chart-card-style')) return;
  const style = document.createElement('style');
  style.id = 'line-chart-card-style';
  style.textContent = `
    .line-chart-card { transition: transform 0.3s ease, box-shadow 0.3s ease; }
    @media (max-width: 768px) { .line-chart-card { height: 400px !important; } }
    @media (max-width: 480px) { .line-chart-card { height: 360px !important; } }
  `;
  document.head.appendChild(style);
})();


// ============================================
// 📌 সেকশন ০৬: MAIN DASHBOARD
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
            <p><span id="totalIncome">০.০০</span> ৳</p>
            <div class="trend up"><i class="fas fa-caret-up"></i> <span id="trendIncome">0%</span></div>
          </div>
        </div>
      </div>

      <div class="summary-card expense">
        <div class="card-top">
          <div class="summary-icon-bg"><i class="fas fa-wallet"></i></div>
          <div class="card-info">
            <h3>মোট ব্যয়</h3>
            <p><span id="totalExpense">০.০০</span> ৳</p>
            <div class="trend up"><i class="fas fa-caret-up"></i> <span id="trendExpense">0%</span></div>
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

    <div style="display: flex; justify-content: center; width: 100%; margin-bottom: 20px;">
      <div class="chart-wrapper" style="padding: 15px; height: 380px; width: 100%; max-width: 500px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <div id="savingTrendGauge" style="width: 100%; height: 100%;"></div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; margin-bottom: 20px;">
      <div class="line-chart-card" style="padding: 10px 12px; height: 440px; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box;">
        <div id="chartContainer" style="position: relative; flex: 1 1 auto; min-height: 0; width: 100%;">
          <canvas id="lineChart" style="display: block; width: 100% !important; height: 100% !important; background: transparent;"></canvas>
        </div>
        <div style="flex-shrink: 0; padding: 10px 0 0; width: 100%; display: flex; justify-content: center; align-items: center; box-sizing: border-box;">
          <input type="range" id="dateSlider" min="0" max="0" value="0" step="1"
            style="width: 80%; max-width: 360px; height: 16px; appearance: none; -webkit-appearance: none;
                   background: rgba(255,255,255,0.2); border-radius: 10px; outline: none; cursor: pointer;" />
        </div>
      </div>
      <div class="chart-wrapper" style="padding: 15px; height: 380px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <canvas id="summaryChart" style="background: transparent; width: 100%; height: 100%;"></canvas>
      </div>
    </div>

    <div style="display: flex; justify-content: center; width: 100%;">
      <div class="chart-wrapper" style="padding: 15px; height: 380px; width: 100%; max-width: 500px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
        <div style="position: relative; width: 100%; height: 100%;">
          <canvas id="categoryChart" style="display: block; width: 100%; height: 100%; background: transparent;"></canvas>
        </div>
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
      if (allWalletData.length > 0) { rerenderWalletCards(); }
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

      let totalIncome = 0, totalExpense = 0, totalSavingsRaw = 0;
      let incomeByCategory = {}, expenseByCategory = {}, dateWise = {};
      let totalLoanTaken = 0, totalLoanRepaid = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        const amount = parseFloat(data.amount || 0);
        const type = data.type;
        const category = data.category || "অন্যান্য";
        const date = data.date || "অজানা";

        if (!Number.isFinite(amount)) return;
        if (type === "transfer" || category === "ওয়ালেট ট্রান্সফার") return;
        if (category === "সঞ্চয় ট্রান্সফার") return;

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
        if (type === "income") { dateWise[date].income += amount; }
        else if (type === "expense") { dateWise[date].expense += amount; }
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
      // ✅ 2 decimals — main.js formatTaka-র সাথে consistent
      if (elIncome)  elIncome.textContent  = toBanglaNumberFixed(totalIncome);
      if (elExpense) elExpense.textContent = toBanglaNumberFixed(totalExpense);

      calculateTotalPercentages(totalIncome, totalExpense, balance);
      updateTotalCardSavingBar(savingRate);
      drawSummaryChart(totalIncome, totalExpense, balance);
      drawCategoryChart(incomeByCategory, expenseByCategory);
      drawLineChart(dateWise);
      renderLoanCard(totalLoanTaken, totalLoanRepaid);
      drawSavingTrendChart(currentSavings, totalSavingsRaw);
    }, err => console.error("Transactions snapshot error:", err));
  }, err => console.error("User snapshot error:", err));
}


// ============================================
// 📌 সেকশন ০৭: ওয়ালেট স্লাইডার লজিক
// ============================================
let walletSliderState = { currentIndex: 0, totalSlides: 0, autoTimer: null };

function loadWalletCards(db, uid) {
  if (unsubWallets) { try { unsubWallets(); } catch (e) {} unsubWallets = null; }
  unsubWallets = db.collection("users").doc(uid).collection("wallets")
    .onSnapshot(snapshot => {
      if (!isDashboardVisible()) { cleanupDashboard(); return; }
      allWalletData = [];
      snapshot.forEach(doc => { allWalletData.push({ id: doc.id, ...doc.data() }); });
      allWalletData.sort((a, b) => {
        const balDiff = (Number(b.balance) || 0) - (Number(a.balance) || 0);
        if (balDiff !== 0) return balDiff;
        return (a.name || '').localeCompare(b.name || '', 'bn-BD');
      });
      rerenderWalletCards();
    }, err => {
      console.error("Wallet snapshot error:", err);
      const track = document.getElementById("walletSliderTrack");
      if (track) {
        track.innerHTML = `<div class="wallet-card wallet-card-empty"><div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;"><i class="fas fa-exclamation-triangle" style="font-size:36px;margin-bottom:10px;"></i><p>ওয়ালেট লোডে সমস্যা</p></div></div>`;
      }
    });
}

function updateBalanceCard(total) {
  const el = document.getElementById("balance");
  if (el) el.textContent = toBanglaNumberFixed(total);
}

function rerenderWalletCards() {
  const track = document.getElementById("walletSliderTrack");
  const dotsEl = document.getElementById("walletSliderDots");
  if (!track || !dotsEl) return;
  stopWalletAutoSlide();

  if (allWalletData.length === 0) {
    updateBalanceCard(0);
    track.style.transform = 'translateX(0%)';
    track.innerHTML = `<div class="wallet-card wallet-card-empty"><div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center;"><i class="fas fa-wallet" style="font-size:42px;opacity:0.5;margin-bottom:12px;"></i><p style="font-size:16px;font-weight:600;">কোনো ওয়ালেট নেই</p><p style="font-size:13px;opacity:0.8;margin-top:4px;">সেটিংস থেকে যোগ করুন</p></div></div>`;
    dotsEl.innerHTML = '';
    walletSliderState.totalSlides = 0;
    walletSliderState.currentIndex = 0;
    return;
  }

  const totalBalance = allWalletData.reduce((s, w) => s + (Number(w.balance) || 0), 0);
  updateBalanceCard(totalBalance);
  const userName = dashboardUserName || 'ব্যবহারকারী';

  let cardsHtml = '';
  if (allWalletData.length > 1) { cardsHtml += buildTotalCardHtml(totalBalance, userName); }
  allWalletData.forEach((w, idx) => { cardsHtml += buildWalletCardHtml(w, userName, idx); });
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
    dot.addEventListener('click', () => { goToWalletSlide(i); });
    dotsEl.appendChild(dot);
  }

  track.classList.add('dragging');
  updateWalletSlide(keepIndex);
  void track.offsetWidth;
  track.classList.remove('dragging');
  setupWalletSwipe();
}

function capitalizeFirst(s) {
  const str = String(s || '').trim();
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function detectWalletBrand(name, id, index) {
  const key = detectWalletBrandKey(name);
  const cssClassMap = {
    bkash:   { class: 'card-bkash',   brand: 'BKash',       tag: 'MFS Wallet' },
    nagad:   { class: 'card-nagad',   brand: 'Nagad',       tag: 'MFS Wallet' },
    rocket:  { class: 'card-rocket',  brand: 'Rocket',      tag: 'DBBL MFS' },
    upay:    { class: 'card-upay',    brand: 'Upay',        tag: 'UCB Fintech' },
    cellfin: { class: 'card-cellfin', brand: 'CellFin',     tag: 'IBBL Digital' },
    tap:     { class: 'card-tap',     brand: 'Tap',         tag: 'Trust Axiata' },
    mcash:   { class: 'card-mcash',   brand: 'MCash',       tag: 'IBBL MFS' },
    ok:      { class: 'card-ok',      brand: 'OK Wallet',   tag: 'ONE Bank' },
    cash:    { class: 'card-cash',    brand: 'Cash',        tag: 'Cash' },
    dbbl:    { class: 'card-dbbl',    brand: 'DBBL',               tag: 'NexusPay' },
    ebl:     { class: 'card-ebl',     brand: 'Eastern Bank',       tag: 'Skybanking' },
    asia:    { class: 'card-asia',    brand: 'Bank Asia',          tag: 'SMART App' },
    mtb:     { class: 'card-mtb',     brand: 'MTB',                tag: 'MTB Neo' },
    scb:     { class: 'card-scb',     brand: 'Standard Chartered', tag: 'SC Mobile' },
    ibbl:    { class: 'card-ibbl',    brand: 'IBBL',               tag: 'Mudaraba' },
    city:    { class: 'card-city',    brand: 'City Bank',          tag: 'Citytouch' },
    brac:    { class: 'card-brac',    brand: 'BRAC Bank',          tag: 'Astha' },
    sibl:    { class: 'card-sibl',    brand: 'SIBL',               tag: 'Bank' },
    ucb:     { class: 'card-ucb',     brand: 'UCB',                tag: 'Bank' },
    agrani:  { class: 'card-agrani',  brand: 'Agrani Bank',        tag: 'State Bank' },
    janata:  { class: 'card-janata',  brand: 'Janata Bank',        tag: 'State Bank' },
    sonali:  { class: 'card-sonali',  brand: 'Sonali Bank',        tag: 'State Bank' },
    rupali:  { class: 'card-rupali',  brand: 'Rupali Bank',        tag: 'State Bank' },
    pubali:  { class: 'card-pubali',  brand: 'Pubali Bank',        tag: 'Bank' },
    prime:   { class: 'card-prime',   brand: 'Prime Bank',         tag: 'MyPrime' },
    bank:    { class: 'card-bank',    brand: capitalizeFirst(name) || 'Bank', tag: 'Bank' }
  };
  if (key && cssClassMap[key]) return cssClassMap[key];
  const colors = ['card-purple', 'card-pink', 'card-amber', 'card-lime', 'card-teal', 'card-slate', 'card-cyan', 'card-indigo', 'card-rose'];
  return {
    class: colors[(index || 0) % colors.length],
    brand: capitalizeFirst(name) || 'Wallet',
    tag: 'Wallet'
  };
}

function buildWalletCardHtml(w, userName, index) {
  const brand = detectWalletBrand(w.name, w.id, index);
  const bal = Number(w.balance) || 0;
  const accountNo = (w.accountNo && String(w.accountNo).trim()) ? String(w.accountNo).trim() : '';
  const displayNo = accountNo ? accountNo.replace(/(.{4})/g, '$1 ').trim() : 'অ্যাকাউন্ট নম্বর নেই';
  return `
    <div class="wallet-card ${brand.class}">
      <div class="card-header">
        <div class="brand-row">
          <div class="chip"></div>
          <div class="brand-name">${escapeHtml(brand.brand)}</div>
        </div>
        <span class="tag">${escapeHtml(brand.tag || 'ওয়ালেট')}</span>
      </div>
      <div class="card-middle">
        <div class="balance-label">বর্তমান ব্যালেন্স</div>
        <div class="balance-amount">
          <span class="currency">৳</span>
          <span>${toBanglaNumberFixed(bal)}</span>
        </div>
      </div>
      <div class="card-footer">
        <div class="account-info">
          <span class="label">অ্যাকাউন্ট</span>
          <span class="account-number" style="${accountNo ? '' : 'opacity:0.5;font-size:11px;'}">${escapeHtml(displayNo)}</span>
        </div>
        <div class="holder-info">
          <span class="label">কার্ড হোল্ডার</span>
          <span class="holder-name">${escapeHtml(userName).toUpperCase()}</span>
        </div>
      </div>
    </div>
  `;
}

function buildTotalCardHtml(total, userName) {
  const sbMeta = _getSavingBarMeta(window._currentSavingRate);
  return `
    <div class="wallet-card card-total">
      <div class="card-header">
        <div class="brand-row">
          <div class="chip"></div>
          <div class="brand-name">মোট ব্যালেন্স</div>
        </div>
        <span class="tag">মোট</span>
      </div>

      <div class="card-middle card-middle-split">
        <div class="middle-main">
          <div class="balance-label">সব ওয়ালেটের সমষ্টি</div>
          <div class="balance-amount">
            <span class="currency">৳</span>
            <span>${toBanglaNumberFixed(total)}</span>
          </div>
        </div>

        <div class="saving-big">
          <div class="saving-big-num"><span id="totalCardSavingNum">${sbMeta.num}</span><small>%</small></div>
          <div class="saving-big-label">
            <span class="saving-big-dot" id="totalCardSavingDot" style="background:${sbMeta.color};"></span>
            <span>সঞ্চয় হার</span>
          </div>
        </div>
      </div>

      <div class="saving-bar-wrap">
        <div class="saving-bar-track">
          <div class="saving-bar-fill" id="totalCardSavingFill" style="width:${sbMeta.rate}%; min-width:${sbMeta.rate > 0 ? '12px' : '0'}; background:${sbMeta.color}; box-shadow: 0 0 8px ${sbMeta.color};"></div>
        </div>
      </div>

      <div class="card-footer">
        <div class="account-info">
          <span class="label">ওয়ালেট</span>
          <span class="account-number">${toBanglaNumber(allWalletData.length)} টি</span>
        </div>
        <div class="holder-info">
          <span class="label">কার্ড হোল্ডার</span>
          <span class="holder-name">${escapeHtml(userName).toUpperCase()}</span>
        </div>
      </div>
    </div>
  `;
}

function _getSavingBarMeta(rate) {
  const r = Math.max(0, Math.min(100, Math.round(Number(rate) || 0)));
  return { rate: r, color: getColor(r), num: toBanglaNumberFixed(r) };   // ✅ 2 decimals
}

function updateTotalCardSavingBar(rate) {
  const meta = _getSavingBarMeta(rate);
  window._currentSavingRate = meta.rate;
  const fill = document.getElementById('totalCardSavingFill');
  const num = document.getElementById('totalCardSavingNum');
  const dot = document.getElementById('totalCardSavingDot');
  if (fill) {
    fill.style.width = meta.rate + '%';
    fill.style.minWidth = meta.rate > 0 ? '12px' : '0';
    fill.style.background = meta.color;
    fill.style.boxShadow = `0 0 8px ${meta.color}`;
  }
  if (num) num.textContent = meta.num;
  if (dot) dot.style.background = meta.color;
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
    dragging = true; startX = getX(e); diffX = 0;
    track.classList.add("dragging");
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
  return;
}


// ============================================
// 📌 সেকশন ০৮: ট্রেন্ড/পার্সেন্টেজ UI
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
}

function updateTrendUI(elementId, trendValue, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const parent = el.parentElement;
  const icon = parent.querySelector('i');
  const sign = trendValue > 0 ? '+' : '';
  // trend % (জীবনযাত্রার ratio) — integer-ই থাকল (১০০% মানে ১০০% — .০০ দেখানো অর্থহীন)
  el.textContent = sign + toBanglaNumber(trendValue) + '%';

  if (type === 'income') {
    parent.className = 'trend up';
    if (icon) icon.className = 'fas fa-caret-up';
  } else if (type === 'expense') {
    parent.className = 'trend down';
    if (icon) icon.className = 'fas fa-caret-up';
  } else {
    if (trendValue > 0) { parent.className = 'trend up'; if (icon) icon.className = 'fas fa-caret-up'; }
    else if (trendValue < 0) { parent.className = 'trend down'; if (icon) icon.className = 'fas fa-caret-down'; }
    else { parent.className = 'trend'; if (icon) icon.className = 'fas fa-minus'; }
  }
}


// ============================================
// 📌 সেকশন ০৯: রেট → কালার
// ============================================
function getColor(rate) {
  rate = Math.max(0, Math.min(100, Number(rate) || 0));
  if (rate <= 5) return "#b71c1c"; else if (rate <= 11) return "#D63029"; else if (rate <= 17) return "#f44336";
  else if (rate <= 23) return "#FA6E1B"; else if (rate <= 30) return "#ff9800"; else if (rate <= 37) return "#E6BA1D";
  else if (rate <= 44) return "#DACB2B"; else if (rate <= 51) return "#cddc39"; else if (rate <= 58) return "#ADD13F";
  else if (rate <= 65) return "#9DCC42"; else if (rate <= 72) return "#8DC645"; else if (rate <= 79) return "#5EA23C";
  else if (rate <= 84) return "#469037"; else if (rate <= 90) return "#3A8735"; else if (rate <= 95) return "#348234";
  else return "#2e7d32";
}


// ============================================
// 📌 সেকশন ১০: সেভিংস গেজ (ApexCharts radialBar)
// ============================================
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
    plotOptions: {
      radialBar: {
        startAngle: -135, endAngle: 135, hollow: { size: "60%" },
        track: { background: "rgba(255, 255, 255, 0.18)", startAngle: -135, endAngle: 135 },
        dataLabels: {
          name: { fontSize: "16px", color: "#ffffff", offsetY: 30 },
          // ✅ 2 decimals — main.js formatTaka-র সাথে consistent
          value: { offsetY: -20, fontSize: "26px", color: "#ffffff", formatter: function () { return toBanglaNumberFixed(currentSavings) + " ৳"; } }
        }
      }
    },
    fill: { type: "solid" }, stroke: { lineCap: "round" }
  };
  savingTrendGaugeInstance = new ApexCharts(container, options);
  savingTrendGaugeInstance.render();
}


// ============================================
// 📌 সেকশন ১১: সামারি ডোনাট চার্ট — সরু + গাঢ় রঙ + গ্লাস ইফেক্ট
// ✅ সব ৳ amount ও % → 2 decimal places (main.js formatTaka-র সাথে)
// ============================================
function drawSummaryChart(income, expense, balance) {
  const canvas = document.getElementById('summaryChart');
  if (!canvas) return;
  canvas.removeAttribute('height');
  canvas.removeAttribute('width');
  const ctx = canvas.getContext('2d');

  if (window._summaryChartInstance) {
    try { window._summaryChartInstance.destroy(); } catch (e) {}
    window._summaryChartInstance = null;
  }

  const inc = Number(income) || 0;
  const exp = Number(expense) || 0;
  const bal = Number(balance) || 0;
  const SUM = inc + exp + bal;

  if (SUM <= 0) {
    window._summaryChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['কোনো ডাটা নেই'],
        datasets: [{ data: [1], backgroundColor: ['rgba(255,255,255,0.12)'], borderWidth: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '76%',
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'কোনো ডাটা নেই', color: '#ffffff', font: { size: 14, family: 'SolaimanLipi, sans-serif' } },
          datalabels: { display: false }
        }
      },
      plugins: [ChartDataLabels]
    });
    return;
  }

  // ✅ ৩টি গাঢ় solid রঙ (সবই dark)
  const DARK_COLORS = ['#1b5e20', '#b71c1c', '#0d47a1'];
  const LABELS = ['আয়', 'ব্যয়', 'অবশিষ্ট'];
  const DATA = [inc, exp, bal];

  const centerPlugin = {
    id: 'summaryCenter',
    afterDraw(chart) {
      const area = chart.chartArea;
      if (!area) return;
      const c = chart.ctx;
      const cx = (area.left + area.right) / 2;
      const cy = (area.top + area.bottom) / 2;
      const R = Math.min(area.right - area.left, area.bottom - area.top) / 2;
      const holeR = R * 0.76;
      if (holeR < 18) return;

      c.save();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(0,0,0,0.55)';
      c.shadowBlur = 10;
      c.fillStyle = '#ffffff';
      const fontFamily = 'SolaimanLipi, sans-serif';

      const labelText = 'মোট আয়';
      // ✅ 2 decimals
      const valueText = '৳' + toBanglaNumberFixed(inc);

      let valueSize = Math.min(28, holeR * 0.48);
      while (valueSize > 10) {
        c.font = `800 ${valueSize}px ${fontFamily}`;
        if (c.measureText(valueText).width <= holeR * 1.85) break;
        valueSize -= 1;
      }
      const labelSize = Math.max(10, Math.min(13, holeR * 0.24));

      c.globalAlpha = 0.92;
      c.font = `700 ${labelSize}px ${fontFamily}`;
      c.fillText(labelText, cx, cy - valueSize * 0.72);

      c.globalAlpha = 1;
      c.font = `800 ${valueSize}px ${fontFamily}`;
      c.fillText(valueText, cx, cy + labelSize * 0.65);
      c.restore();
    }
  };

  const glassShinePlugin = {
    id: 'glassShine',
    afterDatasetsDraw(chart) {
      const area = chart.chartArea;
      if (!area) return;
      const c = chart.ctx;
      const cx = (area.left + area.right) / 2;
      const cy = (area.top + area.bottom) / 2;
      const R = Math.min(area.right - area.left, area.bottom - area.top) / 2;
      const innerR = R * 0.76;
      const midR = (innerR + R) / 2;
      const thickness = R - innerR;

      c.save();
      c.beginPath();
      c.arc(cx, cy, midR, -Math.PI * 0.72, -Math.PI * 0.28);
      c.lineWidth = thickness * 0.55;
      c.strokeStyle = 'rgba(255, 255, 255, 0.20)';
      c.lineCap = 'round';
      c.stroke();
      c.restore();
    }
  };

  window._summaryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: LABELS,
      datasets: [{
        data: DATA,
        backgroundColor: DARK_COLORS,
        borderColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1.5,
        borderAlign: 'inner',
        hoverOffset: 8,
        hoverBorderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '76%',
      layout: { padding: { top: 6, bottom: 6, left: 6, right: 6 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#ffffff',
            font: { size: 12, weight: 'bold', family: 'SolaimanLipi, sans-serif' },
            padding: 12, usePointStyle: true, pointStyle: 'circle'
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0,0,0,0.85)',
          titleColor: '#ffffff', bodyColor: '#ffffff',
          borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1, padding: 10,
          titleFont: { size: 13, weight: 'bold' }, bodyFont: { size: 12 },
          callbacks: {
            label: (c) => {
              const pct = (c.raw / SUM) * 100;
              // ✅ ৳ amount + % — দুটোই 2 decimals
              return `${c.label}: ৳${toBanglaNumberFixed(c.raw)} (${toBanglaNumberFixed(pct)}%)`;
            }
          }
        },
        datalabels: {
          color: '#ffffff',
          textStrokeColor: 'rgba(0,0,0,0.75)',
          textStrokeWidth: 2.5,
          font: { weight: 'bold', size: 11, family: 'SolaimanLipi, sans-serif' },
          // ✅ % 2 decimals
          formatter: (v) => `${toBanglaNumberFixed((v / SUM) * 100)}%`,
          display: (c) => (c.dataset.data[c.dataIndex] / SUM) >= 0.12
        }
      }
    },
    plugins: [ChartDataLabels, centerPlugin, glassShinePlugin]
  });
}


// ============================================
// 📌 সেকশন ১২: 3-Layer Concentric Doughnut Category Chart
// ✅ সব ৳ amount ও % → 2 decimal places
// ============================================
const CATEGORY_CHART_CUTOUT = 0.50;

// ✅ FIX: আগে Math.floor() থাকায় 63.30% → "৬৩.০০%" দেখাত (ভুল)।
// এখন float রিটার্ন করি — toBanglaNumberFixed() নিজেই 2-decimal-এ round করবে।
function _loanPercent(taken, repaid) {
  taken = Number(taken) || 0;
  repaid = Number(repaid) || 0;
  if (taken <= 0) return repaid > 0 ? 100 : 0;
  if (repaid <= 0) return 0;
  if (repaid >= taken - 0.004) return 100;
  const raw = (repaid / taken) * 100;
  return Math.min(100, Math.max(0, raw));
}

function drawCategoryChart(incomeData, expenseData) {
  const canvas = document.getElementById('categoryChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  incomeData = incomeData || {};
  expenseData = expenseData || {};

  const loanTaken = Number(incomeData['লোন গ্রহণ']) || 0;
  const loanRepaid = Number(expenseData['লোন পরিশোধ']) || 0;

  const pureIncomeCats = Object.keys(incomeData).filter(c => c !== 'লোন গ্রহণ');
  const pureExpenseCats = Object.keys(expenseData).filter(c => c !== 'লোন পরিশোধ');
  const pureIncomeValues = pureIncomeCats.map(c => Number(incomeData[c]) || 0);
  const pureExpenseValues = pureExpenseCats.map(c => Number(expenseData[c]) || 0);

  const totalIncomeAll = pureIncomeValues.reduce((s, v) => s + v, 0) + loanTaken;
  const totalExpenseAll = pureExpenseValues.reduce((s, v) => s + v, 0) + loanRepaid;
  const netBalance = totalIncomeAll - totalExpenseAll;

  const incomeColorMap = buildCategoryColorMap(pureIncomeCats, INCOME_SHADES);
  const expenseColorMap = buildCategoryColorMap(pureExpenseCats, EXPENSE_SHADES);

  let repaidPart = 0;
  let remainingPart = 0;
  if (loanTaken > 0) {
    repaidPart = Math.min(loanRepaid, loanTaken);
    remainingPart = Math.max(loanTaken - loanRepaid, 0);
    if (remainingPart < 0.005) remainingPart = 0;
  } else {
    repaidPart = loanRepaid;
  }

  const loanCats = [];
  const loanVals = [];
  const loanCols = [];
  if (repaidPart > 0) {
    loanCats.push('পরিশোধিত'); loanVals.push(repaidPart);
    loanCols.push(SPECIAL_CATEGORY_COLORS['লোন পরিশোধ']);
  }
  if (remainingPart > 0) {
    loanCats.push('বাকি লোন'); loanVals.push(remainingPart);
    loanCols.push(SPECIAL_CATEGORY_COLORS['লোন গ্রহণ']);
  }

  const loanPcts = [];
  if (loanCats.length === 2) {
    const p = _loanPercent(loanTaken, loanRepaid);
    loanPcts.push(p, 100 - p);
  } else if (loanCats.length === 1) {
    loanPcts.push(100);
  }

  const rings = [
    { name: 'আয়',  pos: 'বাইরে', legendColor: '#4caf50', minPct: 15,
      cats: pureIncomeCats,  values: pureIncomeValues,  colors: pureIncomeCats.map(c => incomeColorMap[c]) },
    { name: 'লোন', pos: 'মাঝে',  legendColor: SPECIAL_CATEGORY_COLORS['লোন গ্রহণ'], minPct: 5,
      cats: loanCats,        values: loanVals,           colors: loanCols, pcts: loanPcts },
    { name: 'ব্যয়', pos: 'ভেতরে', legendColor: '#f44336', minPct: 15,
      cats: pureExpenseCats, values: pureExpenseValues,  colors: pureExpenseCats.map(c => expenseColorMap[c]) }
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

  if (window._categoryChartInstance) {
    try { window._categoryChartInstance.destroy(); } catch (e) {}
    window._categoryChartInstance = null;
  }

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
      // ✅ 2 decimals
      const valueText = '৳' + toBanglaNumberFixed(netBalance);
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
      while (labelSize > 7) {
        c.font = `700 ${labelSize}px ${fontFamily}`;
        if (c.measureText(labelText).width <= maxW) break;
        labelSize -= 1;
      }

      c.font = `700 ${labelSize}px ${fontFamily}`;
      c.globalAlpha = 0.9;
      c.fillText(labelText, cx, cy - valueSize * 0.75);

      c.globalAlpha = 1;
      c.font = `800 ${valueSize}px ${fontFamily}`;
      c.fillText(valueText, cx, cy + labelSize * 0.6);
      c.restore();
    }
  };

  window._categoryChartInstance = new Chart(ctx, {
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
              // ✅ 2 decimals (loan ring-ও এখন uniform)
              const pctText = toBanglaNumberFixed(pct);
              return `${item.label}: ৳${toBanglaNumberFixed(v)} (${pctText}%)`;
            },
            afterLabel: (item) => {
              const isLoanRing = !!(rings[item.datasetIndex].pcts && rings[item.datasetIndex].pcts.length);
              return (isLoanRing && loanTaken > 0)
                ? `মোট লোন গ্রহণ: ৳${toBanglaNumberFixed(loanTaken)}`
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
          // ✅ % 2 decimals
          formatter: (value, c) => `${toBanglaNumberFixed(slicePct(c.datasetIndex, c.dataIndex))}%`
        }
      }
    },
    plugins: [ChartDataLabels, centerTextPlugin]
  });
}


// ============================================
// 📌 সেকশন ১৩: লোন সারসংক্ষেপ কার্ড
// ✅ সব ৳ amount ও % → 2 decimal places
// ============================================
function renderLoanCard(totalTaken, totalRepaid) {
  const container = document.getElementById('loanCardContainer');
  if (!container) return;

  const taken = Number(totalTaken) || 0;
  const repaid = Number(totalRepaid) || 0;
  const remaining = Math.max(taken - repaid, 0);
  const percent = _loanPercent(taken, repaid);

  const color = taken > 0 ? getColor(percent) : 'rgba(255,255,255,0.6)';
  const trackColor = 'rgba(255,255,255,0.18)';

  let headline, subline;
  if (taken === 0 && repaid === 0) {
    headline = 'কোনো লোন নেই';
    subline = 'লোন ফর্ম থেকে এন্ট্রি দিলে এখানে দেখাবে';
  } else if (remaining <= 0.004) {
    headline = '✅ সব লোন পরিশোধ';
    subline = 'কোনো বাকি নেই';
  } else {
    // ✅ 2 decimals
    headline = '৳ ' + toBanglaNumberFixed(remaining);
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
        <div class="loan-dash-bar" style="background:${trackColor};"><div class="loan-dash-fill" style="width:${percent}%; background:${color}; border-right:${percent > 0 && percent < 100 ? '3px solid #fff' : 'none'};"></div></div>
        <div class="loan-dash-percent" style="color:${color};">পরিশোধ হয়েছে ${toBanglaNumberFixed(percent)}%</div>
      </div>
      <div class="loan-dash-stats">
        <div class="loan-dash-stat">
          <span class="loan-dash-stat-label"><i class="fas fa-arrow-down"></i> লোন গ্রহণ</span>
          <span class="loan-dash-stat-value">৳ ${toBanglaNumberFixed(taken)}</span>
        </div>
        <div class="loan-dash-stat">
          <span class="loan-dash-stat-label"><i class="fas fa-arrow-up"></i> পরিশোধ</span>
          <span class="loan-dash-stat-value">৳ ${toBanglaNumberFixed(repaid)}</span>
        </div>
      </div>
    </div>
  `;
}


// ============================================
// 📌 সেকশন ১৪: infoBox Plugin
// ============================================
const infoBoxPlugin = {
  id: 'infoBox',
  afterDatasetsDraw(chart) {
    const info = chart.$info; if (!info) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales || !scales.x) return;
    ctx.save();
    try {
      const x = scales.x.getPixelForValue(info.index);
      if (typeof x === 'number' && !isNaN(x)) { ctx.setLineDash([2, 3]); ctx.strokeStyle = 'yellow'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, chartArea.top); ctx.lineTo(x, chartArea.bottom); ctx.stroke(); ctx.setLineDash([]); }

      ctx.font = 'bold 12px SolaimanLipi, Arial, sans-serif';
      const lineH = 18, padX = 10, padY = 6;
      const w = Math.max(...info.lines.map(l => ctx.measureText(l.text).width)) + padX * 2;
      const h = info.lines.length * lineH + padY * 2 - 4;
      const bx = chartArea.left + 6; const by = chartArea.top + 6;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, h, 10); else ctx.rect(bx, by, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.20)'; ctx.fill(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'; ctx.lineWidth = 1; ctx.stroke();

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      info.lines.forEach((l, i) => { ctx.fillStyle = l.color; ctx.fillText(l.text, bx + padX, by + padY + lineH * i + lineH / 2 - 2); });
    } catch (e) { console.error('infoBoxPlugin error:', e); } finally { ctx.restore(); }
  }
};


// ============================================
// 📌 সেকশন ১৫: লাইন চার্ট
// ✅ সব ৳ amount → 2 decimal places
// ============================================
let lineChartInstance = null;
let _lineChartDateData = null;
let _lineChartDays = 15;

function drawLineChart(dateData) {
  _lineChartDateData = dateData || {};
  _ensureDayButtons();
  _updateDayButtonsActive();
  _renderLineChart();
}

function _ensureDayButtons() {
  if (document.getElementById('chartDayToggle')) return;
  const card = document.querySelector('.line-chart-card');
  if (!card) return;

  const bar = document.createElement('div');
  bar.id = 'chartDayToggle';
  bar.style.cssText = 'display:flex; justify-content:center; gap:8px; padding:6px 0 10px; flex-shrink:0;';
  bar.innerHTML = `
    <button class="day-toggle-btn" data-days="7">৭ দিন</button>
    <button class="day-toggle-btn" data-days="15">১৫ দিন</button>
    <button class="day-toggle-btn" data-days="30">৩০ দিন</button>
  `;

  if (!document.getElementById('day-toggle-style')) {
    const s = document.createElement('style');
    s.id = 'day-toggle-style';
    s.textContent = `
      .day-toggle-btn {
        padding: 5px 14px; border-radius: 10px; cursor: pointer;
        font-family: 'SolaimanLipi', Arial, sans-serif;
        font-size: 12px; font-weight: 700;
        border: 1.5px solid rgba(255,255,255,0.35);
        background: rgba(255,255,255,0.10);
        color: rgba(255,255,255,0.85);
        transition: all 0.2s ease;
      }
      .day-toggle-btn:hover {
        background: rgba(255,255,255,0.22);
        color: #ffffff;
        transform: translateY(-1px);
      }
      .day-toggle-btn.active {
        background: rgba(59, 130, 246, 0.92);
        border-color: rgba(59, 130, 246, 1);
        color: #ffffff;
        box-shadow: 0 3px 10px rgba(59, 130, 246, 0.5);
      }
    `;
    document.head.appendChild(s);
  }

  card.insertBefore(bar, card.firstChild);

  bar.querySelectorAll('.day-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      _lineChartDays = parseInt(btn.dataset.days, 10);
      _updateDayButtonsActive();
      _renderLineChart();
    });
  });
}

function _updateDayButtonsActive() {
  document.querySelectorAll('.day-toggle-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.days, 10) === _lineChartDays);
  });
}

function _renderLineChart() {
  const canvas = document.getElementById('lineChart');
  if (!canvas) return;
  canvas.removeAttribute('height');
  canvas.removeAttribute('width');
  const ctx = canvas.getContext('2d');

  const dateData = _lineChartDateData || {};
  const allDates = Object.keys(dateData).sort((a, b) => parseDateSafe(a) - parseDateSafe(b));
  const sortedDates = allDates.slice(-_lineChartDays);

  const incomeData  = sortedDates.map(date => (dateData[date] && dateData[date].income)  || 0);
  const expenseData = sortedDates.map(date => (dateData[date] && dateData[date].expense) || 0);

  let incomeHidden = false, expenseHidden = false, remainingHidden = false;
  if (lineChartInstance && lineChartInstance.data && lineChartInstance.data.datasets &&
      lineChartInstance.data.datasets.length >= 3) {
    incomeHidden    = !lineChartInstance.isDatasetVisible(0);
    expenseHidden   = !lineChartInstance.isDatasetVisible(1);
    remainingHidden = !lineChartInstance.isDatasetVisible(2);
  }

  if (lineChartInstance) { try { lineChartInstance.destroy(); } catch (e) {} lineChartInstance = null; }

  if (sortedDates.length === 0) {
    lineChartInstance = new Chart(ctx, {
      type: 'line',
      data: { labels: ['কোনো ডাটা নেই'], datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'কোনো ডাটা নেই', color: '#ffffff', font: { size: 14 } }
        }
      }
    });
    setupSlider(dateData, sortedDates);
    return;
  }

  lineChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: sortedDates,
      datasets: [
        {
          label: 'আয়',
          data: incomeData,
          borderColor: '#4caf50',
          backgroundColor: 'transparent',
          pointBackgroundColor: '#4caf50',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.4,
          fill: false,
          borderWidth: 2.5,
          hidden: incomeHidden,
          order: 1
        },
        {
          label: 'ব্যয়',
          data: expenseData,
          borderColor: '#f44336',
          backgroundColor: 'transparent',
          pointBackgroundColor: '#f44336',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.4,
          fill: false,
          borderWidth: 2.5,
          hidden: expenseHidden,
          order: 2
        },
        {
          label: 'অবশিষ্ট',
          data: incomeData,
          borderColor: 'transparent',
          backgroundColor: 'rgba(59, 130, 246, 0.35)',
          pointRadius: 0,
          pointHoverRadius: 0,
          tension: 0.4,
          fill: { target: 1 },
          borderWidth: 0,
          hidden: remainingHidden,
          order: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 4, right: 6, bottom: 0, left: 0 } },
      interaction: { mode: 'index', axis: 'x', intersect: false },
      plugins: {
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          titleColor: '#ffffff',
          bodyColor: '#e5e7eb',
          borderColor: 'rgba(255,255,255,0.2)',
          borderWidth: 1,
          bodyFont: { size: 13 },
          titleFont: { size: 14, weight: 'bold' },
          padding: 12,
          filter: (item) => item.dataset.label !== 'অবশিষ্ট',
          callbacks: {
            title: (items) => items.length
              ? `তারিখ: ${convertToBanglaNumber(items[0].label)}`
              : '',
            label: (c) => {
              const val = Number(c.parsed.y) || 0;
              // ✅ 2 decimals
              return ` ${c.dataset.label}: ৳${toBanglaNumberFixed(val)}`;
            },
            footer: (items) => {
              if (items.length < 2) return '';
              const inc = items.find(it => it.dataset.label === 'আয়')?.parsed?.y;
              const exp = items.find(it => it.dataset.label === 'ব্যয়')?.parsed?.y;
              if (inc === undefined || exp === undefined) return '';
              const net = inc - exp;
              const sign = net < 0 ? '−' : '';
              // ✅ 2 decimals
              return `অবশিষ্ট: ${sign}৳${toBanglaNumberFixed(Math.abs(net))}`;
            }
          }
        },
        legend: {
          position: 'top',
          labels: {
            font: { family: 'SolaimanLipi, Arial', size: 12, weight: 'bold' },
            color: '#ffffff',
            padding: 10,
            boxWidth: 12,
            boxHeight: 12,
            usePointStyle: true,
            pointStyle: 'circle'
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#ffffff',
            font: { size: 10 },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 8
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            maxTicksLimit: 5,
            color: '#ffffff',
            font: { size: 10 },
            padding: 4,
            callback: function (value) {
              const num = Number(value) || 0;
              // ✅ 2 decimals in Bangla — no comma (main.js formatTaka-র মতো)
              return '৳' + toBanglaNumberFixed(Math.abs(num));
            }
          },
          grid: { color: 'rgba(255, 255, 255, 0.20)' }
        }
      }
    },
    plugins: [infoBoxPlugin]
  });

  setupSlider(dateData, sortedDates);
}


// ============================================
// 📌 সেকশন ১৬: স্লাইডার সেটআপ
// ✅ InfoBox lines → 2 decimal places
// ============================================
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
      index, lines: [
        { text: `তারিখ: ${convertToBanglaNumber(date)}`, color: '#ffffff' },
        // ✅ 2 decimals — আগে convertToBanglaNumber-এ bug ছিল (comma/decimal আসত না)
        { text: `আয়: ৳${toBanglaNumberFixed(income)}`, color: '#22c55e' },
        { text: `ব্যয়: ৳${toBanglaNumberFixed(expense)}`, color: '#ef4444' },
        { text: `অবশিষ্ট: ৳${toBanglaNumberFixed(income - expense)}`, color: '#3b82f6' }
      ]
    };
    lineChartInstance.update('none');
  });
  newSlider.dispatchEvent(new Event('input'));
}


// ============================================
// 📌 সেকশন ১৭: নাম্বার ফরম্যাটিং
// ============================================

// ✅ main.js-এর formatTaka() এর সাথে হুবহু একই লজিক
//   - 2 decimal places always (x.00)
//   - no comma grouping
//   - Bangla digits
//   - -0 → 0
function toBanglaNumberFixed(number) {
  let n = Number(number);
  if (!Number.isFinite(n)) n = 0;
  n = Math.round(n * 100) / 100;
  if (Object.is(n, -0)) n = 0;
  return convertToBanglaNumber(n.toFixed(2));
}

// পুরনো helper — count (যেমন "৩ টি") ও integer trend % এর জন্য (comma সহ, trailing zero ছাড়া)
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