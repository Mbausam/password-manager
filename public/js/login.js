/**
 * Login Page JavaScript
 * Handles form submission via fetch API with JSON responses.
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

// Login form handler
document.getElementById('login-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const uid = document.getElementById('login-uid').value;
    const psw = document.getElementById('login-psw').value;
    const submitBtn = document.getElementById('login-submit');

    submitBtn.disabled = true;
    submitBtn.value = 'Signing in...';

    try {
        const res = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, psw })
        });
        const data = await res.json();

        if (data.success && data.redirect) {
            showToast(data.message, 'success');
            setTimeout(() => window.location.href = data.redirect, 500);
        } else {
            showToast(data.message || 'Login failed.', 'error');
            submitBtn.disabled = false;
            submitBtn.value = 'Sign In';
        }
    } catch (err) {
        showToast('Connection error. Please try again.', 'error');
        submitBtn.disabled = false;
        submitBtn.value = 'Sign In';
    }
});
