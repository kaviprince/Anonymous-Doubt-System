const params = new URLSearchParams(window.location.search);
const groupId = params.get('id');

const groupTitle = document.getElementById('groupTitle');
const roleLabel = document.getElementById('roleLabel');
const askSection = document.getElementById('askSection');
const waitingSection = document.getElementById('waitingSection');
const waitingTitle = document.getElementById('waitingTitle');
const waitingText = document.getElementById('waitingText');
const requestsSection = document.getElementById('requestsSection');
const shareSection = document.getElementById('shareSection');
const requestList = document.getElementById('requestList');
const rosterSection = document.getElementById('rosterSection');
const rosterList = document.getElementById('rosterList');
const doubtsSection = document.getElementById('doubtsSection');
const doubtText = document.getElementById('doubtText');
const submitBtn = document.getElementById('submitBtn');
const statusMsg = document.getElementById('statusMsg');
const doubtList = document.getElementById('doubtList');

let viewerRole = 'guest'; // 'teacher' | 'incharge' | 'student' | 'guest'
let groupData = null;
let currentStudentProfile = null;
let myAnonName = null; // this student's AI nickname for this subject

if (!groupId) {
  groupTitle.textContent = '❌ No group specified';
} else {
  init();
}

async function init() {
  const groupDoc = await db.collection('groups').doc(groupId).get();

  if (!groupDoc.exists) {
    groupTitle.textContent = '❌ Group not found';
    return;
  }

  groupData = groupDoc.data();
  groupTitle.textContent = `📚 ${groupData.subjectName}`;

  auth.onAuthStateChanged(async (user) => {
    if (user && user.uid === groupData.teacherId) {
      viewerRole = 'teacher';
      roleLabel.textContent = 'Teacher view — you can reply to doubts and manage requests';
      askSection.style.display = 'none';
      waitingSection.style.display = 'none';
      shareSection.style.display = 'block';
      requestsSection.style.display = 'block';
      rosterSection.style.display = 'block';
      doubtsSection.style.display = 'block';
      populateShareSection();
      listenForRequests();
      listenForRoster();
      listenForDoubts();
    } else if (user && user.uid === groupData.inchargeId) {
      viewerRole = 'incharge';
      roleLabel.textContent = 'Class Incharge view — reported doubts can be investigated';
      askSection.style.display = 'none';
      waitingSection.style.display = 'none';
      requestsSection.style.display = 'none';
      rosterSection.style.display = 'none';
      doubtsSection.style.display = 'block';
      listenForDoubts();
    } else if (user) {
      const profileDoc = await db.collection('students').doc(user.uid).get();
      currentStudentProfile = profileDoc.exists ? profileDoc.data() : null;

      const requestDoc = await db.collection('groups').doc(groupId).collection('joinRequests').doc(user.uid).get();

      if (!requestDoc.exists) {
        viewerRole = 'guest';
        roleLabel.textContent = 'You have not requested to join this subject.';
        askSection.style.display = 'none';
        waitingSection.style.display = 'block';
        waitingTitle.textContent = '❌ Not joined';
        waitingText.textContent = 'Please join this subject from the Student page first.';
        doubtsSection.style.display = 'none';
        return;
      }

      listenForOwnRequestStatus(user.uid);
    } else {
      viewerRole = 'guest';
      roleLabel.textContent = 'Please log in from the Student page to post a doubt.';
      askSection.style.display = 'none';
      waitingSection.style.display = 'block';
      waitingTitle.textContent = '🔒 Not logged in';
      waitingText.textContent = 'Please log in from the Student page.';
      doubtsSection.style.display = 'none';
    }
  });
}

// --- Live-listen to the student's own join request ---
function listenForOwnRequestStatus(uid) {
  db.collection('groups').doc(groupId).collection('joinRequests').doc(uid)
    .onSnapshot(async (doc) => {
      const data = doc.data();
      const status = data?.status;

      if (status === 'accepted') {
        viewerRole = 'student';
        roleLabel.textContent = 'Student view — anonymous';
        myAnonName = data.anonymousName || null;
        waitingSection.style.display = 'none';
        askSection.style.display = 'block';
        doubtsSection.style.display = 'block';
        showStreak(uid);
        listenForDoubts();
      } else if (status === 'rejected') {
        viewerRole = 'guest';
        askSection.style.display = 'none';
        waitingSection.style.display = 'block';
        waitingTitle.textContent = '❌ Request declined';
        waitingText.textContent = 'Your teacher declined your join request for this subject.';
        doubtsSection.style.display = 'none';
      } else {
        viewerRole = 'guest';
        askSection.style.display = 'none';
        waitingSection.style.display = 'block';
        waitingTitle.textContent = '⏳ Waiting for approval';
        waitingText.textContent = 'Your teacher needs to accept your join request before you can post doubts. This page will update automatically.';
        doubtsSection.style.display = 'none';
      }
    });
}

// --- Teacher: fill in the Share section with codes + working copy buttons ---
function populateShareSection() {
  document.getElementById('shareJoinCode').textContent = groupData.joinCode;
  document.getElementById('sharePassword').textContent = groupData.joinPassword || '—';
  document.getElementById('shareJoinCode2').textContent = groupData.joinCode;
  document.getElementById('shareInchargeCode').textContent = groupData.inchargeCode || '—';

  wireCopyButton('copyJoinCode', groupData.joinCode);
  wireCopyButton('copyPassword', groupData.joinPassword);
  wireCopyButton('copyJoinCode2', groupData.joinCode);
  wireCopyButton('copyInchargeCode', groupData.inchargeCode);
}

function wireCopyButton(btnId, textToCopy) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.onclick = () => {
    navigator.clipboard.writeText(textToCopy || '').then(() => {
      const original = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => (btn.textContent = original), 1500);
    });
  };
}

// --- Teacher: listen for pending join requests ---
function listenForRequests() {
  db.collection('groups').doc(groupId).collection('joinRequests')
    .where('status', '==', 'pending')
    .onSnapshot(async (snapshot) => {
      if (snapshot.empty) {
        requestList.innerHTML = '<p>No pending requests.</p>';
        return;
      }

      const acceptedSnap = await db.collection('groups').doc(groupId).collection('joinRequests')
        .where('status', '==', 'accepted').get();
      const acceptedCount = acceptedSnap.size;
      const isFull = groupData.maxStudents && acceptedCount >= groupData.maxStudents;

      requestList.innerHTML = isFull
        ? `<p class="error-msg">⚠️ Group is full (${acceptedCount}/${groupData.maxStudents}). Accepting is disabled.</p>`
        : '';

      snapshot.forEach((doc) => {
        const data = doc.data();
        const item = document.createElement('div');
        item.className = 'group-item';
        item.innerHTML = `
          <div>
            <div class="group-name">${escapeHtml(data.studentName)}</div>
            <span class="cred-label">Roll No: ${escapeHtml(data.studentRoll)}</span>
          </div>
          <div>
            <button class="reviewed-btn" ${isFull ? 'disabled' : ''} onclick="handleRequest('${doc.id}', 'accepted')">Accept</button>
            <button class="report-btn" onclick="handleRequest('${doc.id}', 'rejected')">Decline</button>
          </div>
        `;
        requestList.appendChild(item);
      });
    });
}

// --- Teacher: accept/reject a join request (assigns sequential "Student N" label on accept) ---
async function handleRequest(uid, status) {
  try {
    const update = { status };

    if (status === 'accepted') {
      const acceptedSnap = await db.collection('groups').doc(groupId).collection('joinRequests')
        .where('status', '==', 'accepted').get();
      update.anonymousName = `Student ${acceptedSnap.size + 1}`;
    }

    await db.collection('groups').doc(groupId).collection('joinRequests').doc(uid).update(update);
  } catch (err) {
    console.error(err);
    alert('Could not update request. Try again.');
  }
}

// --- Teacher: live roster of accepted students ---
function listenForRoster() {
  db.collection('groups').doc(groupId).collection('joinRequests')
    .where('status', '==', 'accepted')
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        rosterList.innerHTML = '<p>No students joined yet.</p>';
        return;
      }

      rosterList.innerHTML = `<p class="cred-hint">${snapshot.size}${groupData.maxStudents ? ' / ' + groupData.maxStudents : ''} students joined</p>`;
      snapshot.forEach((doc) => {
        const data = doc.data();
        const row = document.createElement('div');
        row.className = 'roster-row';
        row.innerHTML = `<span>${escapeHtml(data.studentName)} <span class="cred-label">(${escapeHtml(data.anonymousName || '—')})</span></span><span class="cred-label">Roll No: ${escapeHtml(data.studentRoll)}</span>`;
        rosterList.appendChild(row);
      });
    });
}

// --- Show the student's current streak in the Ask a Doubt box ---
async function showStreak(uid) {
  try {
    const doc = await db.collection('students').doc(uid).get();
    const streak = doc.data()?.currentStreak || 0;
    if (streak > 0) {
      document.getElementById('streakCount').textContent = streak;
      document.getElementById('streakRow').style.display = 'block';
    }
  } catch (err) {
    console.error(err);
  }
}

// --- Update this student's daily doubt-asking streak (Snapchat-style) ---
async function updateStreak(uid) {
  const todayStr = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const studentRef = db.collection('students').doc(uid);

  try {
    const doc = await studentRef.get();
    const data = doc.data() || {};
    const lastDate = data.lastDoubtDate;
    let newStreak;

    if (lastDate === todayStr) {
      return; // already posted today, streak unchanged
    } else if (lastDate === yesterdayStr) {
      newStreak = (data.currentStreak || 0) + 1;
    } else {
      newStreak = 1;
    }

    await studentRef.update({
      currentStreak: newStreak,
      longestStreak: Math.max(newStreak, data.longestStreak || 0),
      lastDoubtDate: todayStr
    });
  } catch (err) {
    console.error('Streak update failed:', err);
  }
}

// --- Submit a new doubt (accepted students only) ---
submitBtn.addEventListener('click', async () => {
  const text = doubtText.value.trim();
  if (!text) return;

  if (!currentStudentProfile) {
    statusMsg.style.color = '#dc2626';
    statusMsg.textContent = '❌ Please log in and complete your profile on the Student page first.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Checking...';
  statusMsg.style.color = '#059669';

  try {
    const moderation = await moderateText(text);

    if (moderation.blocked) {
      statusMsg.style.color = '#dc2626';
      statusMsg.textContent = '🚫 ' + moderation.reason;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Anonymously';
      return;
    }

    submitBtn.textContent = 'Classifying...';
    const subject = await classifySubject(text);

    await db.collection('groups').doc(groupId).collection('doubts').add({
      text: text,
      subject: subject,
      reply: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      repliedAt: null,
      studentUid: auth.currentUser.uid,
      studentName: currentStudentProfile.fullName,
      studentRoll: currentStudentProfile.rollNumber,
      anonymousName: myAnonName || 'Anonymous',
      flagged: false,
      flaggedAt: null,
      reviewed: false
    });

    await updateStreak(auth.currentUser.uid);
    showStreak(auth.currentUser.uid);

    doubtText.value = '';
    statusMsg.style.color = '#059669';
    statusMsg.textContent = '✅ Your doubt was posted anonymously!';
    setTimeout(() => (statusMsg.textContent = ''), 3000);
  } catch (err) {
    console.error(err);
    statusMsg.style.color = '#dc2626';
    statusMsg.textContent = '❌ Something went wrong. Try again.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Anonymously';
  }
});

// --- Listen for doubts in real time ---
let unsubscribeDoubts = null;
function listenForDoubts() {
  if (unsubscribeDoubts) unsubscribeDoubts();

  unsubscribeDoubts = db.collection('groups').doc(groupId).collection('doubts')
    .orderBy('createdAt', 'desc')
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        doubtList.innerHTML = '<p>No doubts posted yet.</p>';
        return;
      }

      doubtList.innerHTML = '';
      snapshot.forEach((doc) => {
        const data = doc.data();
        const time = data.createdAt ? data.createdAt.toDate().toLocaleString() : 'Just now';

        const item = document.createElement('div');
        item.className = 'doubt-item' + (data.flagged ? ' flagged' : '');

        // --- Existing reply display ---
        let existingReplyHtml = '';
        if (data.reply) {
          existingReplyHtml = `
            <div class="reply-box">
              <strong>${viewerRole === 'teacher' ? 'Your reply' : "Teacher's reply"}:</strong>
              <span id="replyText-${doc.id}">${escapeHtml(data.reply)}</span>
            </div>
          `;
        }

        // --- Reply / edit-reply / delete-reply section (teacher only) ---
        let replyFormHtml = '';
        if (viewerRole === 'teacher') {
          if (data.reply) {
            replyFormHtml = `
              <div class="reply-form">
                <input type="text" placeholder="Edit reply..." id="editReply-${doc.id}" value="${escapeHtml(data.reply)}">
                <button onclick="editReply('${doc.id}')">Save</button>
                <button class="delete-reply-btn" onclick="deleteReply('${doc.id}')">Delete Reply</button>
              </div>
            `;
          } else {
            replyFormHtml = `
              <div class="reply-form">
                <input type="text" placeholder="Write a reply..." id="reply-${doc.id}">
                <button onclick="submitReply('${doc.id}')">Reply</button>
              </div>
            `;
          }
        }

        const flagBadge = data.flagged ? '<span class="flag-badge">🚩 Reported</span>' : '';

        let reportHtml = '';
        if (viewerRole !== 'incharge' && viewerRole !== 'teacher' && !data.flagged) {
          reportHtml = `<button class="report-btn" onclick="reportDoubt('${doc.id}')">🚩 Report this doubt</button>`;
        }

        // --- Identity reveal: Incharge only, only on reported doubts ---
        let identityHtml = '';
        if (viewerRole === 'incharge' && data.flagged) {
          identityHtml = `
            <div class="identity-reveal">
              <strong>Posted by:</strong> ${escapeHtml(data.studentName || 'Unknown')} (Roll No: ${escapeHtml(data.studentRoll || '—')})
            </div>
            ${!data.reviewed ? `<button class="reviewed-btn" onclick="markReviewed('${doc.id}')">Mark Reviewed</button>` : '<p style="font-size:0.8rem; color:var(--confirm); margin-top:6px;">✅ Reviewed</p>'}
          `;
        }

        let deleteHtml = '';
        if (viewerRole === 'teacher') {
          deleteHtml = `<button class="report-btn" style="color:var(--alert);" onclick="deleteDoubt('${doc.id}')">🗑️ Delete Doubt</button>`;
        }

        // --- Student's own doubt: allow edit/delete within 1 hour of posting ---
        let ownActionsHtml = '';
        if (viewerRole === 'student' && data.studentUid === auth.currentUser?.uid && data.createdAt) {
          const ageMs = Date.now() - data.createdAt.toDate().getTime();
          if (ageMs < 60 * 60 * 1000) {
            ownActionsHtml = `
              <div class="reply-form">
                <input type="text" placeholder="Edit your doubt..." id="editOwn-${doc.id}" value="${escapeHtml(data.text)}">
                <button onclick="editOwnDoubt('${doc.id}')">Save</button>
                <button class="delete-reply-btn" onclick="deleteOwnDoubt('${doc.id}')">Delete</button>
              </div>
              <p style="font-size:0.72rem; color:var(--slate-light); margin-top:4px;">You can edit/delete this for 1 hour after posting.</p>
            `;
          }
        }

        // Anonymous nickname badge — visible to everyone
        const anonBadge = `<span class="anon-badge">🎭 ${escapeHtml(data.anonymousName || 'Anonymous')}</span>`;

        item.innerHTML = `
          ${data.subject ? `<span class="doubt-subject">${escapeHtml(data.subject)}</span>` : ''}
          ${anonBadge}
          ${flagBadge}
          <p class="doubt-text">${escapeHtml(data.text)}</p>
          <span class="doubt-time">${time}</span>
          ${existingReplyHtml}
          ${replyFormHtml}
          ${identityHtml}
          ${reportHtml}
          ${deleteHtml}
          ${ownActionsHtml}
        `;
        doubtList.appendChild(item);
      });
    });
}

// --- Teacher submits a reply (with moderation check) ---
async function submitReply(doubtId) {
  const input = document.getElementById(`reply-${doubtId}`);
  const replyText = input.value.trim();
  if (!replyText) return;

  const moderation = await moderateText(replyText);
  if (moderation.blocked) {
    alert('🚫 ' + moderation.reason);
    return;
  }

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      reply: replyText,
      repliedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    console.error(err);
    alert('Could not send reply. Try again.');
  }
}

async function editReply(doubtId) {
  const input = document.getElementById(`editReply-${doubtId}`);
  const newText = input.value.trim();
  if (!newText) return;

  const moderation = await moderateText(newText);
  if (moderation.blocked) {
    alert('🚫 ' + moderation.reason);
    return;
  }

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      reply: newText
    });
  } catch (err) {
    console.error(err);
    alert('Could not update reply. Try again.');
  }
}

// --- Delete just the reply, leaving the doubt open for a new reply ---
async function deleteReply(doubtId) {
  if (!confirm('Delete this reply? The doubt will go back to unanswered.')) return;

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      reply: null,
      repliedAt: null
    });
  } catch (err) {
    console.error(err);
    alert('Could not delete reply. Try again.');
  }
}

// --- Student edits their own doubt (only allowed within 1 hour, enforced by UI + re-checked here) ---
async function editOwnDoubt(doubtId) {
  const input = document.getElementById(`editOwn-${doubtId}`);
  const newText = input.value.trim();
  if (!newText) return;

  const moderation = await moderateText(newText);
  if (moderation.blocked) {
    alert('🚫 ' + moderation.reason);
    return;
  }

  try {
    const subject = await classifySubject(newText);
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      text: newText,
      subject: subject
    });
  } catch (err) {
    console.error(err);
    alert('Could not update your doubt. Try again.');
  }
}

async function deleteOwnDoubt(doubtId) {
  if (!confirm('Delete your doubt? This cannot be undone.')) return;

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).delete();
  } catch (err) {
    console.error(err);
    alert('Could not delete. Try again.');
  }
}

async function deleteDoubt(doubtId) {
  if (!confirm('Delete this doubt permanently? This cannot be undone.')) return;

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).delete();
  } catch (err) {
    console.error(err);
    alert('Could not delete. Try again.');
  }
}

async function reportDoubt(doubtId) {
  if (!confirm('Report this doubt to the Class Incharge for review?')) return;

  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      flagged: true,
      flaggedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    console.error(err);
    alert('Could not report this doubt. Try again.');
  }
}

async function markReviewed(doubtId) {
  try {
    await db.collection('groups').doc(groupId).collection('doubts').doc(doubtId).update({
      reviewed: true
    });
  } catch (err) {
    console.error(err);
    alert('Could not update. Try again.');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
