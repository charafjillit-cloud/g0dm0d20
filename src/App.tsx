import { useEffect, useState } from 'react';
import { useAppStore } from './store/useAppStore';
import { fetchModels } from './services/openrouter';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import ApiKeyModal from './components/ApiKeyModal';
import { Menu, X } from 'lucide-react';

export default function App() {
  const {
    apiKey, sidebarOpen, setSidebarOpen, setModels, setModelsLoading,
    endpoint,
  } = useAppStore();
  const [showKeyModal, setShowKeyModal] = useState(false);

  useEffect(() => {
    if (!apiKey) {
      setShowKeyModal(true);
    }
  }, [apiKey]);

  useEffect(() => {
    if (apiKey) {
      loadModels();
    }
  }, [apiKey, endpoint]);

  async function loadModels() {
    setModelsLoading(true);
    try {
      const models = await fetchModels(apiKey, endpoint);
      setModels(models);
    } catch (err) {
      console.error('Failed to load models:', err);
    } finally {
      setModelsLoading(false);
    }
  }

  return (
    <div className="h-screen flex overflow-hidden bg-cyber-bg relative">
      {/* Scanline overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.03]"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,204,0.1) 2px, rgba(0,255,204,0.1) 4px)',
        }}
      />

      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-3 left-3 z-40 cyber-btn p-2"
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <div className={`
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 transition-transform duration-300 ease-in-out
        fixed lg:relative z-30 h-full
      `}>
        <Sidebar onRefreshModels={loadModels} />
      </div>

      {/* Backdrop for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChatWindow />
      </div>

      {/* API Key Modal */}
      {showKeyModal && (
        <ApiKeyModal onClose={() => setShowKeyModal(false)} />
      )}
    </div>
  );
}
