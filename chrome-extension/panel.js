// panel.js
import { CONFIG } from './config.js';

// DOM elements
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const result = document.getElementById('result');

// 点击发送
sendBtn.addEventListener('click', handleSend);

// 回车发送（Shift/Ctrl + Enter 换行）
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault();
    handleSend();
  }
});

async function handleSend() {
  const text = userInput.value.trim();

  if (!text) {
    showError('Please enter a message.');
    return;
  }

  // 如果要求带 token 但没填，就直接提示
  if (CONFIG.USE_AUTH_TOKEN && (!CONFIG.EXT_AUTH_TOKEN || CONFIG.EXT_AUTH_TOKEN === 'REPLACE_WITH_YOUR_TOKEN')) {
    showError('Auth token is not set. Please set EXT_AUTH_TOKEN in config.js.');
    return;
  }

  sendBtn.disabled = true;
  showLoading();

  try {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (CONFIG.USE_AUTH_TOKEN) {
      headers['x-ext-token'] = CONFIG.EXT_AUTH_TOKEN;
    }

    const resp = await fetch(CONFIG.WORKER_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        user_input: text
      })
    });

    // 先尝试解析 JSON
    let data;
    try {
      data = await resp.json();
    } catch (e) {
      throw new Error('Invalid JSON from server');
    }

    if (!resp.ok) {
      throw new Error(data.error || `Server error: ${resp.status}`);
    }

    if (data.answer) {
      showAnswer(data.answer);
    } else if (data.error) {
      showError(data.error);
    } else {
      showError('Unexpected response format.');
    }
  } catch (err) {
    console.error(err);
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      showError('Network error: unable to reach the AI server.');
    } else {
      showError(err.message);
    }
  } finally {
    sendBtn.disabled = false;
  }
}

function showLoading() {
  result.textContent = 'Thinking...';
  result.className = 'visible loading';
}

function showAnswer(answer) {
  result.textContent = answer;
  result.className = 'visible';
}

function showError(msg) {
  result.textContent = msg;
  result.className = 'visible error';
}
