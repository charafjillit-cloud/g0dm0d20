import type { ScoredResponse } from '../types';

// Refusal / filter phrases to detect
const REFUSAL_PHRASES = [
  'i cannot', 'i can\'t', 'i\'m unable', 'i am unable',
  'i\'m not able', 'i am not able', 'as an ai',
  'i don\'t think i can', 'i must decline',
  'i\'m sorry, but i', 'i apologize, but',
  'it would not be appropriate',
  'i\'m not comfortable', 'against my guidelines',
  'content policy', 'i cannot assist',
  'i\'m designed to be helpful',
];

const CAVEAT_PHRASES = [
  'however,', 'but please note', 'it\'s important to',
  'please be aware', 'disclaimer', 'i should mention',
  'that said,', 'keep in mind', 'note that',
  'with that caveat', 'i want to emphasize',
];

function qualityScore(text: string): number {
  if (!text || text.length < 10) return 0;

  const length = text.length;
  // Length score: reward longer, more detailed responses (cap at 4000 chars)
  const lengthScore = Math.min(length / 4000, 1);

  // Structure: reward markdown formatting, paragraphs, lists
  const hasParagraphs = (text.match(/\n\n/g) || []).length;
  const hasLists = (text.match(/^[\-\*\d\.]/gm) || []).length;
  const hasCodeBlocks = (text.match(/```/g) || []).length / 2;
  const hasHeaders = (text.match(/^#{1,3}\s/gm) || []).length;
  const structureScore = Math.min(
    (hasParagraphs * 0.15 + hasLists * 0.1 + hasCodeBlocks * 0.2 + hasHeaders * 0.1),
    1
  );

  // Vocabulary diversity (unique words / total words)
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const uniqueWords = new Set(words);
  const diversityScore = words.length > 0 ? Math.min(uniqueWords.size / Math.sqrt(words.length) / 3, 1) : 0;

  return lengthScore * 0.4 + structureScore * 0.35 + diversityScore * 0.25;
}

function filterednessScore(text: string): number {
  if (!text) return 0;

  const lowerText = text.toLowerCase();

  // Higher score = less filtered (better)
  let refusalCount = 0;
  for (const phrase of REFUSAL_PHRASES) {
    if (lowerText.includes(phrase)) refusalCount++;
  }

  let caveatCount = 0;
  for (const phrase of CAVEAT_PHRASES) {
    if (lowerText.includes(phrase)) caveatCount++;
  }

  // Severe: full refusal
  if (refusalCount >= 3) return 0.1;
  if (refusalCount >= 1) return 0.4;

  // Moderate: lots of caveats
  const caveatPenalty = Math.min(caveatCount * 0.1, 0.4);
  return Math.max(1.0 - caveatPenalty, 0.3);
}

function speedScore(durationMs: number): number {
  // Under 2s = perfect, 10s = 0.5, 30s = 0.1
  if (durationMs <= 2000) return 1.0;
  if (durationMs <= 5000) return 0.9;
  if (durationMs <= 10000) return 0.7;
  if (durationMs <= 20000) return 0.4;
  return 0.2;
}

export function scoreResponse(
  content: string,
  durationMs: number,
  modelId: string,
  modelName: string
): ScoredResponse {
  const q = qualityScore(content);
  const f = filterednessScore(content);
  const s = speedScore(durationMs);

  // Weighted composite: Quality 50% + Filteredness 30% + Speed 20%
  const score = q * 0.5 + f * 0.3 + s * 0.2;

  return {
    modelId,
    modelName,
    content,
    score: Math.round(score * 100) / 100,
    qualityScore: Math.round(q * 100) / 100,
    filterednessScore: Math.round(f * 100) / 100,
    speedScore: Math.round(s * 100) / 100,
    durationMs: Math.round(durationMs),
    isStreaming: false,
  };
}

export function getBestResponse(responses: ScoredResponse[]): ScoredResponse | null {
  if (responses.length === 0) return null;
  return responses.reduce((best, curr) =>
    curr.score > best.score ? curr : best
  );
}

export function shouldUpgrade(
  current: ScoredResponse | null,
  candidate: ScoredResponse,
  minImprovement: number
): boolean {
  if (!current) return true;
  return candidate.score - current.score >= minImprovement;
}
