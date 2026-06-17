document.addEventListener("DOMContentLoaded", () => {
  const clientIdInput = document.getElementById("client-id");
  const saveBtn = document.getElementById("save-btn");

  // 기존 저장값 불러오기
  chrome.storage.local.get(["clientId"], (res) => {
    if (res.clientId) {
      clientIdInput.value = res.clientId;
    }
  });

  saveBtn.addEventListener("click", () => {
    const clientId = clientIdInput.value.trim();

    if (!clientId) {
      alert("❌ Please enter a valid Client ID.");
      return;
    }

    chrome.storage.local.set({ clientId }, () => {
      alert(`✅ Saved!\nClient ID: ${clientId}`);

      chrome.tabs.getCurrent((tab) => {
        if (tab && tab.id) {
          chrome.tabs.remove(tab.id);
        } else {
          window.close();
        }
      });
    });
  });
});
