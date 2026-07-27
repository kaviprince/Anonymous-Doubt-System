const authSection = document.getElementById('authSection');
const verifySection = document.getElementById('verifySection');
const profileSection = document.getElementById('profileSection');
const dashboardSection = document.getElementById('dashboardSection');
const authTitle = document.getElementById('authTitle');
const authActionBtn = document.getElementById('authActionBtn');
const toggleAuthMode = document.getElementById('toggleAuthMode');
const authError = document.getElementById('authError');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const welcomeMsg = document.getElementById('welcomeMsg');
const logoutBtn = document.getElementById('logoutBtn');
const createGroupBtn = document.getElementById('createGroupBtn');
const subjectNameInput = document.getElementById('subjectName');
const maxStudentsInput = document.getElementById('maxStudents');
const createError = document.getElementById('createError');
const groupList = document.getElementById('groupList');

let isSignUpMode = false;

toggleAuthMode.addEventListener('click', () => {
  isSignUpMode = !isSignUpMode;
  authTitle.textContent = isSignUpMode ? 'Sign Up' : 'Log In';
  authActionBtn.textContent = isSignUpMode ? 'Sign Up' : 'Log In';
  toggleAuthMode.textContent = isSignUpMode
    ? 'Already have an account? Log in'
    : 'Need an account? Sign up';
  authError.textContent = '';
});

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

logoutBtn.addEventListener('click', () => auth.signOut());

auth.onAuthStateChanged(async (user) => {
  if (!user) {
    authSection.style.display = 'block';
    verifySection.style.display = 'none';
    profileSection.style.display = 'none';
    dashboardSection.style.display = 'none';
    return;
  }
  checkAuthState(user);
});

async function checkAuthState(user) {
  authSection.style.display = 'none';

  if (!user.emailVerified) {
    verifySection.style.display = 'block';
    profileSection.style.display = 'none';
    dashboardSection.style.display = 'none';
    return;
  }
  verifySection.style.display = 'none';

  const profileDoc = await db.collection('teachers').doc(user.uid).get();

  if (!profileDoc.exists) {
    profileSection.style.display = 'block';
    dashboardSection.style.display = 'none';
  } else {
    profileSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    welcomeMsg.textContent = `Logged in as ${profileDoc.data().fullName}`;
    loadGroups(user.uid);
  }
}

document.getElementById('saveProfileBtn').addEventListener('click', async () => {
  const fullName = document.getElementById('fullName').value.trim();
  const profession = document.getElementById('profession').value.trim();
  const contactNo = document.getElementById('contactNo').value.trim();
  const profileError = document.getElementById('profileError');
  profileError.textContent = '';

  if (!fullName) {
    profileError.textContent = 'Full name is required.';
    return;
  }

  const user = auth.currentUser;
  if (!user) return;

  try {
    await db.collection('teachers').doc(user.uid).set({
      fullName: fullName,
      profession: profession,
      contactNo: contactNo,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    profileSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    welcomeMsg.textContent = `Logged in as ${fullName}`;
    loadGroups(user.uid);
  } catch (err) {
    console.error(err);
    profileError.textContent = '❌ Could not save profile. Try again.';
  }
});

// --- Generators ---
function generateJoinCode(subjectName) {
  const prefix = subjectName
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6) || 'GROUP';
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${random}`;
}

function generatePassword() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

function generateInchargeCode() {
  return 'INC-' + Math.random().toString(36).substring(2, 7).toUpperCase();
}

// --- Create a new group ---
createGroupBtn.addEventListener('click', async () => {
  const subjectName = subjectNameInput.value.trim();
  const maxStudents = maxStudentsInput.value ? parseInt(maxStudentsInput.value, 10) : null;
  createError.textContent = '';

  if (!subjectName) {
    createError.textContent = 'Please enter a subject/class name.';
    return;
  }

  const user = auth.currentUser;
  if (!user) return;

  const joinCode = generateJoinCode(subjectName);
  const joinPassword = generatePassword();
  const inchargeCode = generateInchargeCode();

  try {
    await db.collection('groups').add({
      teacherId: user.uid,
      subjectName: subjectName,
      joinCode: joinCode,
      joinPassword: joinPassword,
      inchargeCode: inchargeCode,
      inchargeId: null,
      maxStudents: maxStudents,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    subjectNameInput.value = '';
    maxStudentsInput.value = '';
  } catch (err) {
    console.error(err);
    createError.textContent = '❌ Could not create group. Try again.';
  }
});

// --- Share helpers: use native share sheet if available, else copy to clipboard ---
function shareText(title, text, btnLabel) {
  if (navigator.share) {
    navigator.share({ title, text }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text).then(() => {
      alert(`${btnLabel} details copied to clipboard!\n\n${text}`);
    });
  }
}

function shareWithStudents(subjectName, joinCode, joinPassword) {
  const text = `Join "${subjectName}" on Anonymous Doubt Box!\n\nJoin Code: ${joinCode}\nPassword: ${joinPassword}\n\nGo to the Student page and enter these to request to join.`;
  shareText(`Join ${subjectName}`, text, 'Student');
}

function shareWithIncharge(subjectName, joinCode, inchargeCode) {
  const text = `You've been asked to be Class Incharge for "${subjectName}" on Anonymous Doubt Box.\n\nJoin Code: ${joinCode}\nIncharge Code: ${inchargeCode}\n\nGo to the Incharge page and enter these to link your account.`;
  shareText(`Incharge access for ${subjectName}`, text, 'Incharge');
}

// --- Copy to clipboard helper ---
function copyToClipboard(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = original), 1500);
  });
}

// --- Load and display this teacher's groups, with stats + roster + pending requests ---
function loadGroups(uid) {
  db.collection('groups')
    .where('teacherId', '==', uid)
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        groupList.innerHTML = '<p>No groups yet. Create one above!</p>';
        return;
      }

      groupList.innerHTML = '';
      snapshot.forEach((doc) => {
        const data = doc.data();
        const item = document.createElement('div');
        item.className = 'group-item';
        item.innerHTML = `
          <div style="width:100%;">
            <div class="group-name">${escapeHtml(data.subjectName)}</div>
            <div class="credential-row">
              <span class="cred-label">Code:</span>
              <span class="join-code">${escapeHtml(data.joinCode)}</span>
              <button class="copy-btn" data-copy="${escapeHtml(data.joinCode)}">Copy</button>
            </div>
            <div class="credential-row">
              <span class="cred-label">Password:</span>
              <span class="join-code join-code-alt">${escapeHtml(data.joinPassword || '—')}</span>
              <button class="copy-btn" data-copy="${escapeHtml(data.joinPassword || '')}">Copy</button>
            </div>
            <div class="credential-row">
              <span class="cred-label">Incharge code:</span>
              <span class="join-code join-code-incharge">${escapeHtml(data.inchargeCode || '—')}</span>
              <button class="copy-btn" data-copy="${escapeHtml(data.inchargeCode || '')}">Copy</button>
            </div>
            ${data.maxStudents ? `<p class="cred-hint">Max students: ${data.maxStudents}</p>` : ''}
            <div class="share-row">
              <button class="share-btn" onclick='shareWithStudents(${JSON.stringify(data.subjectName)}, ${JSON.stringify(data.joinCode)}, ${JSON.stringify(data.joinPassword)})'>📤 Share with Students</button>
              <button class="share-btn share-btn-incharge" onclick='shareWithIncharge(${JSON.stringify(data.subjectName)}, ${JSON.stringify(data.joinCode)}, ${JSON.stringify(data.inchargeCode)})'>📤 Share with Incharge</button>
            </div>
            <div class="stats-row" id="stats-${doc.id}">Loading stats...</div>
            <a class="open-link" href="group.html?id=${doc.id}" style="display:inline-block; margin-top:10px;">Open Doubts & Requests</a>
          </div>
        `;
        groupList.appendChild(item);
        loadStats(doc.id);
      });

      // Wire up copy buttons (event delegation would be cleaner, but this is simple for a beginner project)
      groupList.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', () => copyToClipboard(btn.dataset.copy, btn));
      });
    });
}

// --- Load received/replied counts for a group ---
async function loadStats(groupId) {
  const statsEl = document.getElementById(`stats-${groupId}`);
  if (!statsEl) return;

  try {
    const doubtsSnap = await db.collection('groups').doc(groupId).collection('doubts').get();
    const received = doubtsSnap.size;
    const replied = doubtsSnap.docs.filter(d => !!d.data().reply).length;

    const pendingSnap = await db.collection('groups').doc(groupId).collection('joinRequests')
      .where('status', '==', 'pending').get();

    statsEl.innerHTML = `
      <span class="stat-pill">📥 ${received} received</span>
      <span class="stat-pill stat-pill-green">✅ ${replied} replied</span>
      ${pendingSnap.size > 0 ? `<span class="stat-pill stat-pill-orange">⏳ ${pendingSnap.size} pending</span>` : ''}
    `;
  } catch (err) {
    console.error(err);
    statsEl.textContent = '';
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
