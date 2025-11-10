/**
 * Cloudflare Worker for AI Assistant Chrome Extension
 *
 * This worker receives requests from the Chrome extension,
 * validates authentication, calls an OpenAI-compatible API,
 * and returns the AI response.
 *
 * Environment Variables Required:
 * - OPENAI_API_KEY: Your OpenAI API key
 *
 * To use DeepSeek instead:
 * 1. Change OPENAI_API_URL to 'https://api.deepseek.com/v1/chat/completions'
 * 2. Change the model to 'deepseek-chat' or 'deepseek-coder'
 * 3. Use your DeepSeek API key in env.OPENAI_API_KEY (or rename the env variable)
 */

// Configuration
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_MODEL = 'gpt-4o-mini';
const AUTH_TOKEN = 'my-hardcoded-token';

// Alternative configuration for DeepSeek (commented out):
// const OPENAI_API_URL = 'https://api.deepseek.com/v1/chat/completions';
// const OPENAI_MODEL = 'deepseek-chat';

export default {
  /**
   * Main fetch handler
   */
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleOptions(request);
    }

    // Only allow POST requests to /query
    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/query') {
      return handleQuery(request, env);
    }

    // Return 404 for all other routes
    return new Response('Not Found', {
      status: 404,
      headers: corsHeaders()
    });
  }
};

/**
 * Handle OPTIONS preflight requests
 */
function handleOptions(request) {
  return new Response(null, {
    status: 204,
    headers: corsHeaders()
  });
}

/**
 * Handle the main /query endpoint
 */
async function handleQuery(request, env) {
  try {
    // Verify authentication token
    const token = request.headers.get('x-ext-token');
    if (token !== AUTH_TOKEN) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid token' }),
        {
          status: 401,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders()
          }
        }
      );
    }

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON in request body' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders()
          }
        }
      );
    }

    const userInput = body.user_input;
    if (!userInput || typeof userInput !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid user_input field' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders()
          }
        }
      );
    }

    // Build the messages array for the AI model
    const messages = [
      {
        role: 'system',
        content: 'You are a concise AI assistant replying in English.'
      },
      {
        role: 'user',
        content: userInput
      }
    ];

    // Call the OpenAI-compatible API
    const apiResponse = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: messages
      })
    });

    // Check if API call was successful
    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error('OpenAI API error:', errorText);
      return new Response(
        JSON.stringify({
          error: `AI API error: ${apiResponse.status} ${apiResponse.statusText}`
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders()
          }
        }
      );
    }

    // Parse the API response
    const result = await apiResponse.json();

    // Extract the answer from the response
    const answer = result.choices?.[0]?.message?.content ?? '';

    if (!answer) {
      return new Response(
        JSON.stringify({ error: 'No response from AI model' }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders()
          }
        }
      );
    }

    // Return the answer to the extension
    return new Response(
      JSON.stringify({ answer }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders()
        }
      }
    );

  } catch (error) {
    console.error('Worker error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal server error: ' + error.message
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders()
        }
      }
    );
  }
}

/**
 * CORS headers for all responses
 *
 * For production, replace '*' with your specific Chrome extension origin:
 * 'Access-Control-Allow-Origin': 'chrome-extension://your-extension-id-here'
 */
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-ext-token'
  };
}
