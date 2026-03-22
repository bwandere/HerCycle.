console.log("auth.js loaded");

// -------------------------
// Show/hide forms
// -------------------------
function showLogin() {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

// -------------------------
// LOGIN
// -------------------------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const messageDiv = document.getElementById('login-message');
        if (messageDiv) messageDiv.textContent = 'Logging in...';

        const identifier = loginForm.querySelector('[name="identifier"]').value;
        const password = loginForm.querySelector('[name="password"]').value;

        try {
            const response = await fetch('/auth/login', {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier, password })
            });

            const data = await response.json();

            if (messageDiv) {
                messageDiv.textContent = data.message;
                messageDiv.style.color = data.success ? 'green' : 'red';
            }

            // Updated Redirect Logic
            if (data.success) {
                setTimeout(() => {
                    // 1. Check if the backend sent a specific redirect path
                    // 2. Otherwise, check the user role manually
                    if (data.redirect) {
                        window.location.href = data.redirect;
                    } else if (data.user && data.user.role === "admin") {
                        window.location.href = "/admin.html";
                    } else {
                        window.location.href = "/index.html";
                    }
                }, 1200);
            }

        } catch (err) {
            console.error("Login fetch failed:", err);
            if (messageDiv) messageDiv.textContent = 'Server not reachable.';
        }
    });
}

// -------------------------
// SIGNUP
// -------------------------
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const messageDiv = document.getElementById('signup-message');
        if (messageDiv) messageDiv.textContent = 'Creating account...';

        const fullName = signupForm.querySelector('[name="fullName"]').value;
        const email = signupForm.querySelector('[name="email"]').value;
        const username = signupForm.querySelector('[name="username"]').value;
        const password = signupForm.querySelector('[name="password"]').value;
        const confirmPassword = signupForm.querySelector('[name="confirmPassword"]').value;

        try {
            const response = await fetch('/auth/signup', {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, email, username, password, confirmPassword })
            });

            const data = await response.json();

            if (messageDiv) {
                messageDiv.textContent = data.message;
                messageDiv.style.color = data.success ? 'green' : 'red';
            }

            if (data.success && data.redirect) {
                setTimeout(() => showLogin(), 1200); // switch to login form
            }

        } catch (err) {
            console.error("Signup fetch failed:", err);
            if (messageDiv) messageDiv.textContent = 'Server not reachable.';
        }
    });
}