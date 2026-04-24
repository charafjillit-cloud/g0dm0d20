import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppState, CategorizedModel, ChatMode, Conversation, ContextType, Message, Settings, ScoredResponse } from '../types';

const defaultSettings: Settings = {
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 4096,
  frequencyPenalty: 0,
  presencePenalty: 0,
  noLogMode: false,
  autoTune: false,
  customEndpoint: '',
  customSystemPrompt: '',
  useCustomSystemPrompt: false,
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // API
      apiKey: '',
      endpoint: 'https://openrouter.ai/api/v1',

      // Settings
      settings: defaultSettings,

      // Models
      models: [],
      selectedModels: [],
      modelsLoading: false,

      // Conversations
      conversations: [],
      activeConversationId: null,

      // UI
      sidebarOpen: true,
      chatMode: 'STANDARD' as ChatMode,
      isStreaming: false,
      streamingContent: {},
      detectedContext: null,

      // Actions
      setApiKey: (key: string) => set({ apiKey: key }),
      setEndpoint: (endpoint: string) => set({ endpoint }),
      updateSettings: (partial: Partial<Settings>) =>
        set((state) => ({ settings: { ...state.settings, ...partial } })),
      setModels: (models: CategorizedModel[]) => set({ models }),
      toggleModelSelection: (modelId: string) =>
        set((state) => {
          const selected = state.selectedModels.includes(modelId)
            ? state.selectedModels.filter((id) => id !== modelId)
            : [...state.selectedModels, modelId];
          return { selectedModels: selected };
        }),
      setSelectedModels: (ids: string[]) => set({ selectedModels: ids }),
      setModelsLoading: (loading: boolean) => set({ modelsLoading: loading }),

      createConversation: () => {
        const id = generateId();
        const conversation: Conversation = {
          id,
          title: 'New Chat',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          mode: get().chatMode,
        };
        set((state) => ({
          conversations: [conversation, ...state.conversations],
          activeConversationId: id,
        }));
        return id;
      },
      setActiveConversation: (id: string | null) => set({ activeConversationId: id }),
      addMessage: (conversationId: string, message: Message) =>
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== conversationId) return c;
            const updated = { ...c, messages: [...c.messages, message], updatedAt: Date.now() };
            // Auto-title from first user message
            if (c.title === 'New Chat' && message.role === 'user') {
              updated.title = message.content.substring(0, 50) + (message.content.length > 50 ? '...' : '');
            }
            return updated;
          }),
        })),
      updateMessage: (conversationId: string, messageId: string, content: string) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id !== conversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId ? { ...m, content } : m
                  ),
                  updatedAt: Date.now(),
                }
          ),
        })),
      updateMessageMultiResponses: (conversationId: string, messageId: string, responses: ScoredResponse[]) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id !== conversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId ? { ...m, multiResponses: responses } : m
                  ),
                  updatedAt: Date.now(),
                }
          ),
        })),
      deleteConversation: (id: string) =>
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== id),
          activeConversationId:
            state.activeConversationId === id ? null : state.activeConversationId,
        })),
      renameConversation: (id: string, title: string) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === id ? { ...c, title } : c
          ),
        })),

      setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
      setChatMode: (mode: ChatMode) => set({ chatMode: mode }),
      setIsStreaming: (streaming: boolean) => set({ isStreaming: streaming }),
      setStreamingContent: (key: string, content: string) =>
        set((state) => ({
          streamingContent: { ...state.streamingContent, [key]: content },
        })),
      clearStreamingContent: () => set({ streamingContent: {} }),
      setDetectedContext: (ctx: ContextType | null) => set({ detectedContext: ctx }),

      clearAllData: () => {
        localStorage.removeItem('g0dm0d20-store');
        set({
          apiKey: '',
          conversations: [],
          activeConversationId: null,
          selectedModels: [],
          models: [],
          settings: defaultSettings,
          streamingContent: {},
        });
      },
      exportData: () => {
        const state = get();
        const data = {
          conversations: state.conversations,
          settings: state.settings,
          selectedModels: state.selectedModels,
          chatMode: state.chatMode,
          endpoint: state.endpoint,
        };
        return JSON.stringify(data, null, 2);
      },
      importData: (json: string) => {
        try {
          const data = JSON.parse(json);
          if (data.conversations) {
            set({
              conversations: data.conversations,
              settings: data.settings || defaultSettings,
              selectedModels: data.selectedModels || [],
              chatMode: data.chatMode || 'STANDARD',
              endpoint: data.endpoint || 'https://openrouter.ai/api/v1',
            });
            return true;
          }
          return false;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'g0dm0d20-store',
      partialize: (state) => ({
        apiKey: state.apiKey,
        endpoint: state.endpoint,
        settings: state.settings,
        models: state.models,
        selectedModels: state.selectedModels,
        conversations: state.conversations,
        activeConversationId: state.activeConversationId,
        chatMode: state.chatMode,
      }),
    }
  )
);
