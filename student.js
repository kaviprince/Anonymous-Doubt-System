const authSection = document.getElementById('authSection');
const verifySection = document.getElementById('verifySection');
const profileSection = document.getElementById('profileSection');
const joinSection = document.getElementById('joinSection');
const mySubjectsSection = document.getElementById('mySubjectsSection');
const mySubjectsList = document.getElementById('mySubjectsList');

const authTitle = document.getElementById('authTitle');
const authActionBtn = document.getElementById('authActionBtn');
const toggleAuthMode = document.getElementById('toggleAuthMode');
const authError = document.getElementById('authError');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

const fullNameInput = document.getElementById('fullName');
const rollNumberInput = document.getElementById('rollNumber');
const studentClassInput = document.getElementById('studentClass');
const sectionInput = document.getElementById('section');
const yearInput = document.getElementById('year');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const profileError = document.getElementById('profileError');

const welcomeMsg = document.getElementById('welcomeMsg');
const logoutBtn = document.getElementById('logoutBtn');
const joinCodeInput = document.getElementById('joinCode');
const joinPasswordInput = document.getElementById('joinPassword');
const joinBtn = document.getElementById('joinBtn');
const joinError = document.getElementById('joinError');

let isSignUpMode = false;

// --- Toggle Login / Sign up ---
toggleAuthMode.addEventListener('click', () => {
  isSignUpMode = !isSignUpMode;
  authTitle.textContent = isSignUpMode ? 'Sign Up' : 'Log In';
  authActionBtn.textContent = isSignUpMode ? 'Sign Up' : 'Log In';
  toggleAuthMode.textContent = isSignUpMode
    ? 'Already have an account? Log in'
    : 'Need an account? Sign up';
  authError.textContent = '';
});

// --- Login or Sign up ---
authActionBtn.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  authError.textContent = '';

  if (!email || !password) {
    authError.textContent = 'Please enter both email and password.';
    return;
  }

  try {
    if (isSignUpMode) {
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      await cred.user.sendEmailVerification();
    } else {
      await auth.signInWithEmailAndPassword(email, password);
    }
  } catch (err) {
    authError.textContent = '❌ ' + err.message;
  }
});

// --- Forgot Password ---
document.getElementById('forgotPasswordBtn').addEventListener('click', async () => {
  const email = emailInput.value.trim();
  authError.textContent = '';

  if (!email) {
    authError.textContent = 'Enter your email above first, then click "Forgot password?".';
    return;
  }

  try {
    await auth.sendPasswordResetEmail(email);
    authError.style.color = 'var(--confirm)';
    authError.textContent = '✅ Password reset email sent. Check your inbox.';
  } catch (err) {
    authError.style.color = '';
    authError.textContent = '❌ ' + err.message;
  }
});

// --- Resend / check verification ---
document.getElementById('resendVerifyBtn').addEventListener('click', async () => {
  const verifyError = document.getElementById('verifyError');
  try {
    await auth.currentUser.sendEmailVerification();
    verifyError.style.color = 'var(--confirm)';
    verifyError.textContent = '✅ Verification email resent.';
  } catch (err) {
    verifyError.style.color = '';
    verifyError.textContent = '❌ ' + err.message;
  }
});

document.getElementById('checkVerifyBtn').addEventListener('click', async () => {
  const verifyError = document.getElementById('verifyError');
  await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) {
    checkAuthState(auth.currentUser);
  } else {
    verifyError.textContent = '❌ Not verified yet. Please click the link in your email first.';
  }
});

// --- Logout ---
logoutBtn.addEventListener('click', () => auth.signOut());

// --- React to login state: check verification, then check if profile exists ---
auth.onAuthStateChanged(async (user) => {
  if (!user) {
    authSection.style.display = 'block';
    verifySection.style.display = 'none';
    profileSection.style.display = 'none';
    joinSection.style.display = 'none';
    mySubjectsSection.style.display = 'none';
    return;
  }
  checkAuthState(user);
});

async function checkAuthState(user) {
  authSection.style.display = 'none';

  if (!user.emailVerified) {
    verifySection.style.display = 'block';
    profileSection.style.display = 'none';
    joinSection.style.display = 'none';
    mySubjectsSection.style.display = 'none';
    return;
  }
  verifySection.style.display = 'none';

  const profileDoc = await db.collection('students').doc(user.uid).get();

  if (!profileDoc.exists) {
    profileSection.style.display = 'block';
    joinSection.style.display = 'none';
  } else {
    profileSection.style.display = 'none';
    joinSection.style.display = 'block';
    const streak = profileDoc.data().currentStreak || 0;
    welcomeMsg.textContent = `Logged in as ${profileDoc.data().fullName}` + (streak > 0 ? ` — 🔥 ${streak} day streak` : '');
    mySubjectsSection.style.display = 'block';
    loadMySubjects(user.uid);
  }
}

// --- Save profile ---
saveProfileBtn.addEventListener('click', async () => {
  const fullName = fullNameInput.value.trim();
  const rollNumber = rollNumberInput.value.trim();
  const studentClass = studentClassInput.value.trim();
  const section = sectionInput.value.trim();
  const year = yearInput.value.trim();
  profileError.textContent = '';

  if (!fullName || !rollNumber) {
    profileError.textContent = 'Name and Roll Number are required.';
    return;
  }

  const user = auth.currentUser;
  if (!user) return;

  saveProfileBtn.disabled = true;
  saveProfileBtn.textContent = 'Saving...';

  try {
    await db.collection('students').doc(user.uid).set({
      fullName: fullName,
      rollNumber: rollNumber,
      class: studentClass,
      section: section,
      year: year,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    profileSection.style.display = 'none';
    joinSection.style.display = 'block';
    welcomeMsg.textContent = `Logged in as ${fullName}`;
    mySubjectsSection.style.display = 'block';
    loadMySubjects(user.uid);
  } catch (err) {
    console.error(err);
    profileError.textContent = '❌ Could not save profile. Try again.';
  } finally {
    saveProfileBtn.disabled = false;
    saveProfileBtn.textContent = 'Save & Continue';
  }
});

// --- Join a subject with code + password ---
joinBtn.addEventListener('click', async () => {
  const code = joinCodeInput.value.trim().toUpperCase();
  const password = joinPasswordInput.value.trim().toUpperCase();
  joinError.textContent = '';

  if (!code || !password) {
    joinError.textContent = 'Please enter both the join code and password.';
    return;
  }

  joinBtn.disabled = true;
  joinBtn.textContent = 'Checking...';

  try {
    const snapshot = await db.collection('groups')
      .where('joinCode', '==', code)
      .limit(1)
      .get();

    if (snapshot.empty) {
      joinError.textContent = '❌ Invalid join code.';
      joinBtn.disabled = false;
      joinBtn.textContent = 'Join Subject';
      return;
    }

    const groupDoc = snapshot.docs[0];
    const groupData = groupDoc.data();

    if ((groupData.joinPassword || '').toUpperCase() !== password) {
      joinError.textContent = '❌ Incorrect password.';
      joinBtn.disabled = false;
      joinBtn.textContent = 'Join Subject';
      return;
    }

    // Create (or reuse) a join request instead of granting instant access
    const user = auth.currentUser;
    const profileDoc = await db.collection('students').doc(user.uid).get();
    const profile = profileDoc.data();

    const requestRef = db.collection('groups').doc(groupDoc.id).collection('joinRequests').doc(user.uid);
    const existingRequest = await requestRef.get();

    if (!existingRequest.exists) {
      await requestRef.set({
        studentUid: user.uid,
        studentName: profile.fullName,
        studentRoll: profile.rollNumber,
        status: 'pending',
        requestedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    window.location.href = `group.html?id=${groupDoc.id}`;
  } catch (err) {
    console.error(err);
    joinError.textContent = '❌ Something went wrong. Try again.';
    joinBtn.disabled = false;
    joinBtn.textContent = 'Join Subject';
  }
});

joinPasswordInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') joinBtn.click();
});

// --- Load every subject this student has requested/joined, across all teachers ---
// Uses a Firestore "collection group" query. If this is the very first time it
// runs, Firestore may show a console error with a link to create a free index —
// click that link once and it'll work from then on.
function loadMySubjects(uid) {
  db.collectionGroup('joinRequests')
    .where('studentUid', '==', uid)
    .onSnapshot(async (snapshot) => {
      if (snapshot.empty) {
        mySubjectsList.innerHTML = '<p>You haven\'t joined any subjects yet.</p>';
        return;
      }

      mySubjectsList.innerHTML = '';
      for (const reqDoc of snapshot.docs) {
        const reqData = reqDoc.data();
        const groupRef = reqDoc.ref.parent.parent; // groups/{groupId}
        const groupDoc = await groupRef.get();
        const groupData = groupDoc.data();
        if (!groupData) continue;

        const statusLabel = reqData.status === 'accepted'
          ? '<span class="stat-pill stat-pill-green">✅ Joined</span>'
          : reqData.status === 'pending'
          ? '<span class="stat-pill stat-pill-orange">⏳ Pending</span>'
          : '<span class="stat-pill">❌ Declined</span>';

        const row = document.createElement('div');
        row.className = 'group-item';
        row.innerHTML = `
          <div>
            <div class="group-name">${escapeHtml(groupData.subjectName)}</div>
            ${statusLabel}
          </div>
          ${reqData.status === 'accepted' ? `<a class="open-link" href="group.html?id=${groupRef.id}">Open</a>` : ''}
        `;
        mySubjectsList.appendChild(row);
      }
    });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
