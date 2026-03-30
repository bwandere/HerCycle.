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
      showSubscriptionMessage(
        data.message || `Subscribed to ${tier.toUpperCase()} tier! Check your phone for prompt.`,
        "success"
      );
      setTimeout(closeSubscriptionForm, 4000); // auto-close after 4 seconds
    } else {
      showSubscriptionMessage(data.error || "Subscription failed. Try again.", "error");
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