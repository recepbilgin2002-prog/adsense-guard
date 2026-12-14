import type { AiProviderName } from '../types.js';

export interface AiProvider {
  name: AiProviderName;
  model: string;
  /** Send a system + user prompt and return the raw JSON text of the model's answer. */
  complete(system: string, user: string): Promise<string>;
}

export const DEFAULT_MODELS: Record<AiProviderName, string> = {
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.0-flash',
  anthropic: 'claude-haiku-5-5',
};

export const KEY_ENV: Record<AiProviderName, string[]> = {
  openai: ['ADSENSE_GUARD_AI_KEY', 'OPENAI_API_KEY'],
  gemini: ['ADSENSE_GUARD_AI_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  anthropic: ['ADSENSE_GUARD_AI_KEY', 'ANTHROPIC_API_KEY'],
};

export function resolveKey(name: AiProviderName, explicit?: string): string | undefined {
  if (explicit) return explicit;
  for (const env of KEY_ENV[name]) {
    const v = process.env[env];
    if (v) return v;
  }
  return undefined;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      // Never echo the request (it may carry credentials); status is enough.
      throw new Error(`AI provider returned HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function createProvider(name: AiProviderName, apiKey: string, model?: string): AiProvider {
  const m = model ?? DEFAULT_MODELS[name];

  if (name === 'openai') {
    return {
      name,
      model: m,
      async complete(system, user) {
        const data = await postJson(
          'https://api.openai.com/v1/chat/completions',
          { authorization: `Bearer ${apiKey}` },
          {
            model: m,
            temperature: 0,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          },
        );
        return String(data?.choices?.[0]?.message?.content ?? '');
      },
    };
  }

  if (name === 'gemini') {
    return {
      name,
      model: m,
      async complete(system, user) {
        const data = await postJson(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
          { 'x-goog-api-key': apiKey },
          {
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: { temperature: 0, responseMimeType: 'application/json' },
          },
        );
        return String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '');
      },
    };
  }

  return {
    name,
    model: m,
    async complete(system, user) {
      const data = await postJson(
        'https://api.anthropic.com/v1/messages',
        { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        {
          model: m,
          max_tokens: 1200,
          temperature: 0,
          system,
          messages: [{ role: 'user', content: user }],
        },
      );
      return String(data?.content?.[0]?.text ?? '');
    },
  };
}
