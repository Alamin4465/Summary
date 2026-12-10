// ============================================
// firebase-config.js — Offline-friendly
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyAARMOWfVK5HNtoUkSd0rTXHvx_pLUG9pw",
  authDomain: "income-expenses-fe526.firebaseapp.com",
  projectId: "income-expenses-fe526",
  storageBucket: "income-expenses-fe526.firebasestorage.app",
  messagingSenderId: "1095511426817",
  appId: "1:1095511426817:web:117d3f6748ace7dfb0fd00"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// Auth persistence — reload-এও logged in থাকবে
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
  .then(() => console.log('✅ Auth persistence: LOCAL'))
  .catch(err => console.warn('⚠️ Auth persistence:', err.code));

// Offline persistence
db.enablePersistence({ synchronizeTabs: true })
  .then(() => console.log('✅ Offline persistence enabled'))
  .catch((err) => {
    if (err.code === 'failed-precondition') {
      console.warn('⚠️ Multiple tabs — persistence in first tab only');
    } else if (err.code === 'unimplemented') {
      console.warn('⚠️ Browser does not support offline persistence');
    } else {
      console.warn('⚠️ Persistence error:', err.code);
    }
  });