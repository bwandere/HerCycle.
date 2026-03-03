console.log("auth.js is running – fetch will be attempted to:", window.location.origin + "/auth/login");
console.log("auth.js loaded successfully"); // debug

function showLogin() {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

// Login handler
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    console.log("Login form found – attaching handler");
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log("Login submit intercepted");

        const formData = new FormData(loginForm);
        const messageDiv = document.getElementById('login-message');

        if (messageDiv) messageDiv.textContent = 'Logging in...';

        try {
            const response = await fetch('/auth/login', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (messageDiv) {
                messageDiv.textContent = data.message;
                messageDiv.style.color = data.success ? 'green' : 'red';
            }

            if (data.success && data.redirect) {
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 1200);
            }
        } catch (err) {
            console.error("Login fetch failed:", err);
            if (messageDiv) messageDiv.textContent = 'Connection issue – server not reachable?';
        }
    });
} else {
    console.error("Login form NOT found – check id='loginForm'");
}