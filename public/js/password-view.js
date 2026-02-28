/**
 * Password Manager — Dashboard JavaScript
 * Features: CRUD records, password generator, copy-to-clipboard,
 * edit records, change master password, toast notifications, keyboard nav.
 */

// ============ UTILITIES ============

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function checkStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) score++;
  const levels = [
    { label: '', color: 'transparent', width: 0 },
    { label: 'Very weak', color: '#ef4444', width: 16 },
    { label: 'Weak', color: '#f59e0b', width: 33 },
    { label: 'Fair', color: '#f59e0b', width: 50 },
    { label: 'Good', color: '#22c55e', width: 66 },
    { label: 'Strong', color: '#22c55e', width: 83 },
    { label: 'Very strong', color: '#10b981', width: 100 }
  ];
  return levels[score];
}

function bindStrengthIndicator(inputId, barId, textId) {
  const input = document.getElementById(inputId);
  const bar = document.getElementById(barId);
  const text = document.getElementById(textId);
  if (input && bar && text) {
    input.addEventListener('input', () => {
      const result = checkStrength(input.value);
      bar.style.width = result.width + '%';
      bar.style.background = result.color;
      text.textContent = input.value ? result.label : '';
      text.style.color = result.color;
    });
  }
}

function generatePassword(length = 20, upper = true, lower = true, digits = true, symbols = true) {
  let chars = '';
  if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (lower) chars += 'abcdefghijklmnopqrstuvwxyz';
  if (digits) chars += '0123456789';
  if (symbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
  if (!chars) chars = 'abcdefghijklmnopqrstuvwxyz0123456789';

  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (v) => chars[v % chars.length]).join('');
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  }
}

// ============ FETCH DATA ============

let response = await fetch('/records');
let records = await response.json();

// Fetch username
try {
  const meRes = await fetch('/me');
  const meData = await meRes.json();
  const nameDisplay = document.getElementById('user-display-name');
  if (nameDisplay && meData.username) {
    nameDisplay.textContent = meData.username;
  }
} catch (e) { /* ignore */ }

// ============ TABLE RENDERING ============

const TableBody = document.getElementById('table-body');

function FillTable(data) {
  TableBody.innerHTML = '';

  if (data.length === 0) {
    TableBody.innerHTML = `
      <tr>
        <td colspan="5" style="padding: 0; border: none;">
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <h3>No records yet</h3>
            <p>Click the lock icon above to add your first password.</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  for (let row of data) {
    let tr = document.createElement('tr');

    // Selection checkbox
    let selTd = document.createElement('td');
    selTd.className = 'selection';
    selTd.innerHTML = '<input type="checkbox">';
    tr.appendChild(selTd);

    // Platform
    let platform = document.createElement('td');
    platform.textContent = row.platform;
    tr.appendChild(platform);

    // Username
    let username = document.createElement('td');
    username.textContent = row.username;
    tr.appendChild(username);

    // Password
    let passwordTd = document.createElement('td');
    let pvalue = document.createElement('input');
    pvalue.className = 'p';
    pvalue.type = 'password';
    pvalue.value = row.password;
    pvalue.readOnly = true;

    pvalue.addEventListener('mouseover', () => { pvalue.type = 'text'; });
    pvalue.addEventListener('mouseleave', () => { pvalue.type = 'password'; });

    passwordTd.appendChild(pvalue);

    // Copy button
    let copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.innerHTML = '⧉';
    copyBtn.title = 'Copy password';
    copyBtn.addEventListener('click', async () => {
      await copyToClipboard(row.password);
      copyBtn.classList.add('copied');
      copyBtn.innerHTML = '✓';
      showToast('Password copied to clipboard!', 'success');
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.innerHTML = '⧉';
      }, 2000);
    });
    passwordTd.appendChild(copyBtn);

    tr.appendChild(passwordTd);

    // Actions (edit)
    let actionsTd = document.createElement('td');
    let editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.innerHTML = '✎';
    editBtn.title = 'Edit record';
    editBtn.addEventListener('click', () => openEditModal(row));
    actionsTd.appendChild(editBtn);
    tr.appendChild(actionsTd);

    TableBody.appendChild(tr);
  }
}

FillTable(records);

// ============ SEARCH / FILTER ============

const SearchBar = document.getElementById('search-bar');
let FilterGo;

SearchBar.addEventListener('input', function () {
  if (typeof FilterGo !== 'undefined') clearTimeout(FilterGo);

  FilterGo = setTimeout(() => {
    const query = SearchBar.value.toLowerCase();
    let filtered = records.filter(r =>
      r.username.toLowerCase().includes(query) ||
      r.platform.toLowerCase().includes(query)
    );
    FillTable(filtered);
  }, 300);

  if (SearchBar.value === '') {
    clearTimeout(FilterGo);
    FillTable(records);
  }
});

// ============ DELETE FLOW ============

const BtnSet1 = document.querySelector('.btn-set1');
const BtnSet2 = document.querySelector('.btn-set2');

// Enter delete mode
document.getElementById('btn-remove').addEventListener('click', function () {
  SearchBar.style.display = 'none';
  BtnSet1.style.display = 'none';
  BtnSet2.style.display = 'flex';

  document.querySelectorAll('.selection').forEach(el => {
    el.style.display = 'table-cell';
  });
});

// Cancel delete mode
document.getElementById('btn-cancel-delete').addEventListener('click', function () {
  SearchBar.style.display = 'inline';
  BtnSet1.style.display = 'flex';
  BtnSet2.style.display = 'none';

  document.querySelectorAll('.selection > input').forEach(cb => {
    cb.checked = false;
  });
  document.querySelectorAll('.selection').forEach(el => {
    el.style.display = 'none';
  });
});

// Confirm delete
document.getElementById('btn-confirm-delete').addEventListener('click', async function () {
  if (!TableBody) return;

  const rows = [...TableBody.rows];
  const checkboxes = document.querySelectorAll('.selection > input');
  let toBeDeleted = [];

  rows.forEach((row, i) => {
    if (checkboxes[i] && checkboxes[i].checked) {
      const cells = row.cells;
      toBeDeleted.push({
        platform: cells[1]?.textContent || '',
        username: cells[2]?.textContent || ''
      });
    }
  });

  if (toBeDeleted.length === 0) {
    showToast('No records selected.', 'info');
    return;
  }

  try {
    const res = await fetch('/records/remove', {
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      body: JSON.stringify(toBeDeleted)
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      // Refresh records
      const freshRes = await fetch('/records');
      records = await freshRes.json();
      FillTable(records);

      // Exit delete mode
      document.getElementById('btn-cancel-delete').click();
    } else {
      showToast(data.message || 'Delete failed.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }
});

// ============ LOGOUT ============

async function doLogout() {
  try {
    const res = await fetch('/logout', {
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (data.success) {
      showToast('Signed out.', 'success');
      setTimeout(() => window.location.href = '/login', 500);
    }
  } catch (err) {
    showToast('Logout failed.', 'error');
  }
}

document.getElementById('btn-logout').addEventListener('click', doLogout);
document.getElementById('menu-logout').addEventListener('click', doLogout);

// ============ ADD RECORD MODAL ============

const addModal = document.getElementById('add-modal');

document.getElementById('btn-add').addEventListener('click', () => {
  addModal.style.display = 'flex';
  document.getElementById('add-platform').focus();
});

document.getElementById('add-cancel').addEventListener('click', () => {
  addModal.style.display = 'none';
  document.getElementById('add-form').reset();
  document.getElementById('add-strength-bar').style.width = '0%';
  document.getElementById('add-strength-text').textContent = '';
});

bindStrengthIndicator('add-pass1', 'add-strength-bar', 'add-strength-text');

document.getElementById('add-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const platform = document.getElementById('add-platform').value;
  const username = document.getElementById('add-username').value;
  const pass1 = document.getElementById('add-pass1').value;
  const pass2 = document.getElementById('add-pass2').value;

  if (pass1 !== pass2) {
    showToast('Passwords do not match.', 'error');
    return;
  }

  const submitBtn = document.getElementById('add-submit');
  submitBtn.disabled = true;
  submitBtn.value = 'Saving...';

  try {
    const res = await fetch('/records/add', {
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      body: JSON.stringify({ platform, username, pass1, pass2 })
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      addModal.style.display = 'none';
      document.getElementById('add-form').reset();
      document.getElementById('add-strength-bar').style.width = '0%';
      document.getElementById('add-strength-text').textContent = '';

      // Refresh
      const freshRes = await fetch('/records');
      records = await freshRes.json();
      FillTable(records);
    } else {
      showToast(data.message || 'Failed to add record.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }

  submitBtn.disabled = false;
  submitBtn.value = 'Save Record';
});

// ============ PASSWORD GENERATOR ============

const genLengthSlider = document.getElementById('gen-length');
const genLengthVal = document.getElementById('gen-length-val');

genLengthSlider.addEventListener('input', () => {
  genLengthVal.textContent = genLengthSlider.value;
});

document.getElementById('pw-gen-btn').addEventListener('click', () => {
  const length = parseInt(genLengthSlider.value);
  const upper = document.getElementById('gen-upper').checked;
  const lower = document.getElementById('gen-lower').checked;
  const digits = document.getElementById('gen-digits').checked;
  const symbols = document.getElementById('gen-symbols').checked;

  const password = generatePassword(length, upper, lower, digits, symbols);

  document.getElementById('add-pass1').value = password;
  document.getElementById('add-pass2').value = password;

  // Update strength indicator
  const result = checkStrength(password);
  document.getElementById('add-strength-bar').style.width = result.width + '%';
  document.getElementById('add-strength-bar').style.background = result.color;
  document.getElementById('add-strength-text').textContent = result.label;
  document.getElementById('add-strength-text').style.color = result.color;

  showToast('Password generated!', 'info');
});

// ============ EDIT RECORD MODAL ============

const editModal = document.getElementById('edit-modal');

function openEditModal(record) {
  document.getElementById('edit-old-username').value = record.username;
  document.getElementById('edit-old-platform').value = record.platform;
  document.getElementById('edit-platform').value = record.platform;
  document.getElementById('edit-username').value = record.username;
  document.getElementById('edit-password').value = '';
  document.getElementById('edit-strength-bar').style.width = '0%';
  document.getElementById('edit-strength-text').textContent = '';
  editModal.style.display = 'flex';
  document.getElementById('edit-password').focus();
}

document.getElementById('edit-cancel').addEventListener('click', () => {
  editModal.style.display = 'none';
  document.getElementById('edit-form').reset();
});

bindStrengthIndicator('edit-password', 'edit-strength-bar', 'edit-strength-text');

document.getElementById('edit-form').addEventListener('submit', async function (e) {
  e.preventDefault();

  const oldUsername = document.getElementById('edit-old-username').value;
  const oldPlatform = document.getElementById('edit-old-platform').value;
  const newUsername = document.getElementById('edit-username').value;
  const newPlatform = document.getElementById('edit-platform').value;
  const newPassword = document.getElementById('edit-password').value;

  if (!newPassword) {
    showToast('Password is required.', 'error');
    return;
  }

  const submitBtn = document.getElementById('edit-submit');
  submitBtn.disabled = true;
  submitBtn.value = 'Updating...';

  try {
    const res = await fetch('/records/edit', {
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      body: JSON.stringify({ oldUsername, oldPlatform, newUsername, newPlatform, newPassword })
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      editModal.style.display = 'none';
      document.getElementById('edit-form').reset();

      const freshRes = await fetch('/records');
      records = await freshRes.json();
      FillTable(records);
    } else {
      showToast(data.message || 'Update failed.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }

  submitBtn.disabled = false;
  submitBtn.value = 'Update Record';
});

// ============ CHANGE PASSWORD ============

const changePwModal = document.getElementById('change-pw-modal');

document.getElementById('menu-change-pw').addEventListener('click', () => {
  document.getElementById('user-menu').style.display = 'none';
  changePwModal.style.display = 'flex';
  document.getElementById('cp-current').focus();
});

document.getElementById('cp-cancel').addEventListener('click', () => {
  changePwModal.style.display = 'none';
  document.getElementById('change-pw-form').reset();
  document.getElementById('cp-strength-bar').style.width = '0%';
  document.getElementById('cp-strength-text').textContent = '';
});

bindStrengthIndicator('cp-new1', 'cp-strength-bar', 'cp-strength-text');

document.getElementById('change-pw-form').addEventListener('submit', async function (e) {
  e.preventDefault();

  const currentPassword = document.getElementById('cp-current').value;
  const newPassword1 = document.getElementById('cp-new1').value;
  const newPassword2 = document.getElementById('cp-new2').value;

  if (newPassword1 !== newPassword2) {
    showToast('New passwords do not match.', 'error');
    return;
  }

  const submitBtn = document.getElementById('cp-submit');
  submitBtn.disabled = true;
  submitBtn.value = 'Changing...';

  try {
    const res = await fetch('/change-password', {
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword1, newPassword2 })
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      changePwModal.style.display = 'none';
      document.getElementById('change-pw-form').reset();
      document.getElementById('cp-strength-bar').style.width = '0%';
      document.getElementById('cp-strength-text').textContent = '';
    } else {
      showToast(data.message || 'Failed to change password.', 'error');
    }
  } catch (err) {
    showToast('Connection error.', 'error');
  }

  submitBtn.disabled = false;
  submitBtn.value = 'Change Password';
});

// ============ USER MENU ============

const userMenu = document.getElementById('user-menu');

document.getElementById('btn-menu').addEventListener('click', () => {
  userMenu.style.display = 'flex';
});

document.getElementById('user-menu-exit').addEventListener('click', () => {
  userMenu.style.display = 'none';
});

// Close menu when clicking backdrop
userMenu.addEventListener('click', (e) => {
  if (e.target === userMenu) {
    userMenu.style.display = 'none';
  }
});

// ============ KEYBOARD NAVIGATION ============

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (addModal.style.display === 'flex') {
      document.getElementById('add-cancel').click();
    } else if (editModal.style.display === 'flex') {
      document.getElementById('edit-cancel').click();
    } else if (changePwModal.style.display === 'flex') {
      document.getElementById('cp-cancel').click();
    } else if (userMenu.style.display === 'flex') {
      userMenu.style.display = 'none';
    }
  }
});