# AI Assistant Chrome Extension + Cloudflare Worker

A minimal working demo that connects a Chrome side panel extension to a Cloudflare Worker, which calls an OpenAI-compatible AI API.

## Project Structure

```
CE2CF/
├── chrome-extension/
│   ├── manifest.json      # Extension manifest (Manifest V3)
│   ├── panel.html         # Side panel UI
│   └── panel.js           # Extension logic
├── cloudflare-worker/
│   └── worker.js          # Cloudflare Worker code
└── README.md              # This file
```

---

## Setup Instructions

### 1. Deploy the Cloudflare Worker

#### Step 1: Add Environment Variable

1. Go to your Cloudflare dashboard
2. Navigate to **Workers & Pages** → Select your worker
3. Go to **Settings** → **Variables**
4. Add a new environment variable:
   - **Variable name**: `OPENAI_API_KEY`
   - **Value**: Your OpenAI API key (starts with `sk-...`)
   - Click **Encrypt** to protect the value
   - Click **Save**

#### Step 2: Deploy the Worker

1. Copy the code from `cloudflare-worker/worker.js`
2. In Cloudflare dashboard, create a new Worker or edit an existing one
3. Paste the code into the Worker editor
4. Click **Save and Deploy**

#### Step 3: Bind to a Route

1. In your Worker settings, go to **Triggers** → **Routes**
2. Add a route:
   - **Route**: `https://ai.example.com/query*` (replace with your actual domain)
   - **Zone**: Select your domain
3. Click **Save**

Alternatively, you can use the default `*.workers.dev` URL:
- Your worker will be available at `https://your-worker-name.your-subdomain.workers.dev/query`

---

### 2. Install the Chrome Extension

#### Step 1: Update the Worker URL

1. Open `chrome-extension/panel.js`
2. Change line 2:
   ```javascript
   const WORKER_URL = 'https://ai.example.com/query';
   ```
   Replace with your actual Cloudflare Worker URL.

#### Step 2: Load the Extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `chrome-extension/` folder
5. The extension should now appear in your extensions list

#### Step 3: Open the Side Panel

1. Click the extension icon in your Chrome toolbar
2. The AI Assistant side panel will open
3. Type a message and click **Send**
4. You should receive an AI response!

---

## Using DeepSeek Instead of OpenAI

To switch to DeepSeek (or any OpenAI-compatible API):

### In `worker.js`:

1. Uncomment and modify these lines (around line 19-20):
   ```javascript
   const OPENAI_API_URL = 'https://api.deepseek.com/v1/chat/completions';
   const OPENAI_MODEL = 'deepseek-chat';  // or 'deepseek-coder'
   ```

2. Comment out the OpenAI configuration:
   ```javascript
   // const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
   // const OPENAI_MODEL = 'gpt-4o-mini';
   ```

3. Update your Cloudflare environment variable:
   - Change `OPENAI_API_KEY` to your DeepSeek API key
   - Or rename the variable and update the code accordingly

4. Save and redeploy the Worker

---

## Security Improvements

### For Production Use:

#### 1. Restrict CORS

In `worker.js`, change the `corsHeaders()` function:

```javascript
function corsHeaders() {
  return {
    // Replace with your actual extension ID
    'Access-Control-Allow-Origin': 'chrome-extension://abcdefghijklmnopqrstuvwxyz123456',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-ext-token'
  };
}
```

To find your extension ID:
1. Go to `chrome://extensions/`
2. Look for the ID under your extension name

#### 2. Use a Strong Token

In both files, replace `'my-hardcoded-token'` with a secure random string:

- `chrome-extension/panel.js` (line 3)
- `cloudflare-worker/worker.js` (line 18)

Generate a secure token:
```bash
openssl rand -base64 32
```

#### 3. Rate Limiting

Consider adding rate limiting to your Cloudflare Worker to prevent abuse:
- Use Cloudflare's built-in rate limiting rules
- Or implement custom rate limiting logic in the Worker

---

## Troubleshooting

### Extension Issues

**Side panel doesn't open:**
- Make sure you're using Chrome 114 or later (side panel support)
- Check for errors in `chrome://extensions/` → Click "Errors" under your extension

**"Network error" message:**
- Check that the Worker URL in `panel.js` is correct
- Open Chrome DevTools (F12) → Console tab to see detailed errors
- Verify CORS headers are set correctly

### Worker Issues

**401 Unauthorized:**
- Check that the `x-ext-token` values match in both files

**500 Internal Server Error:**
- Check Cloudflare Worker logs (in dashboard)
- Verify `OPENAI_API_KEY` is set correctly
- Test the API key with a curl command:
  ```bash
  curl https://api.openai.com/v1/chat/completions \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hello"}]}'
  ```

**CORS errors:**
- Make sure the Worker returns CORS headers for both OPTIONS and POST requests
- Check browser console for specific CORS error messages

---

## API Costs

- **OpenAI GPT-4o-mini**: ~$0.15 per million input tokens, ~$0.60 per million output tokens
- **DeepSeek**: Much cheaper, check their pricing page

Monitor your usage in the respective API provider's dashboard.

---

## License

MIT - Feel free to use and modify as needed!
