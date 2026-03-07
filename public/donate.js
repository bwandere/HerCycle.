// public/donate.js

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

// Submit donation (here you can call your STK Push API)
function submitDonation() {
  const phone = document.getElementById("donorPhone").value;
  const amount = document.getElementById("donationAmount").value;

  if (!phone || !amount) {
    alert("Please enter both phone number and amount.");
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