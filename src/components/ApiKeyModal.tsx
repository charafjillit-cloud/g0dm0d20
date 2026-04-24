import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { fetchModels } from '../services/openrouter';
import { KeyRound, Loader2, AlertTriangle, Shield } from 'lucide-react';

interface ApiKeyModalProps {
  onClose: () => void;
}

export default function ApiKeyModal({ onClose }: ApiKeyModalProps) {
  const { setApiKey, setModels, setModelsLoading, endpoint } = useAppStore();
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!key.trim()) {
      setError('Please enter an API key');
      return;
    }

    setLoading(true);
    setError('');

    try {
      setModelsLoading(true);
      const models = await fetchModels(key.trim(), endpoint);
      setModels(models);
      setApiKey(key.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid API key');
    } finally {
      setLoading(false);
      setModelsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="cyber-card w-full max-w-md mx-4 cyber-glow-strong">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-bold text-cyber-cyan animate-glitch mb-1">
            G0DM0D20
          </h1>
          <p className="text-cyber-text-dim text-sm font-mono">
            AI CHAT INTERFACE v1.0
          </p>
        </div>

        {/* Privacy notice */}
        <div className="flex items-start gap-3 bg-cyber-bg/50 rounded-lg p-3 mb-5 border border-cyber-cyan/10">
          <Shield size={18} className="text-cyber-cyan mt-0.5 shrink-0" />
          <p className="text-xs text-cyber-text-dim leading-relaxed">
            <span className="text-cyber-cyan font-medium">100% Local.</span>{' '}
            Your API key and all conversations are stored only in your browser's localStorage. 
            Nothing is sent to any server except the OpenRouter API.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-cyber-text-dim mb-1.5 font-mono">
              OpenRouter API Key
            </label>
            <div className="relative">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyber-text-dim" />
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="sk-or-v1-..."
                className="cyber-input w-full pl-10"
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-cyber-danger text-sm">
              <AlertTriangle size={14} />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="cyber-btn-primary w-full flex items-center justify-center gap-2 py-3"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Validating...
              </>
            ) : (
              <>
                <KeyRound size={16} />
                Connect to OpenRouter
              </>
            )}
          </button>

          <p className="text-center text-xs text-cyber-text-dim">
            Get your key at{' '}
            <a
              href="https://openrouter.ai/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyber-cyan hover:underline"
            >
              openrouter.ai/keys
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
