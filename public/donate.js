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
      alert(data.message || "STK Push initiated. Check your phone.");
      closeDonationForm();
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