import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Copy, Check, Bot, User, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { Message, ScoredResponse } from '../types';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

export default function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  function handleCopy() {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isSystem) {
    return (
      <div className="flex justify-center my-2 animate-fade-in">
        <div className="text-xs text-cyber-text-dim bg-cyber-surface-2 px-3 py-1.5 rounded-full border border-cyber-border">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 mb-4 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 
        ${isUser
          ? 'bg-cyber-magenta/20 border border-cyber-magenta/30'
          : 'bg-cyber-cyan/20 border border-cyber-cyan/30'
        }`}
      >
        {isUser ? <User size={16} className="text-cyber-magenta" /> : <Bot size={16} className="text-cyber-cyan" />}
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 max-w-[85%] ${isUser ? 'flex flex-col items-end' : ''}`}>
        {/* Model name badge */}
        {!isUser && message.modelName && (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono text-cyber-text-dim px-1.5 py-0.5 rounded bg-cyber-surface-2 border border-cyber-border">
              {message.modelName}
            </span>
            {message.score !== undefined && (
              <span className="text-[10px] font-mono text-cyber-warning flex items-center gap-0.5">
                <Trophy size={10} /> {(message.score * 100).toFixed(0)}
              </span>
            )}
          </div>
        )}

        <div className={`rounded-xl px-4 py-3 relative group
          ${isUser
            ? 'bg-gradient-to-br from-cyber-magenta/15 to-cyber-violet/15 border border-cyber-magenta/20'
            : 'bg-cyber-surface-2 border border-cyber-border'
          }`}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className={`markdown-body text-sm ${isStreaming ? 'typing-cursor' : ''}`}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {message.content || ' '}
              </ReactMarkdown>
            </div>
          )}

          {/* Copy button */}
          {!isUser && message.content && !isStreaming && (
            <button
              onClick={handleCopy}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity
                         p-1.5 rounded-md bg-cyber-surface-3/80 hover:bg-cyber-surface-3 text-cyber-text-dim hover:text-cyber-cyan"
              title="Copy response"
            >
              {copied ? <Check size={12} className="text-cyber-success" /> : <Copy size={12} />}
            </button>
          )}
        </div>

        {/* Multi-model responses */}
        {message.multiResponses && message.multiResponses.length > 0 && (
          <MultiResponseDisplay responses={message.multiResponses} />
        )}
      </div>
    </div>
  );
}

function MultiResponseDisplay({ responses }: { responses: ScoredResponse[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const sorted = [...responses].sort((a, b) => b.score - a.score);

  return (
    <div className="mt-2 space-y-1">
      <div className="text-[10px] font-mono text-cyber-text-dim">
        All model responses ({sorted.length}):
      </div>
      {sorted.map((resp, idx) => (
        <div key={resp.modelId} className="border border-cyber-border rounded-lg overflow-hidden">
          <button
            onClick={() => setExpanded(expanded === resp.modelId ? null : resp.modelId)}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-xs
              ${idx === 0 ? 'bg-cyber-cyan/5' : 'bg-cyber-surface'}`}
          >
            <span className="flex items-center gap-2">
              {idx === 0 && <Trophy size={10} className="text-cyber-warning" />}
              <span className="text-cyber-text truncate">{resp.modelName}</span>
            </span>
            <span className="flex items-center gap-2 font-mono text-cyber-text-dim">
              <span>{(resp.score * 100).toFixed(0)}pts</span>
              <span>{(resp.durationMs / 1000).toFixed(1)}s</span>
            </span>
          </button>
          {expanded === resp.modelId && (
            <div className="px-3 py-2 border-t border-cyber-border bg-cyber-bg/50 markdown-body text-xs">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {resp.content || '(empty response)'}
              </ReactMarkdown>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
