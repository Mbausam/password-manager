/**
 * Register Page JavaScript
 * Handles password strength indicator and form submission.
 */

// Toast utility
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

// Password strength checker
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

const pswInput = document.getElementById('reg-psw1');
const strengthBar = document.getElementById('strength-bar');
const strengthText = document.getElementById('strength-text');

pswInput.addEventListener('input', function () {
    const result = checkStrength(this.value);
    strengthBar.style.width = result.width + '%';
    strengthBar.style.background = result.color;
    strengthText.textContent = this.value ? result.label : '';
    strengthText.style.color = result.color;
});

// Register form handler
document.getElementById('register-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const uid = document.getElementById('reg-uid').value;
    const psw1 = document.getElementById('reg-psw1').value;
    const psw2 = document.getElementById('reg-psw2').value;
    const submitBtn = document.getElementById('reg-submit');

    if (psw1 !== psw2) {
        return showToast('Passwords do not match.', 'error');
    }

    submitBtn.disabled = true;
    submitBtn.value = 'Creating account...';

    try {
        const res = await fetch('/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, psw1, psw2 })
        });
        const data = await res.json();

        if (data.success) {
            showToast(data.message, 'success');
            setTimeout(() => window.location.href = '/login', 1500);
        } else {
            showToast(data.message || 'Registration failed.', 'error');
            submitBtn.disabled = false;
            submitBtn.value = 'Create Account';
        }
    } catch (err) {
        showToast('Connection error. Please try again.', 'error');
        submitBtn.disabled = false;
        submitBtn.value = 'Create Account';
    }
});
