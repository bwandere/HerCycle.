// public/donate.js

// Phone number validation for Kenyan numbers (07XXXXXXXX or 01XXXXXXXX)
function isValidKenyanPhone(phone) {
  const phoneRegex = /^(07|01)\d{8}$/; // Starts with 07 or 01, followed by 8 digits
  return phoneRegex.test(phone.replace(/\s+/g, "")); // Remove any spaces
}

// Show donation modal
function showDonationForm() {
  const modal = document.getElementById("donationModal");
  if (modal) modal.style.display = "flex";
}

// Close donation modal
function closeDonationForm() {
  const modal = document.getElementById("donationModal");
  if (modal) modal.style.display = "none";

  showDonationMessage("", "info");

  const submitBtn = document.getElementById("donateSubmitBtn");
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "Donate";
  }
}

// Show a message inline in the donation modal (replaces alert())
function showDonationMessage(text, type = "info") {
  const messageDiv = document.getElementById("donationMessage");
  if (!messageDiv) return;

  messageDiv.textContent = text;
  messageDiv.className = "message";
  if (type === "success") messageDiv.classList.add("success");
  if (type === "error") messageDiv.classList.add("error");
  if (type === "info") messageDiv.classList.add("info");
}

// Poll the backend to find out whether the STK Push was actually
// approved on the user's phone
function pollTransactionStatus(
  checkoutRequestId,
  { onComplete, onFailed, onTimeout },
) {
  const intervalMs = 3000;
  const maxAttempts = 20; // ~60 seconds
  let attempts = 0;

  const timer = setInterval(async () => {
    attempts++;
    try {
      const res = await fetch(`/api/transaction-status/${checkoutRequestId}`);
      const data = await res.json();

      if (data.success && data.status === "completed") {
        clearInterval(timer);
        onComplete();
        return;
      }
      if (data.success && data.status === "failed") {
        clearInterval(timer);
        onFailed();
        return;
      }
    } catch (err) {
      console.error("Status poll error:", err);
    }

    if (attempts >= maxAttempts) {
      clearInterval(timer);
      onTimeout();
    }
  }, intervalMs);
}

// Submit donation with phone validation
async function submitDonation() {
  const phoneInput = document.getElementById("donorPhone");
  const amountInput = document.getElementById("donationAmount");
  const submitBtn = document.getElementById("donateSubmitBtn");

  const phone = phoneInput ? phoneInput.value.trim() : "";
  const amount = amountInput ? amountInput.value.trim() : "";

  if (!phone || !amount) {
    showDonationMessage("Please enter both phone number and amount.", "error");
    return;
  }

  if (!isValidKenyanPhone(phone)) {
    showDonationMessage(
      "Please enter a valid Kenyan phone number. Example: 0712345678 or 0112345678",
      "error",
    );
    if (phoneInput) phoneInput.focus();
    return;
  }

  const amountNum = parseFloat(amount);
  if (isNaN(amountNum) || amountNum < 50) {
    showDonationMessage(
      "Please enter a valid amount (minimum KES 50).",
      "error",
    );
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";
  }
  showDonationMessage("Sending payment request...", "info");

  try {
    const response = await fetch("/donate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount }),
    });

    const data = await response.json();

    if (!data.success) {
      showDonationMessage(
        data.error || "Payment initiation failed. Please try again.",
        "error",
      );
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Donate";
      }
      return;
    }

    if (!data.checkoutRequestId) {
      showDonationMessage(
        "STK Push sent, but we couldn't track its status automatically. Check your phone, and check the Impact page shortly to confirm.",
        "info",
      );
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Donate";
      }
      return;
    }
    showDonationMessage(
      "STK Push sent! Check your phone and enter your M-Pesa PIN to complete the donation. Waiting for confirmation...",
      "info",
    );

    pollTransactionStatus(data.checkoutRequestId, {
      onComplete: () => {
        closeDonationForm();
        showThankYouOverlay(
          "✅ Thank You!",
          "Your donation was received successfully.",
        );
        setTimeout(() => {
          window.location.href = "/impact.html";
        }, 4000);
      },
      onFailed: () => {
        showDonationMessage(
          "The payment wasn't completed -- it may have been cancelled or declined. Please try again.",
          "error",
        );
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Donate";
        }
      },
      onTimeout: () => {
        showDonationMessage(
          "Still waiting for confirmation. If you completed the payment on your phone, check the Impact page shortly -- it may just be taking a little longer than usual.",
          "info",
        );
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Donate";
        }
      },
    });
  } catch (err) {
    console.error(err);
    showDonationMessage(
      "Network error initiating donation. Please check your connection and try again.",
      "error",
    );
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Donate";
    }
  }
}

// Full-screen thank-you overlay, only shown once a payment is confirmed
function showThankYouOverlay(title, message) {
  const thankYouHTML = `
    <div style="text-align:center; padding:30px 20px;">
      <h2 style="color:#10b981; margin-bottom:15px;">${title}</h2>
      <p style="font-size:1.1rem; color:#e91e63; margin-bottom:20px;">
        ${message}
      </p>
      <p style="color:#666;">You will be redirected to the Impact page...</p>
    </div>
  `;

  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
    background: rgba(0,0,0,0.85); display: flex; align-items: center; 
    justify-content: center; z-index: 9999;
  `;
  overlay.innerHTML = thankYouHTML;
  document.body.appendChild(overlay);
}

// Make functions globally accessible for HTML onclick
window.donate = showDonationForm;
window.closeDonationForm = closeDonationForm;
window.submitDonation = submitDonation;
