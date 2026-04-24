import type { CategorizedModel, ChatMessage, CompletionRequest, ModelTier, OpenRouterModel, Settings, StreamDelta } from '../types';

function getEndpoint(customEndpoint: string): string {
  return customEndpoint || 'https://openrouter.ai/api/v1';
}

function categorizeTier(model: OpenRouterModel): ModelTier {
  const price = parseFloat(model.pricing?.prompt || '0') * 1_000_000;
  if (price === 0) return 'FAST';
  if (price < 0.5) return 'FAST';
  if (price < 2) return 'STANDARD';
  if (price < 8) return 'SMART';
  if (price < 20) return 'POWER';
  return 'ULTRA';
}

export async function fetchModels(
  apiKey: string,
  customEndpoint: string
): Promise<CategorizedModel[]> {
  const endpoint = getEndpoint(customEndpoint);
  const res = await fetch(`${endpoint}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch models: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  const models: OpenRouterModel[] = data.data || [];

  return models
    .filter((m) => m.id && m.name)
    .map((m) => ({
      ...m,
      tier: categorizeTier(m),
      promptPricePerM: parseFloat(m.pricing?.prompt || '0') * 1_000_000,
    }))
    .sort((a, b) => a.promptPricePerM - b.promptPricePerM);
}

export async function* streamChat(
  apiKey: string,
  customEndpoint: string,
  messages: ChatMessage[],
  model: string,
  settings: Settings,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const endpoint = getEndpoint(customEndpoint);
  const requestBody: CompletionRequest & { provider?: object } = {
    model,
    messages,
    temperature: settings.temperature,
    top_p: settings.topP,
    max_tokens: settings.maxTokens,
    frequency_penalty: settings.frequencyPenalty,
    presence_penalty: settings.presencePenalty,
    stream: true,
  };

  if (settings.noLogMode) {
    requestBody.provider = { allow_fallbacks: true, require_parameters: false };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'HTTP-Referer': window.location.origin,
    'X-Title': 'G0DM0D20',
  };

  const res = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(requestBody),
    signal,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') return;

      try {
        const parsed: StreamDelta = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // Skip malformed JSON
      }
    }
  }
}

export async function nonStreamChat(
  apiKey: string,
  customEndpoint: string,
  messages: ChatMessage[],
  model: string,
  settings: Settings,
  signal?: AbortSignal
): Promise<{ content: string; durationMs: number }> {
  const endpoint = getEndpoint(customEndpoint);
  const start = performance.now();

  const requestBody: CompletionRequest & { provider?: object } = {
    model,
    messages,
    temperature: settings.temperature,
    top_p: settings.topP,
    max_tokens: settings.maxTokens,
    frequency_penalty: settings.frequencyPenalty,
    presence_penalty: settings.presencePenalty,
    stream: false,
  };

  if (settings.noLogMode) {
    requestBody.provider = { allow_fallbacks: true };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'HTTP-Referer': window.location.origin,
    'X-Title': 'G0DM0D20',
  };

  const res = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(requestBody),
    signal,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  const durationMs = performance.now() - start;
  return { content, durationMs };
}
