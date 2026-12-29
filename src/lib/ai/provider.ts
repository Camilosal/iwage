/**
 * Shared LLM provider — unified interface for Meta (Muse Ember), OpenAI,
 * OpenRouter, and Gemini. Implements automatic multi-provider fallback: if the
 * primary provider fails (rate-limit, quota, overload, network), the system
 * tries the remaining providers in sequence before giving up. This keeps the
 * chatbot and every AI feature answering even when Meta is briefly overloaded.
 *
 * Meta's Muse Ember models are text/chat and speak the OpenAI-compatible
 * messages protocol on /chat/completions (drop-in with the OpenAI SDK), so they
 * share the `callOpenAICompatible` path with OpenAI and OpenRouter.
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  /** Sampling temperature (0-1). Default: 0.7 */
  temperature?: number;
  /** Max output tokens. Default: 500 */
  maxTokens?: number;
  /** Request timeout in ms. Default: 30000 */
  timeout?: number;
  /** Force JSON output (OpenAI-compatible providers). */
  jsonMode?: boolean;
}

export interface LLMResult {
  content: string;
  provider: string;
  model: string;
}

type Provider = 'meta' | 'openai' | 'openrouter' | 'gemini';

/** Returns the preferred provider (first to try). Meta is the intended primary. */
function getProvider(): Provider {
  const p = (process.env.AI_PROVIDER || 'meta').trim().toLowerCase();
  if (p === 'openai' || p === 'openrouter' || p === 'gemini') return p;
  return 'meta';
}

/** Returns the ordered fallback chain starting with the preferred provider */
function getFallbackChain(): Provider[] {
  const primary = getProvider();
  const all: Provider[] = ['meta', 'openai', 'openrouter', 'gemini'];
  return [primary, ...all.filter((p) => p !== primary)];
}

/** Check if an error is retryable (rate-limit / quota / transient server / overload) */
function isRetryableError(err: any): boolean {
  const msg = String(err?.message || '');
  return /429|402|50[0-4]|quota|rate.?limit|insufficient.?credits|RESOURCE_EXHAUSTED|overload|server_error|temporarily/i.test(msg);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** How many tries a single provider gets before we move on to the next in the chain. */
const ATTEMPTS_PER_PROVIDER = 3;

/** Exponential backoff with a touch of jitter, capped so a retry stays snappy. */
function backoffMs(attempt: number): number {
  const base = 700 * 2 ** (attempt - 1); // 700ms, 1400ms
  return Math.min(base + Math.random() * 250, 4000);
}

/**
 * Call the configured LLM provider with a list of messages.
 * Fallback + resilience: each provider gets a few in-place retries with backoff
 * when it fails transiently (rate-limit, quota, 5xx, Meta overload) — this keeps
 * load on the primary provider through brief overload instead of dumping straight
 * onto exhausted fallbacks. Once a provider's retries are spent we move to the
 * next. A hard error (bad request / auth, 4xx) is not retried and stops the chain.
 */
export async function callLLM(messages: LLMMessage[], opts: LLMOptions = {}): Promise<LLMResult> {
  const { temperature = 0.7, maxTokens = 500, timeout = 30_000, jsonMode = false } = opts;
  const routerBaseUrl = process.env.LLM_ROUTER_BASE_URL;
  const routerApiKey = process.env.LLM_ROUTER_API_KEY;
  if (routerBaseUrl && routerApiKey) {
    const body: Record<string, unknown> = {
      model: 'profile:text_standard',
      messages,
      max_tokens: maxTokens,
      temperature,
    };
    if (jsonMode) body.response_format = { type: 'json_object' };

    const response = await fetch(`${routerBaseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${routerApiKey}`,
        'X-LLM-Service': process.env.LLM_SERVICE_ID || 'iwage',
        'X-LLM-Profile': process.env.LLM_ROUTER_PROFILE || 'text_standard',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new Error(`LLM router error: ${response.status}`);
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    return {
      content: content.replace(/<think>[\s\S]*?<\/think>/g, '').trim(),
      provider: response.headers.get('x-llm-provider') || 'llm-router',
      model: response.headers.get('x-llm-model') || 'profile:text_standard',
    };
  }

  const chain = getFallbackChain();
  const errors: string[] = [];

  for (const provider of chain) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_PROVIDER; attempt++) {
      try {
        if (provider === 'gemini') {
          return await callGemini(messages, { temperature, maxTokens, timeout });
        }
        return await callOpenAICompatible(messages, { temperature, maxTokens, timeout, provider, jsonMode });
      } catch (err: any) {
        const errMsg = err?.message || 'Unknown error';
        errors.push(`[${provider}#${attempt}] ${errMsg}`);
        console.warn(`[ai-provider] ${provider} ${attempt}/${ATTEMPTS_PER_PROVIDER} failed: ${errMsg.slice(0, 120)}`);

        // Hard error (bad request / auth): stop the whole chain — no provider will
        // accept the same request, and it isn't a transient blip worth retrying.
        if (!isRetryableError(err)) throw err;
        // Transient: back off and retry the same provider; when retries are spent,
        // the outer loop falls through to the next provider.
        if (attempt < ATTEMPTS_PER_PROVIDER) await sleep(backoffMs(attempt));
      }
    }
  }

  // All providers exhausted
  throw new Error(`All AI providers exhausted. Errors: ${errors.join(' | ')}`);
}

/**
 * Call LLM and parse JSON from the response.
 * Handles markdown code blocks and raw JSON.
 */
export async function callLLMJson<T = any>(messages: LLMMessage[], opts: LLMOptions = {}): Promise<T> {
  const optsWithJson: LLMOptions = { ...opts, jsonMode: true };
  const result = await callLLM(messages, optsWithJson);
  const stripped = result.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  const jsonMatch = stripped.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('LLM did not return valid JSON');
  return JSON.parse(jsonMatch[0]) as T;
}

// ── Internal implementations ─────────────────────────────

async function callOpenAICompatible(
  messages: LLMMessage[],
  opts: { temperature: number; maxTokens: number; timeout: number; provider: 'meta' | 'openai' | 'openrouter'; jsonMode: boolean }
): Promise<LLMResult> {
  const { temperature, maxTokens, timeout, provider, jsonMode } = opts;

  // Meta (Muse Ember), OpenAI and OpenRouter all speak the OpenAI-compatible
  // messages protocol on /chat/completions; only the key, base URL and default
  // model differ. Meta is the intended primary (see getProvider).
  const cfg = {
    meta: {
      apiKey: process.env.META_API_KEY,
      baseUrl: process.env.META_BASE_URL || 'https://api.meta.ai/v1',
      model: process.env.META_MODEL || 'muse-ember-1.1',
    },
    openrouter: {
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: 'https://openrouter.ai/api/v1',
      model: process.env.OPENROUTER_MODEL || 'meta/muse-ember-1.1:free',
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY,
      baseUrl: process.env.OPENAI_BASE_URL || 'https://opencode.ai/zen/go/v1',
      model: process.env.OPENAI_MODEL || 'minimax-m4',
    },
  }[provider];

  if (!cfg.apiKey) throw new Error(`${provider.toUpperCase()}_API_KEY not configured — quota/rate-limit`);

  const body: Record<string, unknown> = { model: cfg.model, messages, max_tokens: maxTokens, temperature };
  if (jsonMode) body.response_format = { type: 'json_object' };

  const post = () => fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });

  let res = await post();
  // Some OpenAI-compatible backends reject `response_format` with a 400. If the
  // only reason we differ from a plain call is the JSON request, drop it and try
  // once more — callLLMJson still extracts JSON from the text reply, so behavior
  // holds even if a provider doesn't implement enforced JSON mode.
  if (res.status === 400 && jsonMode && 'response_format' in body) {
    delete body.response_format;
    res = await post();
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`AI provider error (${provider}): ${res.status} — ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  const rawContent = data.choices?.[0]?.message?.content || '';
  const content = rawContent.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

  return { content, provider, model: cfg.model };
}

async function callGemini(
  messages: LLMMessage[],
  opts: { temperature: number; maxTokens: number; timeout: number }
): Promise<LLMResult> {
  const { temperature, maxTokens, timeout } = opts;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured — quota/rate-limit');

  const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

  // Gemini uses contents[] + systemInstruction
  const systemMsg = messages.find((m) => m.role === 'system');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const body: any = {
    contents,
    generationConfig: { temperature, maxOutputTokens: maxTokens },
  };
  if (systemMsg) {
    body.systemInstruction = { parts: [{ text: systemMsg.content }] };
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    }
  );

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini error: ${res.status} — ${errBody.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  return { content, provider: 'gemini', model };
}
