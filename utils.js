// ============================================
// utils.js — Shared Helper Functions
// সমস্ত duplicate ফাংশন এক জায়গায়
// ============================================

(function (global) {
  'use strict';

  const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const BANGLA_MONTHS = [
    'জানুয়ারী', 'ফেব্রুয়ারী', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
  ];

  // ============================================
  // ১. ইংরেজি ডিজিট → বাংলা ডিজিট (কোনো formatting ছাড়া)
  // convertToBanglaNumber('2024-01-15') → '২০২৪-০১-১৫'
  // ============================================
  function convertToBanglaNumber(input) {
    if (input === null || input === undefined) return '';
    return String(input).replace(/\d/g, d => BANGLA_DIGITS[d]);
  }

  // ============================================
  // ২. সংখ্যা → বাংলা (comma-formatted, 2 decimal)
  // toBanglaNumber(1234567.5) → '১২,৩৪,৫৬৭.৫'
  // ============================================
  function toBanglaNumber(number) {
    if (typeof number !== 'number') number = parseFloat(number);
    if (!Number.isFinite(number)) number = 0;
    const isNegative = number < 0;
    const rounded = Math.round(Math.abs(number) * 100) / 100;
    const [intPart, decPart] = String(rounded).split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let result = formattedInt.replace(/\d/g, d => BANGLA_DIGITS[d]);
    if (decPart) result += '.' + decPart.replace(/\d/g, d => BANGLA_DIGITS[d]);
    return (isNegative ? '-' : '') + result;
  }

  // ============================================
  // ৩. সংখ্যা → বাংলা (comma ছাড়া, শুধু digit replace)
  // from.js-এ ব্যবহৃত formatBanglaNumber-এর সমান
  // formatBanglaNumber(1234) → '১২৩৪'
  // ============================================
  function formatBanglaNumber(number) {
    return String(number == null ? '' : number).replace(/[0-9]/g, d => BANGLA_DIGITS[d]);
  }

  // ============================================
  // ৪. HTML escape (XSS protection)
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
  // ৫. তারিখ → বাংলা ফরম্যাট
  // formatDateToBangla('2024-01-15') → '১৫ জানুয়ারী ২০২৪'
  // ============================================
  function formatDateToBangla(dateStr) {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    const year = formatBanglaNumber(parts[0]);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = formatBanglaNumber(parts[2]);
    if (monthIdx < 0 || monthIdx > 11 || isNaN(monthIdx)) return dateStr;
    return `${day} ${BANGLA_MONTHS[monthIdx]} ${year}`;
  }

  // ============================================
  // ৬. Safe date parser (chart sorting-এর জন্য)
  // ============================================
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

  // ============================================
  // ৭. Safe numeric parse (NaN/undefined → 0)
  // ============================================
  function safeNumber(val) {
    const n = typeof val === 'number' ? val : parseFloat(val);
    return Number.isFinite(n) ? n : 0;
  }

  // ============================================
  // Global export — আগের ফাংশন নাম রাখা হয়েছে
  // যাতে অন্য ফাইল থেকে call ভাঙবে না
  // ============================================
  global.toBanglaNumber = toBanglaNumber;
  global.formatBanglaNumber = formatBanglaNumber;
  global.convertToBanglaNumber = convertToBanglaNumber;
  global.escapeHtml = escapeHtml;
  global.formatDateToBangla = formatDateToBangla;
  global.parseDateSafe = parseDateSafe;
  global.safeNumber = safeNumber;

})(typeof window !== 'undefined' ? window : globalThis);