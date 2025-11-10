// Configuration
const WORKER_URL = 'https://ai.example.com/query';
const AUTH_TOKEN = 'my-hardcoded-token';

// DOM elements
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const result = document.getElementById('result');

// Event listener for Send button
sendBtn.addEventListener('click', handleSend);

// Allow sending with Enter (Ctrl+Enter for new line)
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault();
    handleSend();
  }
});

/**
 * Handle the send button click
 */
async function handleSend() {
  const input = userInput.value.trim();

  // Validate input
  if (!input) {
    showError('Please enter a message');
    return;
  }

  // Disable button and show loading state
  sendBtn.disabled = true;
  showLoading();

  try {
    // Call the Cloudflare Worker
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ext-token': AUTH_TOKEN
      },
      body: JSON.stringify({
        user_input: input
      })
    });

    // Parse the response
    const data = await response.json();

    // Handle different response statuses
    if (!response.ok) {
      throw new Error(data.error || `Server error: ${response.status}`);
    }

    // Check if we got an answer
    if (data.answer) {
      showAnswer(data.answer);
    } else if (data.error) {
      showError(data.error);
    } else {
      showError('Unexpected response format');
    }

  } catch (error) {
    console.error('Error:', error);

    // Show user-friendly error messages
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      showError('Network error: Unable to connect to server. Please check your internet connection.');
    } else {
      showError(`Error: ${error.message}`);
    }
  } finally {
    // Re-enable the button
    sendBtn.disabled = false;
  }
}

/**
 * Show loading state
 */
function showLoading() {
  result.textContent = 'Thinking...';
  result.className = 'visible loading';
}

/**
 * Show the AI answer
 */
function showAnswer(answer) {
  result.textContent = answer;
  result.className = 'visible';
}

/**
 * Show an error message
 */
function showError(message) {
  result.textContent = message;
  result.className = 'visible error';
}
