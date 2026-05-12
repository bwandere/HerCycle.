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
    if (password.length < 8) return { valid: false, message: "Password should include atleast 8characters; uppercase, lowercase, number & symbol" };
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
            const messageDiv = document.getElementById('signup-message');
        if (messageDiv) messageDiv.textContent = 'Creating account...';

        const fullName = signupForm.querySelector('[name="fullName"]').value.trim();
        const email = signupForm.querySelector('[name="email"]').value.trim();
        const username = signupForm.querySelector('[name="username"]').value.trim();
        const password = signupForm.querySelector('[name="password"]').value;
        const confirmPassword = signupForm.querySelector('[name="confirmPassword"]').value;

        const emailCheck = isValidEmail(email);
        if (!emailCheck.valid) {
            messageDiv.textContent = emailCheck.message;
            messageDiv.style.color = 'red';
            return;
        }

        const passwordCheck = isStrongPassword(password);
        if (!passwordCheck.valid) {
            messageDiv.textContent = passwordCheck.message;
            messageDiv.style.color = 'red';
            return;
        }

        if (password !== confirmPassword) {
            messageDiv.textContent = "Passwords do not match";
            messageDiv.style.color = 'red';
            return;
        }

        try {
            const response = await fetch('/auth/signup', {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, email, username, password, confirmPassword })
            });

            const data = await response.json();

            messageDiv.textContent = data.message;
            messageDiv.style.color = data.success ? 'green' : 'red';

            if (data.success) {
                setTimeout(() => showLogin(), 1500);
            }
        } catch (err) {
            console.error("Signup failed:", err);
            messageDiv.textContent = 'Server not reachable.';
        }
    });
}
const _eyeOpen  = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
const _eyeClosed = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>`;

function togglePw(id, btn) {
  const input = document.getElementById(id);
  const isShown = input.type === 'text';
  input.type = isShown ? 'password' : 'text';
  btn.querySelector('svg').innerHTML = isShown ? _eyeOpen : _eyeClosed;
}

// INIT
document.addEventListener('DOMContentLoaded', () => {
    setupRealTimeValidation();

    const togglePassword = document.getElementById('togglePassword');
    const toggleConfirm = document.getElementById('toggleConfirmPassword');

    if (togglePassword) {
        togglePassword.addEventListener('click', () =>
            togglePasswordVisibility('password', 'togglePassword'));
    }
    if (toggleConfirm) {
        toggleConfirm.addEventListener('click', () =>
            togglePasswordVisibility('confirmPassword', 'toggleConfirmPassword'));
    }
});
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