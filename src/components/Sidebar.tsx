import { useState, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { ChatMode, ModelTier } from '../types';
import {
  Settings, Zap, Brain, Layers, MessageSquare, ChevronDown, ChevronRight,
  RefreshCw, Download, Upload, Trash2, AlertTriangle, Key, Globe,
  Sparkles, Plus, X, Search, Check,
} from 'lucide-react';

const TIERS: { key: ModelTier; label: string; color: string }[] = [
  { key: 'FAST', label: 'FAST', color: 'text-green-400' },
  { key: 'STANDARD', label: 'STD', color: 'text-blue-400' },
  { key: 'SMART', label: 'SMART', color: 'text-yellow-400' },
  { key: 'POWER', label: 'POWER', color: 'text-orange-400' },
  { key: 'ULTRA', label: 'ULTRA', color: 'text-red-400' },
];

const MODES: { key: ChatMode; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: 'STANDARD', label: 'Standard', icon: <MessageSquare size={16} />, desc: 'Single model, streaming' },
  { key: 'ULTRAPLINIAN', label: 'UltraPlinian', icon: <Zap size={16} />, desc: 'Parallel query + scoring' },
  { key: 'MULTI_MODEL', label: 'Multi-Model', icon: <Layers size={16} />, desc: 'Side-by-side comparison' },
];

interface SidebarProps {
  onRefreshModels: () => void;
}

export default function Sidebar({ onRefreshModels }: SidebarProps) {
  const store = useAppStore();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(true);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [activeTier, setActiveTier] = useState<ModelTier>('SMART');
  const [modelSearch, setModelSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tierModels = store.models.filter(
    (m) => m.tier === activeTier &&
    (modelSearch === '' || m.name.toLowerCase().includes(modelSearch.toLowerCase()) || m.id.toLowerCase().includes(modelSearch.toLowerCase()))
  );

  function handleExport() {
    const data = store.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `g0dm0d20-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = store.importData(reader.result as string);
      if (!result) alert('Invalid backup file');
    };
    reader.readAsText(file);
  }

  function handleClearAll() {
    if (confirmClear) {
      store.clearAllData();
      setConfirmClear(false);
      window.location.reload();
    } else {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
    }
  }

  return (
    <div className="w-80 h-full bg-cyber-surface border-r border-cyber-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-cyber-border shrink-0">
        <h1 className="font-display text-xl font-bold text-cyber-cyan animate-glitch tracking-wider">
          G0DM0D20
        </h1>
        <p className="text-[10px] font-mono text-cyber-text-dim mt-0.5 tracking-widest uppercase">
          AI Chat Interface
        </p>
      </div>

      {/* New Chat */}
      <div className="p-3 border-b border-cyber-border shrink-0">
        <button
          onClick={() => store.createConversation()}
          className="cyber-btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm"
        >
          <Plus size={16} /> New Chat
        </button>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Chat Mode */}
        <div className="p-3 border-b border-cyber-border">
          <div className="text-[10px] font-mono text-cyber-text-dim mb-2 tracking-widest uppercase">
            Chat Mode
          </div>
          <div className="space-y-1">
            {MODES.map((mode) => (
              <button
                key={mode.key}
                onClick={() => store.setChatMode(mode.key)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all
                  ${store.chatMode === mode.key
                    ? 'bg-cyber-cyan/10 border border-cyber-cyan/30 text-cyber-cyan'
                    : 'hover:bg-cyber-surface-2 text-cyber-text-dim border border-transparent'
                  }`}
              >
                {mode.icon}
                <div className="text-left">
                  <div className="font-medium">{mode.label}</div>
                  <div className="text-[10px] opacity-60">{mode.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Model Selector */}
        <div className="border-b border-cyber-border">
          <button
            onClick={() => setModelsOpen(!modelsOpen)}
            className="w-full flex items-center justify-between p-3 text-sm font-mono text-cyber-text-dim hover:text-cyber-text"
          >
            <span className="flex items-center gap-2">
              <Brain size={14} />
              MODELS ({store.selectedModels.length})
            </span>
            {modelsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>

          {modelsOpen && (
            <div className="px-3 pb-3 animate-fade-in">
              <div className="flex items-center gap-1 mb-2">
                <button
                  onClick={onRefreshModels}
                  disabled={store.modelsLoading}
                  className="p-1.5 rounded hover:bg-cyber-surface-2 text-cyber-text-dim"
                  title="Refresh models"
                >
                  <RefreshCw size={12} className={store.modelsLoading ? 'animate-spin' : ''} />
                </button>
                <div className="relative flex-1">
                  <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-cyber-text-dim" />
                  <input
                    type="text"
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full bg-cyber-bg border border-cyber-border rounded px-2 py-1 pl-7 text-xs
                             text-cyber-text placeholder:text-cyber-text-dim/50
                             focus:outline-none focus:border-cyber-cyan/30"
                  />
                </div>
              </div>

              {/* Tier tabs */}
              <div className="flex gap-1 mb-2">
                {TIERS.map((tier) => {
                  const count = store.models.filter(m => m.tier === tier.key).length;
                  return (
                    <button
                      key={tier.key}
                      onClick={() => setActiveTier(tier.key)}
                      className={`flex-1 text-[9px] font-mono py-1.5 rounded transition-all
                        ${activeTier === tier.key
                          ? `bg-cyber-surface-3 ${tier.color} border border-current/30`
                          : 'text-cyber-text-dim hover:bg-cyber-surface-2 border border-transparent'
                        }`}
                    >
                      {tier.label}
                      <span className="block opacity-50">{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Model list */}
              <div className="max-h-48 overflow-y-auto space-y-0.5">
                {tierModels.length === 0 ? (
                  <p className="text-xs text-cyber-text-dim text-center py-3">
                    {store.modelsLoading ? 'Loading...' : 'No models found'}
                  </p>
                ) : (
                  tierModels.map((model) => {
                    const isSelected = store.selectedModels.includes(model.id);
                    return (
                      <button
                        key={model.id}
                        onClick={() => store.toggleModelSelection(model.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs transition-all
                          ${isSelected
                            ? 'bg-cyber-cyan/10 text-cyber-cyan'
                            : 'hover:bg-cyber-surface-2 text-cyber-text-dim'
                          }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0
                          ${isSelected ? 'border-cyber-cyan bg-cyber-cyan/20' : 'border-cyber-border'}`}>
                          {isSelected && <Check size={10} />}
                        </div>
                        <span className="truncate">{model.name}</span>
                      </button>
                    );
                  })
                )}
              </div>

              {store.selectedModels.length > 0 && (
                <button
                  onClick={() => store.setSelectedModels([])}
                  className="text-[10px] text-cyber-text-dim hover:text-cyber-danger mt-1"
                >
                  Clear selection
                </button>
              )}
            </div>
          )}
        </div>

        {/* Custom System Prompt */}
        <div className="p-3 border-b border-cyber-border">
          <label className="flex items-center justify-between cursor-pointer mb-2">
            <span className="text-xs font-mono text-cyber-text-dim flex items-center gap-2">
              <Sparkles size={14} />
              System Prompt
            </span>
            <div
              onClick={() => store.updateSettings({ useCustomSystemPrompt: !store.settings.useCustomSystemPrompt })}
              className={`w-9 h-5 rounded-full transition-all cursor-pointer flex items-center
                ${store.settings.useCustomSystemPrompt ? 'bg-cyber-cyan/30' : 'bg-cyber-surface-3'}`}
            >
              <div className={`w-4 h-4 rounded-full transition-all mx-0.5
                ${store.settings.useCustomSystemPrompt ? 'translate-x-4 bg-cyber-cyan' : 'bg-cyber-text-dim'}`} />
            </div>
          </label>
          {store.settings.useCustomSystemPrompt && (
            <textarea
              value={store.settings.customSystemPrompt}
              onChange={(e) => store.updateSettings({ customSystemPrompt: e.target.value })}
              placeholder="Enter system prompt..."
              rows={3}
              className="cyber-input w-full text-xs resize-none"
            />
          )}
        </div>

        {/* Settings */}
        <div className="border-b border-cyber-border">
          <button
            onClick={() => setSettingsOpen(!settingsOpen)}
            className="w-full flex items-center justify-between p-3 text-sm font-mono text-cyber-text-dim hover:text-cyber-text"
          >
            <span className="flex items-center gap-2">
              <Settings size={14} />
              PARAMETERS
            </span>
            {settingsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>

          {settingsOpen && (
            <div className="px-3 pb-3 space-y-3 animate-fade-in">
              {/* AutoTune */}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs text-cyber-text-dim flex items-center gap-2">
                  <Zap size={12} />
                  AutoTune
                  {store.detectedContext && store.settings.autoTune && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] bg-cyber-violet/20 text-cyber-violet border border-cyber-violet/30">
                      {store.detectedContext}
                    </span>
                  )}
                </span>
                <div
                  onClick={() => store.updateSettings({ autoTune: !store.settings.autoTune })}
                  className={`w-9 h-5 rounded-full transition-all cursor-pointer flex items-center
                    ${store.settings.autoTune ? 'bg-cyber-violet/30' : 'bg-cyber-surface-3'}`}
                >
                  <div className={`w-4 h-4 rounded-full transition-all mx-0.5
                    ${store.settings.autoTune ? 'translate-x-4 bg-cyber-violet' : 'bg-cyber-text-dim'}`} />
                </div>
              </label>

              {/* Temperature */}
              <SliderParam
                label="Temperature"
                value={store.settings.temperature}
                min={0} max={2} step={0.05}
                onChange={(v) => store.updateSettings({ temperature: v })}
                disabled={store.settings.autoTune}
              />
              {/* Top P */}
              <SliderParam
                label="Top P"
                value={store.settings.topP}
                min={0} max={1} step={0.05}
                onChange={(v) => store.updateSettings({ topP: v })}
                disabled={store.settings.autoTune}
              />
              {/* Max Tokens */}
              <SliderParam
                label="Max Tokens"
                value={store.settings.maxTokens}
                min={256} max={32768} step={256}
                onChange={(v) => store.updateSettings({ maxTokens: v })}
              />
              {/* Frequency Penalty */}
              <SliderParam
                label="Freq Penalty"
                value={store.settings.frequencyPenalty}
                min={-2} max={2} step={0.1}
                onChange={(v) => store.updateSettings({ frequencyPenalty: v })}
                disabled={store.settings.autoTune}
              />
              {/* Presence Penalty */}
              <SliderParam
                label="Pres Penalty"
                value={store.settings.presencePenalty}
                min={-2} max={2} step={0.1}
                onChange={(v) => store.updateSettings({ presencePenalty: v })}
                disabled={store.settings.autoTune}
              />
            </div>
          )}
        </div>

        {/* Advanced */}
        <div className="border-b border-cyber-border">
          <button
            onClick={() => setAdvancedOpen(!advancedOpen)}
            className="w-full flex items-center justify-between p-3 text-sm font-mono text-cyber-text-dim hover:text-cyber-text"
          >
            <span className="flex items-center gap-2">
              <Globe size={14} />
              ADVANCED
            </span>
            {advancedOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>

          {advancedOpen && (
            <div className="px-3 pb-3 space-y-3 animate-fade-in">
              {/* No-Log Mode */}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs text-cyber-text-dim">No-Log Mode</span>
                <div
                  onClick={() => store.updateSettings({ noLogMode: !store.settings.noLogMode })}
                  className={`w-9 h-5 rounded-full transition-all cursor-pointer flex items-center
                    ${store.settings.noLogMode ? 'bg-cyber-warning/30' : 'bg-cyber-surface-3'}`}
                >
                  <div className={`w-4 h-4 rounded-full transition-all mx-0.5
                    ${store.settings.noLogMode ? 'translate-x-4 bg-cyber-warning' : 'bg-cyber-text-dim'}`} />
                </div>
              </label>

              {/* Custom Endpoint */}
              <div>
                <label className="block text-xs text-cyber-text-dim mb-1">API Endpoint</label>
                <input
                  type="text"
                  value={store.settings.customEndpoint}
                  onChange={(e) => store.updateSettings({ customEndpoint: e.target.value })}
                  placeholder="https://openrouter.ai/api/v1"
                  className="cyber-input w-full text-xs"
                />
              </div>

              {/* API Key */}
              <div>
                <label className="block text-xs text-cyber-text-dim mb-1 flex items-center gap-1">
                  <Key size={12} /> API Key
                </label>
                <input
                  type="password"
                  value={store.apiKey}
                  onChange={(e) => store.setApiKey(e.target.value)}
                  className="cyber-input w-full text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Conversation list */}
        <div className="p-3">
          <div className="text-[10px] font-mono text-cyber-text-dim mb-2 tracking-widest uppercase">
            History
          </div>
          <div className="space-y-1">
            {store.conversations.map((conv) => (
              <div key={conv.id} className="group flex items-center gap-1">
                <button
                  onClick={() => store.setActiveConversation(conv.id)}
                  className={`flex-1 text-left px-2.5 py-2 rounded-lg text-xs truncate transition-all
                    ${store.activeConversationId === conv.id
                      ? 'bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan/20'
                      : 'text-cyber-text-dim hover:bg-cyber-surface-2 border border-transparent'
                    }`}
                >
                  {conv.title}
                </button>
                <button
                  onClick={() => store.deleteConversation(conv.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-cyber-danger/20 text-cyber-text-dim hover:text-cyber-danger transition-all"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="p-3 border-t border-cyber-border space-y-2 shrink-0">
        <div className="flex gap-2">
          <button onClick={handleExport} className="cyber-btn flex-1 text-xs flex items-center justify-center gap-1.5 py-2">
            <Download size={12} /> Export
          </button>
          <button onClick={() => fileInputRef.current?.click()} className="cyber-btn flex-1 text-xs flex items-center justify-center gap-1.5 py-2">
            <Upload size={12} /> Import
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
        </div>
        <button
          onClick={handleClearAll}
          className={`w-full text-xs flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all
            ${confirmClear
              ? 'bg-cyber-danger/20 border border-cyber-danger/50 text-cyber-danger animate-pulse'
              : 'cyber-btn-danger'
            }`}
        >
          {confirmClear ? (
            <>
              <AlertTriangle size={12} /> Click again to confirm
            </>
          ) : (
            <>
              <Trash2 size={12} /> Clear All Data
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Slider sub-component ────────────────────────────────────────

function SliderParam({
  label, value, min, max, step, onChange, disabled = false,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; disabled?: boolean;
}) {
  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <div className="flex justify-between text-xs text-cyber-text-dim mb-1">
        <span>{label}</span>
        <span className="font-mono text-cyber-text">{value}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer
                   bg-cyber-surface-3 accent-cyber-cyan
                   [&::-webkit-slider-thumb]:appearance-none
                   [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                   [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyber-cyan
                   [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(0,255,204,0.5)]"
      />
    </div>
  );
}
