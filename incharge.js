const authSection = document.getElementById('authSection');
const verifySection = document.getElementById('verifySection');
const dashboardSection = document.getElementById('dashboardSection');
const authTitle = document.getElementById('authTitle');
const authActionBtn = document.getElementById('authActionBtn');
const toggleAuthMode = document.getElementById('toggleAuthMode');
const authError = document.getElementById('authError');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const welcomeMsg = document.getElementById('welcomeMsg');
const logoutBtn = document.getElementById('logoutBtn');
const linkJoinCodeInput = document.getElementById('linkJoinCode');
const linkInchargeCodeInput = document.getElementById('linkInchargeCode');
const linkBtn = document.getElementById('linkBtn');
const linkError = document.getElementById('linkError');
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

auth.onAuthStateChanged((user) => {
  if (!user) {
    authSection.style.display = 'block';
    verifySection.style.display = 'none';
    dashboardSection.style.display = 'none';
    return;
  }
  checkAuthState(user);
});

function checkAuthState(user) {
  authSection.style.display = 'none';

  if (!user.emailVerified) {
    verifySection.style.display = 'block';
    dashboardSection.style.display = 'none';
    return;
  }
  verifySection.style.display = 'none';
  dashboardSection.style.display = 'block';
  welcomeMsg.textContent = `Logged in as ${user.email}`;
  loadLinkedGroups(user.uid);
}

// --- Link this Incharge account to a subject using join code + incharge code ---
linkBtn.addEventListener('click', async () => {
  const joinCode = linkJoinCodeInput.value.trim().toUpperCase();
  const inchargeCode = linkInchargeCodeInput.value.trim().toUpperCase();
  linkError.textContent = '';

  if (!joinCode || !inchargeCode) {
    linkError.textContent = 'Please enter both codes.';
    return;
  }

  const user = auth.currentUser;
  if (!user) return;

  linkBtn.disabled = true;
  linkBtn.textContent = 'Linking...';

  try {
    const snapshot = await db.collection('groups')
      .where('joinCode', '==', joinCode)
      .limit(1)
      .get();

    if (snapshot.empty) {
      linkError.textContent = '❌ Invalid join code.';
      linkBtn.disabled = false;
      linkBtn.textContent = 'Link Subject';
      return;
    }

    const groupDoc = snapshot.docs[0];
    const groupData = groupDoc.data();

    if ((groupData.inchargeCode || '').toUpperCase() !== inchargeCode) {
      linkError.textContent = '❌ Incorrect incharge code.';
      linkBtn.disabled = false;
      linkBtn.textContent = 'Link Subject';
      return;
    }

    if (groupData.inchargeId && groupData.inchargeId !== user.uid) {
      linkError.textContent = '❌ This subject already has a Class Incharge assigned.';
      linkBtn.disabled = false;
      linkBtn.textContent = 'Link Subject';
      return;
    }

    await db.collection('groups').doc(groupDoc.id).update({
      inchargeId: user.uid
    });

    linkJoinCodeInput.value = '';
    linkInchargeCodeInput.value = '';
  } catch (err) {
    console.error(err);
    linkError.textContent = '❌ Something went wrong. Try again.';
  } finally {
    linkBtn.disabled = false;
    linkBtn.textContent = 'Link Subject';
  }
});

// --- Load subjects this Incharge is linked to ---
function loadLinkedGroups(uid) {
  db.collection('groups')
    .where('inchargeId', '==', uid)
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        groupList.innerHTML = '<p>No subjects linked yet. Use the form above.</p>';
        return;
      }

      groupList.innerHTML = '';
      snapshot.forEach((doc) => {
        const data = doc.data();
        const item = document.createElement('div');
        item.className = 'group-item';
        item.innerHTML = `
          <div class="group-name">${escapeHtml(data.subjectName)}</div>
          <a class="open-link" href="group.html?id=${doc.id}">Open</a>
        `;
        groupList.appendChild(item);
      });
    });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
