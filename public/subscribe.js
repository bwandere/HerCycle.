// public/subscribe.js  (or add this to your donate.js file)

// Show subscription modal
function showSubscriptionForm() {
  console.log("Subscribe button clicked!");
  const modal = document.getElementById("subscriptionModal");
  if (modal) 
    modal.style.display = "flex";
    // Optional: reset selection when opening
    document.querySelector('input[name="subscriptionTier"][value="bronze"]').checked = true;
  
}

// Close subscription modal
function closeSubscriptionForm() {
  const modal = document.getElementById("subscriptionModal");
  if (modal) modal.style.display = "none";

  // Clear message
  const messageDiv = document.getElementById("subscriptionMessage");
  if (messageDiv) {
    messageDiv.textContent = "";
    messageDiv.className = "message";
  }

  // Re-enable button
  const submitBtn = document.getElementById("subscribeSubmitBtn");
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "Subscribe Now";
  }
}

// Submit monthly subscription
async function submitSubscription() {
  const phoneInput = document.getElementById("subscriberPhone");
  const submitBtn = document.getElementById("subscribeSubmitBtn");
  const messageDiv = document.getElementById("subscriptionMessage");

  if (!phoneInput || !submitBtn || !messageDiv) {
    console.error("Subscription form elements missing");
    return;
  }

  let phone = phoneInput.value.trim();
  const selectedTier = document.querySelector('input[name="subscriptionTier"]:checked');

  if (!phone) {
    showSubscriptionMessage("Please enter your phone number.", "error");
    return;
  }

  if (!selectedTier) {
    showSubscriptionMessage("Please select a subscription tier.", "error");
    return;
  }

  const tier = selectedTier.value;
  let amount;

  // Map tier to amount (monthly)
  switch (tier) {
    case "gold":
      amount = 5000;
      break;
    case "silver":
      amount = 2000;
      break;
    case "bronze":
      amount = 1000;
      break;
    default:
      showSubscriptionMessage("Invalid tier selected.", "error");
      return;
  }

  // Validate phone format
 // Normalize phone number first (remove spaces, dashes, +, etc.)
phone = phone.replace(/[\s\-\+]/g, "");

// Auto-convert common formats
if (phone.startsWith("0")) {
  phone = "254" + phone.slice(1);
}
if (phone.startsWith("7") || phone.startsWith("1")) {
  phone = "254" + phone;
}

// Now validate: must start with 2547 or 2541 and be exactly 12 digits
const phoneRegex = /^(?:\+254|0|254)[17]\d{8}$/;
if (!phoneRegex.test(phone)) {
  showSubscriptionMessage(
    "Phone number must be a valid Kenyan mobile number starting with 2547 or 2541 (e.g. 254712345678 or 254112345678)",
    "error"
  );
  return;
}

  // Disable button & show loading
  submitBtn.disabled = true;
  submitBtn.textContent = "Processing...";
  showSubscriptionMessage("Initiating monthly subscription... Please wait.", "info");

  try {
    const response = await fetch("/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount, tier })
    });

    const data = await response.json();

if (data.success) {
  // Close the subscription modal first
  closeSubscriptionForm();

  // Create a beautiful Thank You overlay
  const thankYouHTML = `
    <div style="text-align:center; padding:40px 30px; max-width:420px;">
      <h2 style="color:#10b981; margin-bottom:15px; font-size:2rem;">✅ Thank You!</h2>
      <p style="font-size:1.15rem; color:#e91e63; margin-bottom:20px; line-height:1.5;">
        ${data.message || `You have successfully subscribed to the ${tier.toUpperCase()} tier!`}
      </p>
      <p style="color:#555; margin-bottom:25px;">
        Check your phone for the M-Pesa prompt to complete the payment.
      </p>
      <p style="color:#666;">Redirecting to Impact Page...</p>
    </div>
  `;

  // Create overlay
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
    background: rgba(0,0,0,0.85); display: flex; align-items: center; 
    justify-content: center; z-index: 9999; 
  `;
  overlay.innerHTML = thankYouHTML;
  document.body.appendChild(overlay);

  // Redirect to impact page after 3 seconds
  setTimeout(() => {
    window.location.href = "/impact.html";
  }, 4000);

} else {
  showSubscriptionMessage(data.error || "Subscription failed. Please try again.", "error");
}
  } catch (err) {
    console.error("Subscription fetch error:", err);
    showSubscriptionMessage("Network error – please check connection and try again.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Subscribe Now";
  }
}

// Helper: show message in subscription modal
function showSubscriptionMessage(text, type = "info") {
  const messageDiv = document.getElementById("subscriptionMessage");
  if (!messageDiv) return;

  messageDiv.textContent = text;
  messageDiv.className = "message"; // reset
  if (type === "success") messageDiv.classList.add("success");
  if (type === "error") messageDiv.classList.add("error");
  if (type === "info") messageDiv.classList.add("info");
}

// Make functions globally accessible for HTML onclick
window.subscribe = showSubscriptionForm;
window.closeSubscriptionForm = closeSubscriptionForm;
window.submitSubscription = submitSubscription;