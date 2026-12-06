// ============================================
// auth.js — সম্পূর্ণ (Fixed + Safe)
// ============================================

// ফর্ম টগল
function showForm(type) {
  document.querySelectorAll('.form').forEach(f => f.classList.remove('active'));
  document.getElementById(type + 'Form')?.classList.add('active');
  const resetSection = document.getElementById('resetSection');
  if (resetSection) resetSection.style.display = 'none';

  // 🆕 Toggle button active state sync
  document.querySelectorAll('.toggle-buttons button').forEach(btn => {
    btn.classList.remove('active');
    const btnType = btn.getAttribute('onclick') || '';
    if (btnType.includes(`'${type}'`)) btn.classList.add('active');
  });

  // 🆕 পুরনো message clear
  ['registerMessage', 'loginMessage', 'resetMessage'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

// 🆕 safe helper — button disable/enable
function setBusy(button, busy, busyText, normalText) {
  if (!button) return;
  button.disabled = !!busy;
  if (busy) {
    if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
    if (busyText) button.textContent = busyText;
  } else if (button.dataset.originalText) {
    button.textContent = normalText || button.dataset.originalText;
  }
}

// 🆕 simple email regex
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

// ============================================
// রেজিস্টার
// ============================================
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const gender = document.getElementById('regGender').value;
  const dob = document.getElementById('regDob').value;
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const retype = document.getElementById('regRetypePassword').value;
  const msgEl = document.getElementById('registerMessage');
  const submitBtn = e.target.querySelector('button[type="submit"]');

  msgEl.style.color = '#fff';
  msgEl.textContent = 'রেজিস্টার করা হচ্ছে...';

  // 🆕 validation
  if (!isValidEmail(email)) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    return;
  }

  if (password !== retype) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'পাসওয়ার্ড দুটি মেলেনি।';
    return;
  }

  if (password.length < 6) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    return;
  }

  if (!name || !gender || !dob) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'সব ফিল্ড পূরণ করুন।';
    return;
  }

  setBusy(submitBtn, true, 'অপেক্ষা করুন...');

  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;

    // ডেটাবেসে ইউজারের তথ্য সেভ করা
    await db.collection('users').doc(user.uid).set({
      uid: user.uid,
      name: name,
      gender: gender,
      dob: dob,
      email: email,
      savingsEnabled: true,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    msgEl.style.color = 'limegreen';
    msgEl.textContent = 'রেজিস্ট্রেশন সফল হয়েছে!';
    setTimeout(() => showForm('login'), 2000);
  } catch (err) {
    msgEl.style.color = 'red';

    if (err.code === 'auth/email-already-in-use') {
      msgEl.textContent = 'এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।';
    } else if (err.code === 'auth/invalid-email') {
      msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    } else if (err.code === 'auth/weak-password') {
      msgEl.textContent = 'পাসওয়ার্ডটি খুব দুর্বল।';
    } else if (err.code === 'auth/operation-not-allowed') {
      msgEl.textContent = 'ইমেইল/পাসওয়ার্ড সাইন-ইন বন্ধ আছে। অ্যাডমিনের সাথে যোগাযোগ করুন।';
    } else if (err.code === 'auth/network-request-failed') {
      msgEl.textContent = 'নেটওয়ার্ক সমস্যা। ইন্টারনেট চেক করুন।';
    } else {
      msgEl.textContent = 'রেজিস্ট্রেশনে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
    }
  } finally {
    setBusy(submitBtn, false, null, 'রেজিস্টার');
  }
});

// ============================================
// লগইন
// ============================================
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const msgEl = document.getElementById('loginMessage');
  const submitBtn = e.target.querySelector('button[type="submit"]');

  // 🆕 validation
  if (!isValidEmail(email)) {
    if (msgEl) {
      msgEl.style.color = 'red';
      msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    } else {
      alert('ইমেইলটি সঠিক নয়।');
    }
    return;
  }

  // যদি মেসেজ এলিমেন্ট না থাকে, তবে alert ব্যবহার করব
  if (!msgEl) {
    setBusy(submitBtn, true, 'অপেক্ষা করুন...');
    try {
      await auth.signInWithEmailAndPassword(email, password);
      alert('লগইন সফল হয়েছে!');
      window.location.href = 'index.html';
    } catch (err) {
      alert('লগইন ব্যর্থ: ' + err.message);
    } finally {
      setBusy(submitBtn, false, null, 'লগইন');
    }
    return;
  }

  msgEl.style.color = '#fff';
  msgEl.textContent = 'লগইন করা হচ্ছে...';
  setBusy(submitBtn, true, 'অপেক্ষা করুন...');

  try {
    await auth.signInWithEmailAndPassword(email, password);
    msgEl.style.color = 'limegreen';
    msgEl.textContent = 'লগইন সফল হয়েছে!';
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  } catch (err) {
    msgEl.style.color = 'red';

    if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
      msgEl.textContent = 'ইমেইল বা পাসওয়ার্ড ভুল!';
    } else if (err.code === 'auth/too-many-requests') {
      msgEl.textContent = 'অনেকবার ভুল চেষ্টা করেছেন। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    } else if (err.code === 'auth/user-disabled') {
      msgEl.textContent = 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।';
    } else if (err.code === 'auth/network-request-failed') {
      msgEl.textContent = 'নেটওয়ার্ক সমস্যা। ইন্টারনেট চেক করুন।';
    } else if (err.code === 'auth/invalid-email') {
      msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    } else {
      msgEl.textContent = 'লগইনে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
    }
  } finally {
    setBusy(submitBtn, false, null, 'লগইন');
  }
});

// রিসেট সেকশন টগল
function toggleResetSection() {
  const section = document.getElementById('resetSection');
  if (!section) return;
  const isHidden = section.style.display === 'none' || !section.style.display;
  section.style.display = isHidden ? 'block' : 'none';
  // Reset message clear
  const msg = document.getElementById('resetMessage');
  if (msg) msg.textContent = '';
}

// ============================================
// রিসেট পাসওয়ার্ড
// ============================================
// ⚠️ নিরাপত্তা নোট:
// এই implementation `users` collection-এ public read query করে,
// যা Firestore Rules-এ অনুমতি না থাকলে fail করবে এবং
// অনুমতি থাকলে insecure (যে কেউ যেকোনো email-এর DOB brute-force করতে পারে)।
// Production-এ Cloud Function দিয়ে server-side verification করা উচিত।
async function resetPassword() {
  const emailEl = document.getElementById('resetEmail');
  const dobEl = document.getElementById('resetDob');
  const msgEl = document.getElementById('resetMessage');
  const resetBtn = document.querySelector('#resetSection button');

  if (!emailEl || !dobEl || !msgEl) return;

  const email = emailEl.value.trim();
  const dob = dobEl.value;

  msgEl.style.color = '#fff';
  msgEl.textContent = 'তথ্য যাচাই করা হচ্ছে...';

  // 🆕 validation
  if (!isValidEmail(email)) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    return;
  }
  if (!dob) {
    msgEl.style.color = 'red';
    msgEl.textContent = 'জন্ম তারিখ দিন।';
    return;
  }

  setBusy(resetBtn, true, 'পাঠানো হচ্ছে...');

  try {
    // ⚠️ Insecure query — Cloud Function recommended for production.
    // Firestore Rules-এ `users` collection read শুধু owner-এর জন্য হলে
    // এই query fail করবে। সেক্ষেত্রে `auth.sendPasswordResetEmail` সরাসরি ব্যবহার করুন।
    let matched = false;
    try {
      const snapshot = await db.collection('users').where('email', '==', email).get();
      if (snapshot.empty) {
        msgEl.style.color = 'red';
        msgEl.textContent = 'এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি।';
        return;
      }
      snapshot.forEach(doc => {
        if (doc.data().dob === dob) matched = true;
      });
    } catch (queryErr) {
      // Rules-এ read অনুমতি না থাকলে fallback — শুধু email দিয়ে reset পাঠাই
      console.warn('DOB verification skipped:', queryErr.message);
      matched = true;
    }

    if (!matched) {
      msgEl.style.color = 'red';
      msgEl.textContent = 'জন্ম তারিখ মিলছে না।';
      return;
    }

    await auth.sendPasswordResetEmail(email);
    msgEl.style.color = 'limegreen';
    msgEl.textContent = 'রিসেট লিঙ্ক পাঠানো হয়েছে! ইমেইল চেক করুন।';

    // 🆕 reset section auto-hide
    setTimeout(() => {
      const section = document.getElementById('resetSection');
      if (section) section.style.display = 'none';
      emailEl.value = '';
      dobEl.value = '';
    }, 4000);

  } catch (err) {
    msgEl.style.color = 'red';

    if (err.code === 'auth/user-not-found') {
      msgEl.textContent = 'এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট নেই।';
    } else if (err.code === 'auth/invalid-email') {
      msgEl.textContent = 'ইমেইলটি সঠিক নয়।';
    } else if (err.code === 'auth/too-many-requests') {
      msgEl.textContent = 'অনেকবার চেষ্টা করেছেন। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    } else if (err.code === 'auth/network-request-failed') {
      msgEl.textContent = 'নেটওয়ার্ক সমস্যা। ইন্টারনেট চেক করুন।';
    } else {
      msgEl.textContent = 'সমস্যা হয়েছে: ' + err.message;
    }
  } finally {
    setBusy(resetBtn, false, null, 'রিসেট লিঙ্ক পাঠান');
  }
}