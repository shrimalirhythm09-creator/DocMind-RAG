
import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markdown';
import {
  Send, Bot, User, Loader2, ChevronDown, ChevronUp, FileText,
  Zap, Sparkles, RotateCcw, Square, Copy, Check, Wifi, WifiOff,
} from 'lucide-react';
import { chatApi } from '../services/api';
import { useDocumentStore } from '../store/documentStore';
import { useConversationStore } from '../store/conversationStore';
import type { ConversationMessage, CitationDto } from '../types';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';

/* ─── Prompt templates ──────────────────────────────────────────── */
const PROMPT_TEMPLATES = [
  {
    category: 'Summarization',
    icon: '📋',
    gradient: 'from-indigo-50 to-purple-50',
    border: 'border-indigo-200',
    accent: 'text-indigo-700',
    templates: [
      { label: 'Executive Summary', prompt: 'Provide a concise executive summary of the key points in this document.' },
      { label: 'Key Findings', prompt: 'What are the key findings and conclusions from this document?' },
      { label: 'Action Items', prompt: 'List all action items, tasks, and next steps mentioned in this document.' },
    ],
  },
  {
    category: 'Legal & Compliance',
    icon: '⚖️',
    gradient: 'from-cyan-50 to-blue-50',
    border: 'border-cyan-200',
    accent: 'text-cyan-700',
    templates: [
      { label: 'Key Clauses', prompt: 'What are the most important clauses and provisions in this document?' },
      { label: 'Obligations', prompt: 'What obligations and responsibilities are defined in this document?' },
      { label: 'Risk Analysis', prompt: 'Identify potential risks, liabilities, and red flags in this document.' },
    ],
  },
  {
    category: 'Analysis',
    icon: '🔍',
    gradient: 'from-emerald-50 to-teal-50',
    border: 'border-emerald-200',
    accent: 'text-emerald-700',
    templates: [
      { label: 'Data Points', prompt: 'Extract all key data points, statistics, and metrics from this document.' },
      { label: 'Definitions', prompt: 'List and explain all key terms and definitions used in this document.' },
      { label: 'Timeline', prompt: 'Create a chronological timeline of all events and dates mentioned.' },
    ],
  },
];

/* ─── Prism token-to-React renderer ─────────────────────────────── */
function renderPrismTokens(tokens: (string | Prism.Token)[], keyPrefix = ''): React.ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (typeof token === 'string') return token;

    const className = `token ${token.type} ${Array.isArray(token.alias) ? token.alias.join(' ') : token.alias || ''}`;

    if (typeof token.content === 'string') {
      return <span key={key} className={className}>{token.content}</span>;
    }

    if (Array.isArray(token.content)) {
      return (
          <span key={key} className={className}>
          {renderPrismTokens(token.content as (string | Prism.Token)[], key)}
        </span>
      );
    }

    return <span key={key} className={className}>{String(token.content)}</span>;
  });
}

/* ─── Code block component ───────────────────────────────────────── */
const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Code copied to clipboard');
  };

  const normalizedLang = (language || 'text').toLowerCase();
  const grammar = Prism.languages[normalizedLang] || Prism.languages.text;
  const tokens = grammar ? Prism.tokenize(code, grammar) : [code];

  return (
      <div className="my-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <span className="ml-1 font-semibold uppercase tracking-wider text-indigo-700">
            {language || 'code'}
          </span>
          </div>

          <button
              onClick={handleCopy}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>

        <div className="overflow-x-auto bg-slate-50/70 p-4">
        <pre className="m-0 border-0 bg-transparent p-0 font-mono text-xs leading-relaxed text-slate-800">
          <code className={`language-${normalizedLang}`}>
            {renderPrismTokens(tokens, 'code')}
          </code>
        </pre>
        </div>
      </div>
  );
};

/* ─── ReactMarkdown renderer ─────────────────────────────────────── */
const MarkdownContent: React.FC<{ content: string; isStreaming?: boolean }> = ({ content, isStreaming }) => {
  return (
      <div className="space-y-2 overflow-hidden text-sm leading-7 text-slate-700">
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p({ children }) {
                return <p className="mb-2.5 last:mb-0 leading-7 text-slate-700">{children}</p>;
              },
              h1({ children }) {
                return <h1 className="mt-4 mb-2 border-b border-slate-200 pb-1 text-xl font-bold text-slate-900 first:mt-0">{children}</h1>;
              },
              h2({ children }) {
                return <h2 className="mt-4 mb-2 text-lg font-bold text-slate-900 first:mt-0">{children}</h2>;
              },
              h3({ children }) {
                return <h3 className="mt-3 mb-1.5 text-base font-semibold text-slate-800 first:mt-0">{children}</h3>;
              },
              h4({ children }) {
                return <h4 className="mt-3 mb-1 text-xs font-bold uppercase tracking-wider text-indigo-700 first:mt-0">{children}</h4>;
              },
              ul({ children }) {
                return <ul className="my-2 ml-5 list-disc space-y-1.5 pl-1 text-slate-700">{children}</ul>;
              },
              ol({ children }) {
                return <ol className="my-2 ml-5 list-decimal space-y-1.5 pl-1 text-slate-700">{children}</ol>;
              },
              li({ children }) {
                return <li className="pl-0.5 leading-7">{children}</li>;
              },
              blockquote({ children }) {
                return (
                    <blockquote className="my-3 rounded-r-lg border-l-4 border-indigo-400 bg-indigo-50 px-4 py-3 text-sm italic leading-relaxed text-slate-600">
                      {children}
                    </blockquote>
                );
              },
              hr() {
                return <hr className="my-4 border-slate-200" />;
              },
              a({ href, children }) {
                return (
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-indigo-700 underline underline-offset-2 transition-colors hover:text-indigo-900"
                    >
                      {children}
                    </a>
                );
              },
              strong({ children }) {
                return <strong className="font-semibold text-slate-900">{children}</strong>;
              },
              em({ children }) {
                return <em className="italic text-slate-600">{children}</em>;
              },
              del({ children }) {
                return <del className="text-slate-400 line-through">{children}</del>;
              },
              table({ children }) {
                return (
                    <div className="my-3 overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">{children}</table>
                    </div>
                );
              },
              thead({ children }) {
                return <thead className="bg-slate-50">{children}</thead>;
              },
              tbody({ children }) {
                return <tbody className="divide-y divide-slate-100 bg-white">{children}</tbody>;
              },
              th({ children }) {
                return <th className="px-4 py-3 font-semibold text-slate-900">{children}</th>;
              },
              td({ children }) {
                return <td className="px-4 py-2.5 text-slate-700">{children}</td>;
              },
              code({ className, children }) {
                const match = /language-(\w+)/.exec(className || '');
                const codeString = String(children).replace(/\n$/, '');
                const isMultiLine = codeString.includes('\n');

                if (match || isMultiLine) {
                  return <CodeBlock language={match ? match[1] : ''} code={codeString} />;
                }

                return (
                    <code className="mx-0.5 rounded-md border border-indigo-100 bg-indigo-50 px-1.5 py-0.5 font-mono text-[13px] text-indigo-800">
                      {children}
                    </code>
                );
              },
              pre({ children }) {
                return <>{children}</>;
              },
            }}
        >
          {content}
        </ReactMarkdown>
        {isStreaming && <span className="cursor-blink" />}
      </div>
  );
};

/* ─── Citation card ─────────────────────────────────────────────── */
const CitationCard: React.FC<{ citation: CitationDto; index: number }> = ({ citation, index }) => {
  const [expanded, setExpanded] = useState(false);
  const score = citation.similarityScore ?? 0;
  const pct = (score * 100).toFixed(0);
  const barColor = score >= 0.8 ? 'bg-emerald-500' : score >= 0.6 ? 'bg-amber-500' : 'bg-red-500';
  const textColor = score >= 0.8 ? 'text-emerald-700' : score >= 0.6 ? 'text-amber-700' : 'text-red-700';

  const ext = citation.fileName?.split('.').pop()?.toLowerCase();
  const extColors: Record<string, string> = {
    pdf: 'text-red-600',
    docx: 'text-blue-600',
    csv: 'text-emerald-600',
    md: 'text-purple-600',
  };

  return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-indigo-200 hover:shadow-sm">
        <button
            onClick={() => setExpanded(!expanded)}
            className="flex w-full cursor-pointer items-center gap-3 p-3 text-left"
        >
        <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-xs font-bold text-indigo-700">
          {index + 1}
        </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <FileText className={clsx('h-3.5 w-3.5 flex-shrink-0', extColors[ext ?? ''] ?? 'text-slate-500')} />
              <p className="truncate text-xs font-medium text-slate-800">{citation.fileName}</p>
              {citation.pageNumber && (
                  <span className="flex-shrink-0 text-[11px] text-slate-400">p.{citation.pageNumber}</span>
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className={clsx('h-1.5 rounded-full transition-all', barColor)} style={{ width: `${pct}%` }} />
              </div>
              <span className={clsx('flex-shrink-0 text-[10px] font-semibold', textColor)}>{pct}%</span>
            </div>
          </div>

          {expanded
              ? <ChevronUp className="h-4 w-4 flex-shrink-0 text-slate-400" />
              : <ChevronDown className="h-4 w-4 flex-shrink-0 text-slate-400" />}
        </button>

        {expanded && (
            <div className="animate-fade-in border-t border-slate-100 bg-slate-50/70 px-4 py-3">
              <p className="text-xs leading-relaxed text-slate-600">{citation.snippet}</p>
            </div>
        )}
      </div>
  );
};

/* ─── Message bubble ────────────────────────────────────────────── */
const MessageBubble: React.FC<{ message: ConversationMessage }> = ({ message }) => {
  const isUser = message.messageType === 'USER';
  const [showCitations, setShowCitations] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTime, setShowTime] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Copied to clipboard');
  };

  const timeStr = message.createdAt
      ? new Date(message.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '';

  return (
      <div
          className={clsx('group flex gap-3 sm:gap-3.5', isUser ? 'flex-row-reverse' : 'flex-row')}
          onMouseEnter={() => setShowTime(true)}
          onMouseLeave={() => setShowTime(false)}
      >
        {/* Avatar */}
        <div
            className={clsx(
                'mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full shadow-sm ring-4 ring-white',
                isUser
                    ? 'bg-indigo-600 shadow-indigo-500/20'
                    : 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-indigo-500/20'
            )}
        >
          {isUser
              ? <User className="h-4 w-4 text-white" />
              : <Bot className="h-4 w-4 text-white" />}
        </div>

        {/* Message content */}
        <div className={clsx('flex min-w-0 max-w-[82%] flex-col sm:max-w-[78%]', isUser ? 'items-end' : 'items-start')}>
          <div
              className={clsx(
                  'rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5',
                  isUser
                      ? 'rounded-tr-md bg-indigo-600 text-white shadow-sm shadow-indigo-500/15'
                      : 'rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.05)]'
              )}
          >
            {isUser ? (
                <p className="whitespace-pre-wrap text-sm leading-7 text-white">{message.content}</p>
            ) : (
                <MarkdownContent content={message.content} isStreaming={message.isStreaming} />
            )}
          </div>

          {/* Footer: timestamp and actions */}
          <div className={clsx('mt-1.5 flex min-h-5 items-center gap-2 px-1', isUser ? 'justify-end' : 'justify-start')}>
            {timeStr && (
                <span className={clsx('text-[11px] text-slate-400 transition-opacity', showTime ? 'opacity-100' : 'opacity-0')}>
              {timeStr}
            </span>
            )}

            {!isUser && message.responseTimeMs !== undefined && message.responseTimeMs > 0 && (
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <Zap className="h-3 w-3" />
                  {message.responseTimeMs}ms
            </span>
            )}

            {!isUser && !message.isStreaming && message.content && (
                <button
                    onClick={handleCopy}
                    className="flex cursor-pointer items-center gap-1 rounded-md p-1 text-slate-400 opacity-0 transition-all hover:bg-slate-100 hover:text-indigo-700 group-hover:opacity-100"
                    title="Copy message"
                >
                  {copied
                      ? <Check className="h-3.5 w-3.5 text-emerald-600" />
                      : <Copy className="h-3.5 w-3.5" />}
                </button>
            )}
          </div>

          {/* Citations */}
          {!isUser && (message.citations?.length ?? 0) > 0 && !message.isStreaming && (
              <div className="mt-1.5 w-full">
                <button
                    onClick={() => setShowCitations(!showCitations)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-50 hover:text-indigo-900"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {message.citations!.length} source{message.citations!.length > 1 ? 's' : ''}
                  {showCitations
                      ? <ChevronUp className="h-3.5 w-3.5" />
                      : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {showCitations && (
                    <div className="mt-2 space-y-2 animate-fade-in">
                      {message.citations!.map((c, i) => (
                          <CitationCard key={i} citation={c} index={i} />
                      ))}
                    </div>
                )}
              </div>
          )}
        </div>
      </div>
  );
};

/* ─── Typing indicator ───────────────────────────────────────────── */
const TypingIndicator = () => (
    <div className="flex animate-fade-in gap-3 sm:gap-3.5">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 shadow-sm ring-4 ring-white">
        <Bot className="h-4 w-4 text-white" />
      </div>
      <div className="rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
        <div className="flex h-4 items-center gap-1">
          <div className="typing-dot" />
          <div className="typing-dot" />
          <div className="typing-dot" />
        </div>
      </div>
    </div>
);

/* ─── Main ChatView ──────────────────────────────────────────────── */
const ChatView: React.FC = () => {
  const { selectedDocumentId, documents } = useDocumentStore();
  const {
    activeConversationId,
    messages: allMessages,
    streamingMode,
    setStreamingMode,
    appendMessage,
    updateLastMessageContent,
    updateMessageMetadata,
    newChat,
  } = useConversationStore();

  const messages = allMessages[activeConversationId] || [];

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTemplates, setShowTemplates] = useState(true);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const selectedDoc = documents.find((d) => d.id === selectedDocumentId);

  const handleScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceToBottom < 120;
  }, []);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isLoading, isStreaming]);

  /* ── Stream handler ── */
  const sendStreaming = useCallback(async (question: string, convId: string) => {
    const assistantMsgId = crypto.randomUUID();
    const startTime = Date.now();

    await appendMessage(convId, {
      id: assistantMsgId,
      messageType: 'ASSISTANT',
      content: '',
      createdAt: new Date().toISOString(),
      isStreaming: true,
    });

    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const citationPromise = chatApi.searchSimilarity({
      query: question,
      documentId: selectedDocumentId ?? undefined,
      topK: 5,
    }).catch(() => null);

    try {
      const response = await chatApi.stream(
          {
            question,
            documentId: selectedDocumentId ?? undefined,
            topK: 5,
            conversationId: convId,
          },
          controller.signal
      );

      if (!response.ok) {
        let errorDetail = `HTTP ${response.status}`;
        try {
          const errData = await response.json();
          if (errData?.message) errorDetail = errData.message;
        } catch {
          // Ignore JSON parsing errors
        }
        throw new Error(errorDetail);
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let streamEnded = false;
      let lastRenderTime = 0;
      const THROTTLE_MS = 35;

      const flushUpdate = (streaming: boolean) => {
        updateLastMessageContent(convId, assistantMsgId, accumulated, streaming);
        if (shouldAutoScrollRef.current) {
          bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      };

      const contentType = response.headers.get('content-type') || '';
      const isEventStream = contentType.includes('text/event-stream');

      while (!streamEnded) {
        const { done, value } = await reader.read();
        if (done) break;

        const textChunk = decoder.decode(value, { stream: true });

        if (isEventStream) {
          buffer += textChunk;
          const eventBlocks = buffer.split(/\r?\n\r?\n/);
          buffer = eventBlocks.pop() || '';

          for (const block of eventBlocks) {
            if (!block) continue;

            const lines = block.split(/\r?\n/);
            const dataLines: string[] = [];

            for (const line of lines) {
              if (line.startsWith('data:')) {
                dataLines.push(line.slice(5));
              }
            }

            if (dataLines.length > 0) {
              const eventData = dataLines.join('\n');
              if (eventData.trim() === '[DONE]') {
                streamEnded = true;
                break;
              }
              accumulated += eventData;
            }
          }
        } else {
          if (textChunk.includes('[DONE]')) {
            accumulated += textChunk.replace('[DONE]', '');
            streamEnded = true;
          } else {
            accumulated += textChunk;
          }
        }

        const now = Date.now();
        if (now - lastRenderTime >= THROTTLE_MS || streamEnded) {
          lastRenderTime = now;
          flushUpdate(true);
        }
      }

      if (!streamEnded && isEventStream && buffer.trim()) {
        const lines = buffer.split(/\r?\n/);
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('data:')) {
            dataLines.push(line.slice(5));
          }
        }

        if (dataLines.length > 0) {
          const eventData = dataLines.join('\n');
          if (eventData.trim() !== '[DONE]') {
            accumulated += eventData;
          }
        }
      }

      try {
        await reader.cancel();
      } catch {
        // Ignore reader cancellation error
      }

      const responseTimeMs = Date.now() - startTime;

      setIsStreaming(false);
      abortRef.current = null;
      updateLastMessageContent(convId, assistantMsgId, accumulated, false);

      if (shouldAutoScrollRef.current) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }

      const simRes = await citationPromise;
      if (simRes?.data?.matches?.length) {
        await updateMessageMetadata(convId, assistantMsgId, {
          citations: simRes.data.matches,
          responseTimeMs,
          isStreaming: false,
        });
      } else {
        await updateMessageMetadata(convId, assistantMsgId, {
          responseTimeMs,
          isStreaming: false,
        });
      }
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') {
        updateLastMessageContent(convId, assistantMsgId, 'Response generation stopped.', false);
      } else {
        const msg = err instanceof Error ? err.message : 'Stream failed';
        toast.error(msg);
        updateLastMessageContent(convId, assistantMsgId, `❌ ${msg}`, false);
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [selectedDocumentId, appendMessage, updateLastMessageContent, updateMessageMetadata]);

  /* ── Normal query handler ── */
  const sendNormal = useCallback(async (question: string, convId: string) => {
    setIsLoading(true);
    try {
      const res = await chatApi.query({
        question,
        documentId: selectedDocumentId ?? undefined,
        topK: 5,
        conversationId: convId,
      });

      await appendMessage(convId, {
        id: crypto.randomUUID(),
        messageType: 'ASSISTANT',
        content: res.data.answer,
        citations: res.data.citations,
        responseTimeMs: res.data.responseTimeMs,
        createdAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(msg);
      await appendMessage(convId, {
        id: crypto.randomUUID(),
        messageType: 'ASSISTANT',
        content: `❌ ${msg}`,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedDocumentId, appendMessage]);

  /* ── Send dispatcher ── */
  const sendMessage = useCallback(async (question: string) => {
    if (!question.trim() || isLoading || isStreaming) return;
    setShowTemplates(false);

    const convId = activeConversationId || crypto.randomUUID();
    const userMsg: ConversationMessage = {
      id: crypto.randomUUID(),
      messageType: 'USER',
      content: question.trim(),
      createdAt: new Date().toISOString(),
    };

    setInput('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    await appendMessage(convId, userMsg);

    if (streamingMode) {
      await sendStreaming(question.trim(), convId);
    } else {
      await sendNormal(question.trim(), convId);
    }

    inputRef.current?.focus();
  }, [isLoading, isStreaming, activeConversationId, streamingMode, appendMessage, sendStreaming, sendNormal]);

  const stopStream = () => {
    abortRef.current?.abort();
  };

  const handleNewChat = () => {
    newChat();
    setShowTemplates(true);
    abortRef.current?.abort();
  };

  const isBusy = isLoading || isStreaming;
  const charCount = input.length;

  return (
      <div className="flex h-full flex-col bg-[#f8f9fc]">
        {/* ── Chat header ── */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 shadow-sm shadow-indigo-500/20">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>

            <span className="truncate text-sm font-semibold text-slate-900">
            {selectedDoc ? selectedDoc.filename : 'All Documents'}
          </span>

            {selectedDoc && (
                <span className="flex-shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
              Focused
            </span>
            )}
          </div>

          <div className="ml-3 flex flex-shrink-0 items-center gap-2 sm:gap-3">
            <button
                onClick={() => setStreamingMode(!streamingMode)}
                className={clsx(
                    'flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    streamingMode
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
                title={streamingMode ? 'Streaming ON — click to disable' : 'Streaming OFF — click to enable'}
            >
              {streamingMode
                  ? <><Wifi className="h-3.5 w-3.5" /> Streaming</>
                  : <><WifiOff className="h-3.5 w-3.5" /> Normal</>}
            </button>

            {messages.length > 0 && (
                <button
                    onClick={handleNewChat}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New chat</span>
                </button>
            )}
          </div>
        </div>

        {/* ── Messages area ── */}
        <div
            ref={chatContainerRef}
            onScroll={handleScroll}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:space-y-5 sm:px-6 sm:py-6"
        >
          {/* Welcome screen */}
          {messages.length === 0 && showTemplates && (
              <div className="mx-auto max-w-2xl animate-fade-in">
                <div className="mb-7 text-center sm:mb-8">
                  <div className="relative mb-4 inline-block">
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 opacity-20 blur-xl" />
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20">
                      <Bot className="h-8 w-8 text-white" />
                    </div>
                  </div>

                  <h2 className="mb-2 text-2xl font-bold tracking-tight text-slate-900">DocMind AI</h2>

                  <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-500">
                    {selectedDoc
                        ? `Chatting with "${selectedDoc.filename}". Ask anything or pick a template below.`
                        : 'Ask questions across all your indexed documents, or select one from the sidebar.'}
                  </p>

                  {streamingMode && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                        <Wifi className="h-3.5 w-3.5" />
                        Real-time streaming enabled
                      </div>
                  )}
                </div>

                {/* Template grid */}
                <div className="space-y-3">
                  {PROMPT_TEMPLATES.map((cat) => (
                      <div
                          key={cat.category}
                          className={clsx('rounded-2xl border bg-gradient-to-br p-4 sm:p-5', cat.gradient, cat.border)}
                      >
                        <div className="mb-3 flex items-center gap-2">
                          <span className="text-base">{cat.icon}</span>
                          <h3 className={clsx('text-xs font-bold uppercase tracking-wider', cat.accent)}>
                            {cat.category}
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {cat.templates.map((t) => (
                              <button
                                  key={t.label}
                                  onClick={() => sendMessage(t.prompt)}
                                  className="group cursor-pointer rounded-xl border border-slate-200 bg-white/90 p-3 text-left text-xs text-slate-700 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-sm"
                              >
                        <span className="mb-1 block font-semibold text-slate-800 group-hover:text-indigo-700">
                          {t.label}
                        </span>
                                <span className="line-clamp-2 text-[10px] leading-relaxed text-slate-500 transition-colors group-hover:text-slate-600">
                          {t.prompt.slice(0, 55)}…
                        </span>
                              </button>
                          ))}
                        </div>
                      </div>
                  ))}
                </div>
              </div>
          )}

          {/* Message list */}
          {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
          ))}

          {/* Typing indicator */}
          {isLoading && !isStreaming && <TypingIndicator />}

          <div ref={bottomRef} />
        </div>

        {/* ── Input area ── */}
        <div className="flex-shrink-0 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          {isStreaming && (
              <div className="mb-2 flex items-center gap-2">
                <div className="flex gap-0.5">
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: '0ms' }} />
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: '100ms' }} />
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: '200ms' }} />
                </div>
                <span className="text-xs font-medium text-emerald-700">AI is responding…</span>
              </div>
          )}

          <div
              className={clsx(
                  'flex items-end gap-3 rounded-2xl border bg-white px-4 py-3 transition-all duration-200',
                  'shadow-[0_2px_8px_rgba(15,23,42,0.04)]',
                  isBusy
                      ? 'border-slate-200'
                      : 'border-slate-200 hover:border-slate-300 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/10'
              )}
          >
          <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={
                isBusy
                    ? 'Waiting for response…'
                    : selectedDoc
                        ? `Ask about "${selectedDoc.filename}"…`
                        : 'Ask a question about your documents…'
              }
              rows={1}
              disabled={isBusy}
              className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              style={{ minHeight: '24px', maxHeight: '144px' }}
              onInput={(e) => {
                const t = e.currentTarget;
                t.style.height = 'auto';
                t.style.height = `${Math.min(t.scrollHeight, 144)}px`;
              }}
          />

            {isStreaming ? (
                <button
                    onClick={stopStream}
                    className="flex-shrink-0 cursor-pointer rounded-xl border border-red-200 bg-red-50 p-2.5 text-red-600 transition-colors hover:bg-red-100"
                    title="Stop generation"
                >
                  <Square className="h-4 w-4" />
                </button>
            ) : (
                <button
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isBusy}
                    className="flex-shrink-0 cursor-pointer rounded-xl bg-indigo-600 p-2.5 text-white shadow-sm shadow-indigo-500/20 transition-all hover:bg-indigo-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  {isLoading
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Send className="h-4 w-4" />}
                </button>
            )}
          </div>

          {/* Footer hint */}
          <div className="mt-2 flex items-center justify-between px-1">
            <p className="text-[11px] text-slate-400">
              Enter to send · Shift+Enter for new line
            </p>

            <div className="flex items-center gap-2">
              {charCount > 0 && (
                  <span className={clsx('text-[11px]', charCount > 1000 ? 'text-amber-600' : 'text-slate-400')}>
                {charCount}
              </span>
              )}

              {messages.length > 0 && (
                  <span className="text-[11px] text-slate-400">{messages.length} msgs</span>
              )}
            </div>
          </div>
        </div>
      </div>
  );
};

export default ChatView;
