console.log("auth.js loaded");

// -------------------------
// Strict Email Validation
// -------------------------
function isValidEmail(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, message: "Email is required" };
    }
    const trimmed = email.trim();
    if (trimmed.length > 320) return { valid: false, message: "Email must not exceed 320 characters" };
    if (trimmed.includes(' ') || (trimmed.match(/@/g) || []).length !== 1) return { valid: false, message: "Email must contain exactly one '@' and no spaces" };

    const [localPart, domainPart] = trimmed.split('@');
    if (!localPart || !domainPart || !domainPart.includes('.')) return { valid: false, message: "Format: local-part@domain.extension" };

    const localRegex = /^[a-zA-Z0-9]([a-zA-Z0-9._-]*[a-zA-Z0-9])?$/;
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,}$/;

    return localRegex.test(localPart) && domainRegex.test(domainPart) 
        ? { valid: true } 
        : { valid: false, message: "Invalid email/domain format" };
}

// -------------------------
// Password Validation
// -------------------------
function isStrongPassword(password) {
    if (!password) return { valid: false, message: "Password is required" };
    if (password.length < 8) return { valid: false, message: "Too short" };
    if (/\s/.test(password)) return { valid: false, message: "No spaces allowed" };
    
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(password);

    if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) return { valid: false, message: "Missing required characters" };
    if (/(.)\1{2,}/.test(password)) return { valid: false, message: "Avoid repeating characters" };
    if (/(1234|abcd|qwerty|password|admin)/i.test(password)) return { valid: false, message: "Password is too common" };

    return { valid: true };
}

// -------------------------
// Toggle between Login, Register, and Forgot Password
// -------------------------
function showLogin() {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('forgot-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('forgot-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

function showForgotPassword() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('forgot-form').style.display = 'block';
}

// -------------------------
// Form Submissions
// -------------------------
document.addEventListener('DOMContentLoaded', () => {

    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const identifier = document.getElementById('identifier').value.trim();
            const password = document.getElementById('login-password').value;

            const messageDiv = document.getElementById('login-message');

            try {
                const res = await fetch('/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identifier, password })
                });

                const data = await res.json();

                if (data.success) {
                    messageDiv.textContent = data.message;
                    messageDiv.style.color = 'green';
                    setTimeout(() => {
                        window.location.href = data.redirect || '/';
                    }, 1200);
                } else {
                    messageDiv.textContent = data.error || "Login failed";
                    messageDiv.style.color = 'red';
                }
            } catch (err) {
                messageDiv.textContent = "Network error. Please try again.";
                messageDiv.style.color = 'red';
            }
        });
    }

    // Signup Form (your existing logic can stay here)
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            // ... your existing signup logic ...
        });
    }

    // Forgot Password Form
    const forgotForm = document.getElementById('forgotForm');
    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('reset-email').value.trim();
            const messageDiv = document.getElementById('forgot-message');

            if (!email) {
                messageDiv.textContent = "Please enter your email address";
                messageDiv.style.color = 'red';
                return;
            }

            try {
                const res = await fetch('/auth/forgot-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                });

                const data = await res.json();

                if (data.success) {
                    messageDiv.textContent = "Reset link has been sent to your email. Please check your inbox.";
                    messageDiv.style.color = 'green';
                } else {
                    messageDiv.textContent = data.error || "Failed to send reset link";
                    messageDiv.style.color = 'red';
                }
            } catch (err) {
                messageDiv.textContent = "Network error. Please try again later.";
                messageDiv.style.color = 'red';
            }
        });
    }

    // Real-time password validation (your existing code)
    setupRealTimeValidation();
});