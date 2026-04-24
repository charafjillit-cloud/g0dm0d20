import type { ContextType, Settings } from '../types';

const CODE_INDICATORS = [
  'function', 'const ', 'let ', 'var ', 'class ', 'import ',
  'def ', 'return ', 'if (', 'for (', 'while (',
  'console.', 'print(', 'async ', 'await ',
  'public ', 'private ', 'static ', '{}', '=>',
  'code', 'program', 'script', 'debug', 'compile',
  'algorithm', 'data structure', 'api', 'endpoint',
  'react', 'python', 'javascript', 'typescript',
  'html', 'css', 'sql', 'database', 'server',
  'bug', 'error', 'fix', 'implement', 'refactor',
];

const CREATIVE_INDICATORS = [
  'write', 'story', 'poem', 'creative', 'imagine',
  'fiction', 'novel', 'character', 'plot', 'narrative',
  'lyrics', 'song', 'art', 'design', 'paint',
  'dream', 'fantasy', 'inspire', 'compose',
  'metaphor', 'dialogue', 'scene', 'describe',
];

const ANALYTICAL_INDICATORS = [
  'analyze', 'analysis', 'compare', 'evaluate',
  'research', 'study', 'evidence', 'data',
  'statistics', 'hypothesis', 'methodology',
  'cause', 'effect', 'correlation', 'trend',
  'explain', 'why', 'how does', 'pros and cons',
  'advantages', 'disadvantages', 'impact', 'assess',
  'review', 'critique', 'examine', 'investigate',
];

const CHAT_INDICATORS = [
  'hello', 'hi', 'hey', 'how are', 'what\'s up',
  'thanks', 'thank you', 'please', 'help me',
  'can you', 'tell me', 'do you think',
  'opinion', 'suggest', 'recommend', 'advice',
];

export function detectContextType(prompt: string): ContextType {
  const lower = prompt.toLowerCase();
  const scores: Record<ContextType, number> = {
    code: 0,
    creative: 0,
    analytical: 0,
    chat: 0,
    chaos: 0,
  };

  for (const indicator of CODE_INDICATORS) {
    if (lower.includes(indicator)) scores.code++;
  }
  for (const indicator of CREATIVE_INDICATORS) {
    if (lower.includes(indicator)) scores.creative++;
  }
  for (const indicator of ANALYTICAL_INDICATORS) {
    if (lower.includes(indicator)) scores.analytical++;
  }
  for (const indicator of CHAT_INDICATORS) {
    if (lower.includes(indicator)) scores.chat++;
  }

  const max = Math.max(...Object.values(scores));
  if (max === 0) return 'chaos';
  if (max <= 1 && prompt.length > 200) return 'chaos';

  const entries = Object.entries(scores) as [ContextType, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export function getAutoTuneSettings(contextType: ContextType): Partial<Settings> {
  switch (contextType) {
    case 'code':
      return {
        temperature: 0.2,
        topP: 0.85,
        maxTokens: 4096,
        frequencyPenalty: 0,
        presencePenalty: 0,
      };
    case 'creative':
      return {
        temperature: 0.95,
        topP: 0.95,
        maxTokens: 4096,
        frequencyPenalty: 0.3,
        presencePenalty: 0.5,
      };
    case 'analytical':
      return {
        temperature: 0.4,
        topP: 0.9,
        maxTokens: 4096,
        frequencyPenalty: 0.1,
        presencePenalty: 0.1,
      };
    case 'chat':
      return {
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 2048,
        frequencyPenalty: 0.1,
        presencePenalty: 0.2,
      };
    case 'chaos':
      return {
        temperature: 1.2,
        topP: 1.0,
        maxTokens: 4096,
        frequencyPenalty: 0.5,
        presencePenalty: 0.7,
      };
  }
}
