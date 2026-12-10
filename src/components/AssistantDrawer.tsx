import { MessageSquare, Send, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ChatMessage } from '../../shared/types/findora';
import { useFindora } from '../context/FindoraContext';
import { apiClient } from '../services/apiClient';

export function AssistantDrawer() {
  const { mode, reports, matches } = useFindora();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello — I am FINDORA AI. Ask me to search active lost or found reports, explain match confidence, or guide you through private ownership verification.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const response = await apiClient.assistantChat({
        message: trimmed,
        history: nextHistory
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        mode,
        liveReportsContext: mode === 'live' ? reports : undefined,
        liveMatchesContext: mode === 'live' ? matches : undefined,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
        referencedReportIds: response.referencedReportIds,
        referencedMatchIds: response.referencedMatchIds,
        mode,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach FINDORA AI assistant right now.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open FINDORA AI Assistant"
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2.5 px-5 py-3 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm shadow-sm hover:bg-[#92400E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <MessageSquare className="w-4 h-4" />
        <span>FINDORA AI</span>
      </button>

      {open && (
        <aside
          aria-label="FINDORA AI Assistant Panel"
          className="fixed bottom-6 right-6 z-50 w-[calc(100vw-2rem)] sm:w-[430px] max-h-[80vh] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm shadow-sm flex flex-col overflow-hidden"
        >
          <div className="px-5 py-4 bg-[#B45309] text-[#FFFFFF] flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold leading-tight text-[#FFFFFF]">
                FINDORA AI Detective
              </h2>
              <p className="text-xs text-[#F5F0E8] mt-0.5">
                {mode === 'demo' ? 'Demo database grounded' : 'Live Firestore grounded'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close FINDORA AI Assistant"
              className="p-2 text-[#F5F0E8] hover:text-[#FFFFFF] rounded-sm cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F0E8]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-sm px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#B45309] text-[#FFFFFF] font-medium'
                      : 'bg-[#FFFFFF] border border-[#D6C7B5] text-[#3D3028]'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.referencedReportIds && msg.referencedReportIds.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {msg.referencedReportIds.slice(0, 3).map((rid) => (
                      <Link
                        key={rid}
                        to={`/items/${rid}`}
                        onClick={() => setOpen(false)}
                        className="text-xs text-[#B45309] font-medium underline hover:text-[#92400E]"
                      >
                        View report {rid}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="text-xs text-[#6B584B] px-2">
                Searching database records and drafting response...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 text-xs text-[#9F2D20] bg-[#FDF2F2] border border-[#9F2D20]/25 rounded-sm"
              >
                {error}
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 bg-[#EDE5D8] border-t border-[#D6C7B5] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void sendMessage('What cameras or backpacks are reported right now?')}
              className="text-xs font-medium text-[#B45309] hover:text-[#92400E] hover:underline cursor-pointer"
            >
              Search cameras &amp; bags
            </button>
            <span className="text-[#D6C7B5]">·</span>
            <button
              type="button"
              onClick={() => void sendMessage('How does private verification protect my item?')}
              className="text-xs font-medium text-[#B45309] hover:text-[#92400E] hover:underline cursor-pointer"
            >
              How verification works
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 bg-[#FFFFFF] border-t border-[#D6C7B5] flex items-center gap-2"
          >
            <label htmlFor="findora-ai-input" className="sr-only">
              Ask FINDORA AI
            </label>
            <input
              id="findora-ai-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about lost items, matches, or verification..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/75 focus:outline-none focus:border-[#B45309]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message to FINDORA AI"
              className="p-2.5 bg-[#B45309] text-[#FFFFFF] rounded-sm hover:bg-[#92400E] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
