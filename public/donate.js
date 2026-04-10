// public/donate.js

// Phone number validation for Kenyan numbers (07XXXXXXXX or 01XXXXXXXX)
function isValidKenyanPhone(phone) {
    const phoneRegex = /^(07|01)\d{8}$/;   // Starts with 07 or 01, followed by 8 digits
    return phoneRegex.test(phone.replace(/\s+/g, '')); // Remove any spaces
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
}

// Submit donation with phone validation
function submitDonation() {
  const phoneInput = document.getElementById("donorPhone");
  const amountInput = document.getElementById("donationAmount");

  const phone = phoneInput ? phoneInput.value.trim() : "";
  const amount = amountInput ? amountInput.value.trim() : "";

  if (!phone || !amount) {
    alert("Please enter both phone number and amount.");
    return;
  }

  // Phone validation
  if (!isValidKenyanPhone(phone)) {
    alert("Please enter a valid Kenyan phone number.\nExample: 0712345678 or 0112345678");
    if (phoneInput) phoneInput.focus();
    return;
  }

  // Amount validation (basic)
  const amountNum = parseFloat(amount);
  if (isNaN(amountNum) || amountNum < 50) {
    alert("Please enter a valid amount (minimum KES 50).");
    return;
  }

  // Example: POST to your server to trigger STK Push
  fetch("/donate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, amount })
  })
    .then(res => res.json())
.then(data => {
  if (data.success) {
    // Close the donation modal first
    closeDonationForm();

    // Show a nice Thank You message (instead of ugly alert)
    const thankYouHTML = `
      <div style="text-align:center; padding:30px 20px;">
        <h2 style="color:#10b981; margin-bottom:15px;">✅ Thank You!</h2>
        <p style="font-size:1.1rem; color:#e91e63; margin-bottom:20px;">
          ${data.message || "Your donation has been initiated successfully."}
        </p>
        <p style="color:#666;">You will be redirected to the Impact page...</p>
      </div>
    `;

    // Create a temporary full-screen thank you overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
      background: rgba(0,0,0,0.85); display: flex; align-items: center; 
      justify-content: center; z-index: 9999;
    `;
    overlay.innerHTML = thankYouHTML;
    document.body.appendChild(overlay);

    // Redirect after 2.5 seconds
    setTimeout(() => {
      window.location.href = "/impact.html";   // Change path if needed
    }, 4000);

  } else {
    alert(data.error || "Payment initiation failed. Please try again.");
  }
})
    .catch(err => {
      console.error(err);
      alert("Error initiating donation. Try again.");
    });
}

// Make functions globally accessible for HTML onclick
window.donate = showDonationForm;
window.closeDonationForm = closeDonationForm;
window.submitDonation = submitDonation;