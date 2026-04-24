// ─── OpenRouter API Types ─────────────────────────────────────────

export interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  context_length: number;
  pricing: {
    prompt: string;
    completion: string;
  };
  top_provider?: {
    max_completion_tokens?: number;
  };
  architecture?: {
    modality: string;
    tokenizer: string;
  };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stream?: boolean;
}

export interface StreamDelta {
  choices: Array<{
    delta: {
      content?: string;
      role?: string;
    };
    finish_reason: string | null;
    index: number;
  }>;
  id: string;
  model: string;
}

export interface CompletionResponse {
  id: string;
  model: string;
  choices: Array<{
    message: ChatMessage;
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// ─── Model Tiers ──────────────────────────────────────────────────

export type ModelTier = 'FAST' | 'STANDARD' | 'SMART' | 'POWER' | 'ULTRA';

export interface CategorizedModel extends OpenRouterModel {
  tier: ModelTier;
  promptPricePerM: number;
}

// ─── Chat Modes ───────────────────────────────────────────────────

export type ChatMode = 'STANDARD' | 'ULTRAPLINIAN' | 'MULTI_MODEL';

// ─── Scoring ──────────────────────────────────────────────────────

export interface ScoredResponse {
  modelId: string;
  modelName: string;
  content: string;
  score: number;
  qualityScore: number;
  filterednessScore: number;
  speedScore: number;
  durationMs: number;
  isStreaming: boolean;
  error?: string;
}

export interface LiquidResponseConfig {
  minImprovement: number;
  maxAttempts: number;
  targetQuality: number;
}

// ─── Context Types ────────────────────────────────────────────────

export type ContextType = 'code' | 'creative' | 'analytical' | 'chat' | 'chaos';

// ─── Settings ─────────────────────────────────────────────────────

export interface Settings {
  temperature: number;
  topP: number;
  maxTokens: number;
  frequencyPenalty: number;
  presencePenalty: number;
  noLogMode: boolean;
  autoTune: boolean;
  customEndpoint: string;
  customSystemPrompt: string;
  useCustomSystemPrompt: boolean;
}

// ─── Conversation ─────────────────────────────────────────────────

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  modelId?: string;
  modelName?: string;
  score?: number;
  mode?: ChatMode;
  multiResponses?: ScoredResponse[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  mode: ChatMode;
}

// ─── App State ────────────────────────────────────────────────────

export interface AppState {
  // API
  apiKey: string;
  endpoint: string;

  // Settings
  settings: Settings;

  // Models
  models: CategorizedModel[];
  selectedModels: string[];
  modelsLoading: boolean;

  // Conversations
  conversations: Conversation[];
  activeConversationId: string | null;

  // UI
  sidebarOpen: boolean;
  chatMode: ChatMode;
  isStreaming: boolean;
  streamingContent: Record<string, string>;
  detectedContext: ContextType | null;

  // Actions
  setApiKey: (key: string) => void;
  setEndpoint: (endpoint: string) => void;
  updateSettings: (settings: Partial<Settings>) => void;
  setModels: (models: CategorizedModel[]) => void;
  toggleModelSelection: (modelId: string) => void;
  setSelectedModels: (ids: string[]) => void;
  setModelsLoading: (loading: boolean) => void;

  createConversation: () => string;
  setActiveConversation: (id: string | null) => void;
  addMessage: (conversationId: string, message: Message) => void;
  updateMessage: (conversationId: string, messageId: string, content: string) => void;
  updateMessageMultiResponses: (conversationId: string, messageId: string, responses: ScoredResponse[]) => void;
  deleteConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;

  setSidebarOpen: (open: boolean) => void;
  setChatMode: (mode: ChatMode) => void;
  setIsStreaming: (streaming: boolean) => void;
  setStreamingContent: (key: string, content: string) => void;
  clearStreamingContent: () => void;
  setDetectedContext: (ctx: ContextType | null) => void;

  clearAllData: () => void;
  exportData: () => string;
  importData: (json: string) => boolean;
}
