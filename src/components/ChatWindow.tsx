import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { streamChat, nonStreamChat } from '../services/openrouter';
import { scoreResponse, getBestResponse, shouldUpgrade } from '../services/scoring';
import { detectContextType, getAutoTuneSettings } from '../services/autotune';
import MessageBubble from './MessageBubble';
import type { ChatMessage, Message, ScoredResponse, Settings } from '../types';
import { Send, Loader2, StopCircle, Zap, Layers, MessageSquare } from 'lucide-react';

export default function ChatWindow() {
  const store = useAppStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeConv = store.conversations.find((c) => c.id === store.activeConversationId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages, store.streamingContent]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
    }
  }, [input]);

  function getEffectiveSettings(): Settings {
    if (store.settings.autoTune && input.trim()) {
      const ctx = detectContextType(input);
      store.setDetectedContext(ctx);
      const tuned = getAutoTuneSettings(ctx);
      return { ...store.settings, ...tuned };
    }
    return store.settings;
  }

  function getEndpoint(): string {
    return store.settings.customEndpoint || store.endpoint;
  }

  const handleSend = useCallback(async () => {
    if (!input.trim() || store.isStreaming) return;
    if (store.selectedModels.length === 0) return;

    const userText = input.trim();
    setInput('');
    store.setIsStreaming(true);
    store.clearStreamingContent();

    // Get or create conversation
    let convId = store.activeConversationId;
    if (!convId) {
      convId = store.createConversation();
    }

    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(36) + 'u',
      role: 'user',
      content: userText,
      timestamp: Date.now(),
    };
    store.addMessage(convId, userMsg);

    // Build messages array
    const conv = store.conversations.find((c) => c.id === convId);
    const history: ChatMessage[] = [];

    if (store.settings.useCustomSystemPrompt && store.settings.customSystemPrompt) {
      history.push({ role: 'system', content: store.settings.customSystemPrompt });
    }

    if (conv) {
      for (const m of conv.messages) {
        if (m.role !== 'system') {
          history.push({ role: m.role, content: m.content });
        }
      }
    }
    history.push({ role: 'user', content: userText });

    const settings = getEffectiveSettings();
    const endpoint = getEndpoint();

    // Track the last assistant messageId so errors can update it rather than appending a new bubble
    let lastMsgId: string | null = null;
    try {
      switch (store.chatMode) {
        case 'STANDARD':
          lastMsgId = await handleStandardMode(convId, history, settings, endpoint);
          break;
        case 'ULTRAPLINIAN':
          lastMsgId = await handleUltraPlinianMode(convId, history, settings, endpoint);
          break;
        case 'MULTI_MODEL':
          await handleMultiModelMode(convId, history, settings, endpoint);
          break;
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        const errText = `**Error:** ${err.message}`;
        if (lastMsgId) {
          // Update the existing placeholder instead of appending a duplicate
          store.updateMessage(convId, lastMsgId, errText);
        } else {
          store.addMessage(convId, {
            id: Date.now().toString(36) + 'e',
            role: 'assistant',
            content: errText,
            timestamp: Date.now(),
          });
        }
      }
    } finally {
      store.setIsStreaming(false);
      store.clearStreamingContent();
      abortRef.current = null;
    }
  }, [input, store]);

  async function handleStandardMode(
    convId: string, messages: ChatMessage[], settings: Settings, endpoint: string
  ): Promise<string> {
    const modelId = store.selectedModels[0];
    const model = store.models.find((m) => m.id === modelId);
    const controller = new AbortController();
    abortRef.current = controller;

    const messageId = Date.now().toString(36) + 'a';
    const assistantMsg: Message = {
      id: messageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      modelId,
      modelName: model?.name || modelId,
      mode: 'STANDARD',
    };
    store.addMessage(convId, assistantMsg);

    let fullContent = '';
    for await (const chunk of streamChat(store.apiKey, endpoint, messages, modelId, settings, controller.signal)) {
      fullContent += chunk;
      store.updateMessage(convId, messageId, fullContent);
      store.setStreamingContent(modelId, fullContent);
    }
    return messageId;
  }

  async function handleUltraPlinianMode(
    convId: string, messages: ChatMessage[], settings: Settings, endpoint: string
  ): Promise<string> {
    const controller = new AbortController();
    abortRef.current = controller;

    // Create placeholder assistant message
    const messageId = Date.now().toString(36) + 'a';
    const assistantMsg: Message = {
      id: messageId,
      role: 'assistant',
      content: '⏳ Querying multiple models...',
      timestamp: Date.now(),
      mode: 'ULTRAPLINIAN',
    };
    store.addMessage(convId, assistantMsg);

    // Query all selected models in parallel (non-streaming for scoring)
    const promises = store.selectedModels.map(async (modelId) => {
      const model = store.models.find((m) => m.id === modelId);
      try {
        const result = await nonStreamChat(
          store.apiKey, endpoint, messages, modelId, settings, controller.signal
        );
        return scoreResponse(result.content, result.durationMs, modelId, model?.name || modelId);
      } catch (err) {
        return {
          modelId,
          modelName: model?.name || modelId,
          content: '',
          score: 0,
          qualityScore: 0,
          filterednessScore: 0,
          speedScore: 0,
          durationMs: 0,
          isStreaming: false,
          error: err instanceof Error ? err.message : 'Failed',
        } as ScoredResponse;
      }
    });

    // Liquid Response: show best so far, upgrade if better arrives
    let currentBest: ScoredResponse | null = null;
    const allResponses: ScoredResponse[] = [];
    const minImprovement = 0.05;

    for (const promise of promises) {
      const response = await promise;
      allResponses.push(response);

      if (!response.error && shouldUpgrade(currentBest, response, minImprovement)) {
        currentBest = response;
        // Use store action (not direct mutation) to update score/model metadata
        store.updateMessage(convId, messageId, currentBest.content);
      }
    }

    // Store all responses for expandable view
    store.updateMessageMultiResponses(convId, messageId, allResponses);

    if (currentBest) {
      store.updateMessage(convId, messageId, currentBest.content);
    } else {
      store.updateMessage(convId, messageId, '**Error:** All models failed to respond.');
    }
    return messageId;
  }

  async function handleMultiModelMode(
    convId: string, messages: ChatMessage[], settings: Settings, endpoint: string
  ) {
    const controller = new AbortController();
    abortRef.current = controller;

    // Create one message per model
    const messageIds: Record<string, string> = {};

    for (const modelId of store.selectedModels) {
      const model = store.models.find((m) => m.id === modelId);
      const msgId = Date.now().toString(36) + modelId.slice(-4);
      messageIds[modelId] = msgId;
      const msg: Message = {
        id: msgId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        modelId,
        modelName: model?.name || modelId,
        mode: 'MULTI_MODEL',
      };
      store.addMessage(convId, msg);
    }

    // Stream all models in parallel
    const streamPromises = store.selectedModels.map(async (modelId) => {
      const msgId = messageIds[modelId];
      try {
        let fullContent = '';
        for await (const chunk of streamChat(store.apiKey, endpoint, messages, modelId, settings, controller.signal)) {
          fullContent += chunk;
          store.updateMessage(convId, msgId, fullContent);
          store.setStreamingContent(modelId, fullContent);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          store.updateMessage(convId, msgId, `**Error:** ${err.message}`);
        }
      }
    });

    await Promise.allSettled(streamPromises);
  }

  function handleStop() {
    abortRef.current?.abort();
    store.setIsStreaming(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const modeIcon = {
    STANDARD: <MessageSquare size={14} />,
    ULTRAPLINIAN: <Zap size={14} />,
    MULTI_MODEL: <Layers size={14} />,
  };

  if (!store.apiKey) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-display text-2xl text-cyber-cyan animate-glitch">G0DM0D20</h2>
          <p className="text-cyber-text-dim mt-2">Enter your API key to begin</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header bar */}
      <div className="h-12 border-b border-cyber-border bg-cyber-surface/50 flex items-center px-4 gap-3 shrink-0">
        <div className="flex items-center gap-2 text-sm text-cyber-text-dim">
          {modeIcon[store.chatMode]}
          <span className="font-mono text-xs">{store.chatMode.replace('_', '-')}</span>
        </div>
        <div className="h-4 w-px bg-cyber-border" />
        <div className="text-xs text-cyber-text-dim truncate">
          {store.selectedModels.length === 0 ? (
            <span className="text-cyber-warning">No model selected</span>
          ) : store.selectedModels.length === 1 ? (
            store.models.find(m => m.id === store.selectedModels[0])?.name || store.selectedModels[0]
          ) : (
            `${store.selectedModels.length} models selected`
          )}
        </div>
        {store.settings.autoTune && store.detectedContext && (
          <>
            <div className="h-4 w-px bg-cyber-border" />
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyber-violet/20 text-cyber-violet border border-cyber-violet/30 font-mono">
              {store.detectedContext}
            </span>
          </>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0">
        {!activeConv || activeConv.messages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          <>
            {activeConv.messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreaming={
                  store.isStreaming &&
                  msg.role === 'assistant' &&
                  idx === activeConv.messages.length - 1
                }
              />
            ))}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="p-4 border-t border-cyber-border bg-cyber-surface/30 shrink-0">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                store.selectedModels.length === 0
                  ? 'Select a model first...'
                  : 'Type your message... (Shift+Enter for newline)'
              }
              disabled={store.selectedModels.length === 0}
              rows={1}
              className="cyber-input w-full pr-12 resize-none min-h-[44px] max-h-[150px]"
            />
          </div>
          {store.isStreaming ? (
            <button
              onClick={handleStop}
              className="cyber-btn p-3 text-cyber-danger border-cyber-danger/30 hover:bg-cyber-danger/10"
            >
              <StopCircle size={18} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim() || store.selectedModels.length === 0}
              className="cyber-btn-primary p-3"
            >
              {store.isStreaming ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="text-center max-w-lg px-4">
        <h2 className="font-display text-4xl font-bold text-cyber-cyan mb-2 animate-glitch">
          G0DM0D20
        </h2>
        <p className="text-cyber-text-dim text-sm mb-8 font-mono">
          CYBERPUNK AI CHAT INTERFACE
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <FeatureCard
            icon={<MessageSquare size={18} />}
            title="Standard"
            desc="Stream from a single model in real-time"
          />
          <FeatureCard
            icon={<Zap size={18} />}
            title="UltraPlinian"
            desc="Query multiple models, auto-score, Liquid Response"
          />
          <FeatureCard
            icon={<Layers size={18} />}
            title="Multi-Model"
            desc="Side-by-side comparison of all responses"
          />
        </div>
        <div className="mt-6 text-xs text-cyber-text-dim/60 font-mono">
          Select a model and start typing to begin
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="cyber-card hover:cyber-glow transition-all duration-300 cursor-default">
      <div className="text-cyber-cyan mb-2">{icon}</div>
      <h3 className="text-sm font-display font-semibold text-cyber-text mb-1">{title}</h3>
      <p className="text-xs text-cyber-text-dim leading-relaxed">{desc}</p>
    </div>
  );
}
