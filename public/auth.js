console.log("auth.js loaded");

// -------------------------
// Strict Email Validation
// -------------------------
function isValidEmail(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, message: "Email is required" };
    }

    const trimmed = email.trim();

    if (trimmed.length > 320) {
        return { valid: false, message: "Email must not exceed 320 characters" };
    }

    if (trimmed.includes(' ') || (trimmed.match(/@/g) || []).length !== 1) {
        return { valid: false, message: "Email must contain exactly one '@' and no spaces" };
    }

    const [localPart, domainPart] = trimmed.split('@');

    if (!localPart || !domainPart || !domainPart.includes('.')) {
        return { valid: false, message: "Email must be in format: local-part@domain.extension" };
    }

    const localRegex = /^[a-zA-Z0-9]([a-zA-Z0-9._-]*[a-zA-Z0-9])?$/;
    if (!localRegex.test(localPart)) {
        return { valid: false, message: "Invalid email format" };
    }

    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domainPart)) {
        return { valid: false, message: "Invalid domain" };
    }

    return { valid: true };
}

// -------------------------
// UPDATED Password Validation (MIN 8)
// -------------------------
function isStrongPassword(password) {
    if (!password || typeof password !== 'string') {
        return { valid: false, message: "Password is required" };
    }

    if (password.length < 8) {
        return { valid: false, message: "Password must be at least 8 characters long" };
    }

    if (/\s/.test(password)) {
        return { valid: false, message: "No spaces allowed" };
    }

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(password);

    if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) {
        return { valid: false, message: "Include uppercase, lowercase, number, and symbol" };
    }

    if (/(.)\1{2,}/.test(password)) {
        return { valid: false, message: "Avoid repeating characters" };
    }

    if (/(1234|abcd|qwerty)/i.test(password)) {
        return { valid: false, message: "Avoid sequences" };
    }

    if (/(123456|password|admin|qwerty)/i.test(password)) {
        return { valid: false, message: "Password too common" };
    }

    return { valid: true };
}

// -------------------------
// REAL-TIME Suggestions (FIXED)
// -------------------------
function renderPasswordSuggestions(password, container) {
    if (!container) return;

    const rules = [
        { text: "At least 8 characters", valid: password.length >= 8 },
        { text: "No spaces", valid: !/\s/.test(password) },
        { text: "Uppercase letter", valid: /[A-Z]/.test(password) },
        { text: "Lowercase letter", valid: /[a-z]/.test(password) },
        { text: "Number", valid: /[0-9]/.test(password) },
        { text: "Special character", valid: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(password) }
    ];

    // Show default message if empty
    if (!password) {
        container.innerHTML = "<small style='color:#666;'>Start typing password...</small>";
        return;
    }

    container.innerHTML = rules.map(rule => `
        <div style="font-size:13px; color:${rule.valid ? 'green' : 'red'};">
            ${rule.valid ? "✔" : "✖"} ${rule.text}
        </div>
    `).join("");
}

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
// Toggle Password Visibility
// -------------------------
function togglePasswordVisibility(inputId, eyeId) {
    const passwordInput = document.getElementById(inputId);
    const eyeIcon = document.getElementById(eyeId);

    if (!passwordInput || !eyeIcon) return;

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        eyeIcon.textContent = "🙈";
    } else {
        passwordInput.type = "password";
        eyeIcon.textContent = "👁️";
    }
}

// -------------------------
// Real-time Validation Setup (FIXED)
// -------------------------
function setupRealTimeValidation() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    const emailFeedback = document.getElementById('email-feedback');
    const passwordFeedback = document.getElementById('password-feedback');
    const confirmFeedback = document.getElementById('confirm-feedback');

    if (emailInput && emailFeedback) {
        emailInput.addEventListener('input', () => {
            const result = isValidEmail(emailInput.value);
            emailFeedback.textContent = result.valid ? "✓ Valid email" : result.message;
            emailFeedback.style.color = result.valid ? 'green' : 'red';
        });
    }

    // ✅ FIXED PASSWORD LIVE SUGGESTIONS
    if (passwordInput && passwordFeedback) {
        // Run once on load
        renderPasswordSuggestions("", passwordFeedback);

        passwordInput.addEventListener('input', () => {
            renderPasswordSuggestions(passwordInput.value, passwordFeedback);
        });
    }

    if (confirmPasswordInput && confirmFeedback && passwordInput) {
        const checkConfirm = () => {
            if (!confirmPasswordInput.value) {
                confirmFeedback.textContent = "";
                return;
            }
            if (confirmPasswordInput.value === passwordInput.value) {
                confirmFeedback.textContent = "✓ Passwords match";
                confirmFeedback.style.color = 'green';
            } else {
                confirmFeedback.textContent = "Passwords do not match";
                confirmFeedback.style.color = 'red';
            }
        };

        confirmPasswordInput.addEventListener('input', checkConfirm);
        passwordInput.addEventListener('input', checkConfirm);
    }
}

// -------------------------
// LOGIN + SIGNUP + INIT (UNCHANGED)
// -------------------------

// LOGIN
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
                messageDiv.textContent = data.message || "Login attempt completed";
                messageDiv.style.color = data.success ? 'green' : 'red';
            }

            if (data.success) {
                setTimeout(() => {
                    if (data.redirect) window.location.href = data.redirect;
                    else if (data.user?.role === "admin") window.location.href = "/admin.html";
                    else window.location.href = "/index.html";
                }, 1200);
            }
        } catch (err) {
            console.error("Login error:", err);
            if (messageDiv) messageDiv.textContent = 'Server not reachable.';
        }
    });
}

// SIGNUP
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