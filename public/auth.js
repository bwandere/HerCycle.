// public/auth.js – full updated version

// Toggle between login & register forms
function showLogin() {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

// Auto-show login form if redirected after signup (optional but nice)
window.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'login') {
        showLogin();
    }
});

// ─────────────────────────────────────────────
// Handle Signup submission (no page reload)
document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const messageDiv = document.getElementById('signup-message');

    if (messageDiv) messageDiv.textContent = '';

    try {
        const response = await fetch('/auth/signup', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (messageDiv) {
            messageDiv.textContent = data.message || 'Unexpected response';
            messageDiv.style.color = data.success ? 'green' : 'red';
            messageDiv.style.fontWeight = 'bold';
        }

        if (data.success && data.redirect) {
            setTimeout(() => {
                window.location.href = data.redirect;
            }, 1800);
        }
    } catch (err) {
        if (messageDiv) {
            messageDiv.textContent = 'Connection issue – please try again';
            messageDiv.style.color = 'red';
        }
    }
});

// ─────────────────────────────────────────────
// Handle Login submission (no page reload)
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const messageDiv = document.getElementById('login-message');

    if (messageDiv) messageDiv.textContent = '';

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (messageDiv) {
            messageDiv.textContent = data.message || 'Unexpected response';
            messageDiv.style.color = data.success ? 'green' : 'red';
            messageDiv.style.fontWeight = 'bold';
        }

        if (data.success) {
            // Optional: save user info for later use (dashboard, profile, etc.)
            if (data.user) {
                localStorage.setItem('currentUser', JSON.stringify(data.user));
            }

            if (data.redirect) {
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 1400);
            }
        }
    } catch (err) {
        if (messageDiv) {
            messageDiv.textContent = 'Connection issue – please try again';
            messageDiv.style.color = 'red';
        }
    }
});