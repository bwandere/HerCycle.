// HerCycle Floating AI Wellness Companion
(function () {
  const aiChatBubbleEl = document.getElementById("aiChatBubble");
  const aiChatWindowEl = document.getElementById("aiChatWindow");
  const aiMessagesEl = document.getElementById("aiMessages");
  const aiUserInputEl = document.getElementById("aiUserInput");
  const aiSendEl = document.getElementById("aiSend");
  const closeAiChatEl = document.getElementById("closeAiChat");

  function escapeAiHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function addAiMessage(role, text) {
    const messagesDiv = document.getElementById("aiMessages");
    const row = document.createElement("div");
    row.style.margin = "0.8rem 0";
    row.style.textAlign = role === "user" ? "right" : "left";

    const bubble = document.createElement("div");
    bubble.style.display = "inline-block";
    bubble.style.background = role === "user" ? "hsl(var(--primary) / 0.12)" : "#fff";
    bubble.style.color = "hsl(var(--foreground))";
    bubble.style.padding = "0.8rem 1.2rem";
    bubble.style.borderRadius = role === "user" ? "18px 18px 0 18px" : "18px 18px 18px 0";
    bubble.style.maxWidth = "80%";
    bubble.style.lineHeight = "1.5";
    if (role === "ai") {
      bubble.style.border = "1px solid hsl(var(--border))";
    }
    bubble.innerHTML = escapeAiHtml(text).replace(/\n/g, "<br>");
    row.appendChild(bubble);
    messagesDiv.appendChild(row);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function openAiChat() {
    if (!aiChatWindowEl) return;
    const isOpen = aiChatWindowEl.style.display === "flex";
    aiChatWindowEl.style.display = isOpen ? "none" : "flex";
    if (!isOpen && aiMessagesEl && aiMessagesEl.childElementCount === 0) {
      addAiMessage("ai", "Hi there! 🌸 I'm your HerCycle wellness companion. How are you feeling today?");
    }
  }

  function closeAiChat() {
    if (aiChatWindowEl) {
      aiChatWindowEl.style.display = "none";
    }
  }

  async function sendAiMessage() {
    const input = document.getElementById("aiUserInput");
    const messagesDiv = document.getElementById("aiMessages");
    const message = input ? input.value.trim() : "";
    if (!message) return;

    addAiMessage("user", message);
    if (input) input.value = "";

    addAiMessage("ai", "Thinking... 🌿");
    const loadingRow = messagesDiv.lastElementChild;

    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const data = await res.json();
      if (loadingRow && loadingRow.parentNode) loadingRow.remove();
      if (data.success) {
        addAiMessage("ai", data.reply);
      } else {
        addAiMessage("ai", data.error || "Sorry, something went wrong. Please try again 🌸");
      }
    } catch (err) {
      if (loadingRow && loadingRow.parentNode) loadingRow.remove();
      addAiMessage("ai", "Network error — please try again. 🌿");
    }
  }

  if (aiChatBubbleEl) {
    aiChatBubbleEl.addEventListener("click", openAiChat);
  }
  if (closeAiChatEl) {
    closeAiChatEl.addEventListener("click", closeAiChat);
  }
  if (aiSendEl) {
    aiSendEl.addEventListener("click", sendAiMessage);
  }
  if (aiUserInputEl) {
    aiUserInputEl.addEventListener("keypress", (e) => {
      if (e.key === "Enter") sendAiMessage();
    });
  }
})();
