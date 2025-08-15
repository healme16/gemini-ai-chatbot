const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Simpan riwayat chat.
// Format backend kamu: [{ role: "user"|"model", content: "..." }]
const messages = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  messages.push({ role: 'user', content: userMessage });
  input.value = '';
  input.disabled = true;

  // placeholder "typing..."
  const typingEl = appendMessage('bot', 'Gemini is thinking…');

  try {
    const reply = await sendToBackend(messages);
    // ganti placeholder dengan jawaban asli
    typingEl.textContent = reply || '(no response)';
    // simpan ke riwayat sebagai pesan model
    messages.push({ role: 'model', content: reply || '' });
  } catch (err) {
    typingEl.textContent = `Error: ${err.message || err}`;
  } finally {
    input.disabled = false;
    input.focus();
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg; // biar bisa diupdate (typing -> jawaban)
}

async function sendToBackend(messages) {
  // Timeout agar fetch tidak menggantung lama
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 30000); // 30s

  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    signal: controller.signal,
    body: JSON.stringify({ messages })
  }).catch((e) => {
    // fetch-level error (CORS, network, timeout)
    if (e.name === 'AbortError') throw new Error('Request timeout');
    throw e;
  });

  clearTimeout(t);

  if (!res.ok) {
    // coba ambil pesan error dari server
    let errText = `${res.status} ${res.statusText}`;
    try {
      const errJson = await res.json();
      if (errJson?.error) errText = errJson.error;
    } catch(_) {}
    throw new Error(errText);
  }

  const data = await res.json();
  // Backend mengembalikan { result: "..." }
  return data?.result;
}