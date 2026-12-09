import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  askEnmaAssistant,
  formatAiRecoveryMessage,
  type EnmaAssistantRole,
} from '../../services/aiService.ts';
import { buildEnmaAdaptedContext } from '../../services/enma/enmaContextAdapter.ts';
import type {
  AppRoute,
  ProjectRecommendation,
  StudentProfile,
} from '../../types/index.ts';
import { APPLE_SPRING, SAAS_EASE } from '../../utils/motionTokens.ts';
import { SegmentedTabs } from '../SelectionControls.tsx';
import { EnmaOrb, type EnmaOrbState } from './EnmaOrb.tsx';

interface EnmaMessage {
  id: string;
  sender: 'user' | 'enma';
  text: string;
  timestamp: string;
  role?: EnmaAssistantRole;
  isError?: boolean;
  retryPrompt?: string;
}

interface EnmaWidgetPrefs {
  mode: 'chat' | 'voice';
  autoSpeak: boolean;
  expanded: boolean;
  minimized: boolean;
  includeContext: boolean;
}

interface EnmaSession {
  id: string;
  title: string;
  messages: EnmaMessage[];
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const PREFS_STORAGE_KEY = 'enma_widget_prefs_v1';
const MAX_PROMPT_LENGTH = 2000;

function loadWidgetPrefs(): EnmaWidgetPrefs {
  if (typeof window === 'undefined') {
    return {
      mode: 'chat',
      autoSpeak: true,
      expanded: false,
      minimized: false,
      includeContext: true,
    };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return {
        mode: 'chat',
        autoSpeak: true,
        expanded: false,
        minimized: false,
        includeContext: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<EnmaWidgetPrefs>;
    return {
      mode: parsed.mode === 'voice' ? 'voice' : 'chat',
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      expanded: Boolean(parsed.expanded),
      minimized: Boolean(parsed.minimized),
      includeContext:
        typeof parsed.includeContext === 'boolean' ? parsed.includeContext : true,
    };
  } catch {
    return {
      mode: 'chat',
      autoSpeak: true,
      expanded: false,
      minimized: false,
      includeContext: true,
    };
  }
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderFormattedText(text: string) {
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, idx) => {
    if (block.startsWith('```') && block.endsWith('```')) {
      const code = block.slice(3, -3).replace(/^[a-zA-Z]+\n/, '');
      return (
        <pre
          key={`code-${idx}`}
          className="my-2 overflow-x-auto rounded-lg border border-white/10 bg-[#07070B] p-2.5 font-mono text-[11px] leading-relaxed text-violet-200"
        >
          <code>{code}</code>
        </pre>
      );
    }
    const parts = block.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return (
      <span key={`txt-${idx}`} className="whitespace-pre-wrap">
        {parts.map((part, pIdx) => {
          if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
            return (
              <code
                key={`inline-${pIdx}`}
                className="rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[11px] text-violet-200"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={`bold-${pIdx}`} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        })}
      </span>
    );
  });
}

export interface EnmaFloatingWidgetProps {
  route: AppRoute;
  student: StudentProfile;
  selectedProject: ProjectRecommendation | null;
  topRecommendation: ProjectRecommendation | null;
  externalOpenSignal?: number;
  externalInitialPrompt?: string | null;
}

export function EnmaFloatingWidget({
  route,
  student,
  selectedProject,
  topRecommendation,
  externalOpenSignal = 0,
  externalInitialPrompt = null,
}: EnmaFloatingWidgetProps) {
  const [prefs, setPrefs] = useState<EnmaWidgetPrefs>(() => loadWidgetPrefs());
  const [isOpen, setIsOpen] = useState(false);
  const [sessions, setSessions] = useState<EnmaSession[]>([
    { id: 'session-1', title: 'Session 1', messages: [] },
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string>('session-1');
  const [inputValue, setInputValue] = useState('');
  const [selectedRole, setSelectedRole] = useState<EnmaAssistantRole>('advisor');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const messages = useMemo(
    () => activeSession?.messages ?? [],
    [activeSession],
  );

  const appendMessageToActiveSession = useCallback(
    (msg: EnmaMessage, titleHint?: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSessionId) return s;
          const nextTitle =
            s.messages.length === 0 && titleHint
              ? titleHint.slice(0, 28) + (titleHint.length > 28 ? '…' : '')
              : s.title;
          return { ...s, title: nextTitle, messages: [...s.messages, msg] };
        }),
      );
    },
    [activeSessionId],
  );

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceStatusError, setVoiceStatusError] = useState<string | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const activeRequestIdRef = useRef<number>(0);
  const lastOpenSignalRef = useRef<number>(externalOpenSignal);

  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const adaptedContext = useMemo(
    () =>
      buildEnmaAdaptedContext({
        route,
        student,
        selectedProject,
        topRecommendation,
      }),
    [route, student, selectedProject, topRecommendation],
  );

  // Persist non-sensitive widget preferences
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (!ttsSupported || !prefs.autoSpeak) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, prefs.autoSpeak],
  );

  const sendPrompt = useCallback(
    async (
      rawPrompt: string,
      roleOverride?: EnmaAssistantRole,
      fromVoice = false,
    ) => {
      const cleaned = rawPrompt.trim();
      if (cleaned.length < 2 || cleaned.length > MAX_PROMPT_LENGTH || isSending) {
        return;
      }

      const activeRole = roleOverride ?? selectedRole;
      const userMsg: EnmaMessage = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        text: cleaned,
        timestamp: new Date().toISOString(),
        role: activeRole,
      };
      appendMessageToActiveSession(userMsg, cleaned);
      if (!fromVoice) {
        setInputValue('');
      }
      setIsSending(true);
      setVoiceStatusError(null);

      const reqId = activeRequestIdRef.current + 1;
      activeRequestIdRef.current = reqId;

      try {
        const res = await askEnmaAssistant({
          message: cleaned,
          role: activeRole,
          student: prefs.includeContext
            ? student
            : { ...student, skills: [], interests: [], preferredDomain: '' },
          project: prefs.includeContext ? adaptedContext.activeProject : null,
        });
        if (activeRequestIdRef.current !== reqId) return;

        const botMsg: EnmaMessage = {
          id: `enma-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'enma',
          text: res.reply,
          timestamp: res.generatedAt || new Date().toISOString(),
          role: res.role,
        };
        appendMessageToActiveSession(botMsg);
        if (fromVoice && prefs.autoSpeak) {
          speakText(res.reply);
        }
      } catch (err) {
        if (activeRequestIdRef.current !== reqId) return;
        const msg = formatAiRecoveryMessage(err);
        const errMsg: EnmaMessage = {
          id: `err-${Date.now()}`,
          sender: 'enma',
          text: msg,
          timestamp: new Date().toISOString(),
          isError: true,
          retryPrompt: cleaned,
          role: activeRole,
        };
        appendMessageToActiveSession(errMsg);
        if (fromVoice) {
          setVoiceStatusError(msg);
        }
      } finally {
        if (activeRequestIdRef.current === reqId) {
          setIsSending(false);
        }
      }
    },
    [
      isSending,
      selectedRole,
      student,
      adaptedContext.activeProject,
      prefs.autoSpeak,
      prefs.includeContext,
      speakText,
      appendMessageToActiveSession,
    ],
  );

  // External open trigger (e.g. "Ask ENMA" button on Project Details)
  useEffect(() => {
    if (externalOpenSignal !== lastOpenSignalRef.current) {
      lastOpenSignalRef.current = externalOpenSignal;
      Promise.resolve().then(() => {
        setIsOpen(true);
        setPrefs((p) => ({ ...p, minimized: false, mode: 'chat' }));
        if (externalInitialPrompt) {
          setInputValue(externalInitialPrompt);
        }
      });
    }
  }, [externalOpenSignal, externalInitialPrompt]);

  // Auto-scroll chat to latest message
  useEffect(() => {
    if (!isOpen || prefs.mode !== 'chat') return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isOpen, prefs.mode]);

  // Escape key closes panel and restores focus to launcher
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        recognitionRef.current?.stop();
        setIsListening(false);
        stopSpeaking();
        window.setTimeout(() => launcherRef.current?.focus(), 20);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stopSpeaking]);

  // Cleanup speech/audio on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    recognitionRef.current?.stop();
    setIsListening(false);
    stopSpeaking();
    window.setTimeout(() => launcherRef.current?.focus(), 20);
  };

  const handleMinimize = () => {
    setIsOpen(false);
    setPrefs((p) => ({ ...p, minimized: true }));
    recognitionRef.current?.stop();
    setIsListening(false);
    stopSpeaking();
  };

  const handleToggleVoiceMic = () => {
    setVoiceStatusError(null);
    if (isSpeaking) {
      stopSpeaking();
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceStatusError(
        'Browser speech recognition is unavailable here. Switch to Chat mode to type your question.',
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setVoiceTranscript(transcript);
          void sendPrompt(transcript, selectedRole, true);
        }
      };
      recognition.onerror = (event) => {
        setVoiceStatusError(
          event.error === 'not-allowed'
            ? 'Microphone access was denied. Enable mic permission or use text chat.'
            : `Voice input ended (${event.error ?? 'error'}).`,
        );
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceStatusError('Unable to start microphone recognition.');
      setIsListening(false);
    }
  };

  const handleCopyMessage = async (msg: EnmaMessage) => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard write may be restricted
    }
  };

  const hasError =
    Boolean(voiceStatusError) ||
    (messages.length > 0 && Boolean(messages[messages.length - 1]?.isError));

  const orbState: EnmaOrbState = isSpeaking
    ? 'voice_speaking'
    : isListening
      ? 'voice_listening'
      : isSending
        ? 'thinking'
        : hasError
          ? 'error'
          : isOpen
            ? 'open'
            : prefs.minimized
              ? 'minimized'
              : 'idle';

  const lastEnmaMessage = [...messages]
    .reverse()
    .find((m) => m.sender === 'enma' && !m.isError);

  return (
    <>
      {/* Floating ENMA Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="ENMA AI Assistant"
            aria-modal="false"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={APPLE_SPRING}
            className={`fixed bottom-22 right-4 sm:right-5 z-40 flex flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0D0D14]/95 backdrop-blur-2xl shadow-[0_28px_85px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] ${
              prefs.expanded
                ? 'h-[min(82vh,680px)] w-[calc(100vw-2rem)] sm:w-[540px]'
                : 'h-[min(76vh,590px)] w-[calc(100vw-2rem)] sm:w-[410px]'
            }`}
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111119]/90 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <EnmaOrb state={orbState} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      ENMA AI
                    </span>
                    <span className="rounded-full border border-violet-500/30 bg-violet-500/12 px-2 py-0.5 text-[10px] font-medium text-violet-200">
                      {isSending
                        ? 'Thinking'
                        : isListening
                          ? 'Listening'
                          : isSpeaking
                            ? 'Speaking'
                            : adaptedContext.routeLabel}
                    </span>
                  </div>
                  {adaptedContext.activeProject && (
                    <p className="truncate text-[11px] text-zinc-400">
                      Context: {adaptedContext.activeProject.title}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const md = [
                        `# ENMA Conversation — ${activeSession?.title ?? 'Session'}`,
                        ...messages.map(
                          (m) =>
                            `### ${m.sender === 'user' ? 'Student' : 'ENMA'} (${formatMessageTime(m.timestamp)})\n${m.text}`,
                        ),
                      ].join('\n\n');
                      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `enma-${activeSessionId}.md`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    aria-label="Export conversation"
                    title="Export conversation (.md)"
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    activeRequestIdRef.current += 1;
                    setIsSending(false);
                    const nextId = `session-${Date.now()}`;
                    setSessions((prev) => [
                      ...prev.slice(-4),
                      { id: nextId, title: `Session ${prev.length + 1}`, messages: [] },
                    ]);
                    setActiveSessionId(nextId);
                    setVoiceTranscript('');
                    setVoiceStatusError(null);
                  }}
                  aria-label="New conversation"
                  title="New conversation"
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, expanded: !p.expanded }))}
                  aria-label={prefs.expanded ? 'Compact panel' : 'Expand panel'}
                  title={prefs.expanded ? 'Compact panel' : 'Expand panel'}
                  className="hidden sm:inline-flex rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  {prefs.expanded ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleMinimize}
                  aria-label="Minimize ENMA"
                  title="Minimize"
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close ENMA"
                  title="Close (Esc)"
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Chat | Voice Switch + Context Privacy */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0B0B10] px-4 py-2">
              <div className="flex items-center gap-2">
                <SegmentedTabs<'chat' | 'voice'>
                  ariaLabel="ENMA interaction mode"
                  layoutId="enma-widget-mode"
                  value={prefs.mode}
                  onChange={(next) => {
                    if (next === 'chat') {
                      recognitionRef.current?.stop();
                      setIsListening(false);
                    }
                    setPrefs((p) => ({ ...p, mode: next }));
                  }}
                  options={[
                    { value: 'chat', label: 'Chat' },
                    { value: 'voice', label: 'Voice' },
                  ]}
                />
                {sessions.length > 1 && (
                  <select
                    aria-label="Conversation session"
                    value={activeSessionId}
                    onChange={(e) => setActiveSessionId(e.target.value)}
                    className="saas-input max-w-[110px] truncate px-2 py-1 text-[10px] text-zinc-300"
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={prefs.includeContext}
                  onClick={() =>
                    setPrefs((p) => ({ ...p, includeContext: !p.includeContext }))
                  }
                  title="Toggle sharing profile skills & project context with ENMA"
                  className={`rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                    prefs.includeContext
                      ? 'border-violet-500/35 bg-violet-500/12 text-violet-200'
                      : 'border-white/[0.08] bg-[#13131A] text-zinc-400'
                  }`}
                >
                  {prefs.includeContext ? 'Context: On' : 'Context: Off'}
                </button>
                <select
                  aria-label="ENMA assistant role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as EnmaAssistantRole)}
                  className="saas-input px-2 py-1 text-[11px] font-medium text-zinc-200"
                >
                  <option value="advisor">Advisor</option>
                  <option value="architect">Architect</option>
                  <option value="debugger">Debugger</option>
                  <option value="viva_coach">Viva Coach</option>
                </select>
              </div>
            </div>

            {/* CHAT MODE */}
            {prefs.mode === 'chat' ? (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                  {messages.length === 0 ? (
                    <div className="space-y-4 py-3">
                      <div className="rounded-xl border border-white/[0.08] bg-[#13131A] p-4">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Contextual Assistant</span>
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-white">
                          {adaptedContext.welcomeLine}
                        </p>
                      </div>

                      <div>
                        <p className="mb-2 text-[11px] font-medium text-zinc-500">
                          Suggested actions
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {adaptedContext.suggestedPrompts.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setSelectedRole(item.role);
                                void sendPrompt(item.prompt, item.role, false);
                              }}
                              className="rounded-full border border-white/[0.1] bg-[#13131A] px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-violet-500/45 hover:bg-violet-500/12 hover:text-white"
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.sender === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-violet-600 text-white'
                              : msg.isError
                                ? 'border border-red-500/40 bg-red-950/35 text-red-200'
                                : 'border border-white/[0.08] bg-[#13131A] text-zinc-200'
                          }`}
                        >
                          {msg.isError && (
                            <div className="mb-1 flex items-center gap-1.5 font-semibold text-red-300">
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Request Error</span>
                            </div>
                          )}
                          <div>{renderFormattedText(msg.text)}</div>
                        </div>

                        <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-zinc-500">
                          <span>{formatMessageTime(msg.timestamp)}</span>
                          {msg.sender === 'enma' && !msg.isError && (
                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(msg)}
                              aria-label="Copy response"
                              className="inline-flex items-center gap-1 hover:text-zinc-300"
                            >
                              {copiedId === msg.id ? (
                                <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                            </button>
                          )}
                          {msg.isError && msg.retryPrompt && (
                            <button
                              type="button"
                              onClick={() =>
                                void sendPrompt(msg.retryPrompt!, msg.role, false)
                              }
                              className="font-medium text-violet-300 hover:text-white"
                            >
                              Retry
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}

                  {isSending && (
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#13131A] px-3.5 py-2.5 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400" />
                        <span>ENMA is thinking...</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          activeRequestIdRef.current += 1;
                          setIsSending(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-300 hover:text-white"
                      >
                        <Square className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    </div>
                  )}
                  <div ref={listEndRef} />
                </div>

                {/* Chat Input Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendPrompt(inputValue);
                  }}
                  className="border-t border-white/[0.08] bg-[#111119]/90 p-3"
                >
                  <div className="flex items-end gap-2">
                    <textarea
                      ref={inputRef}
                      rows={1}
                      maxLength={MAX_PROMPT_LENGTH}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void sendPrompt(inputValue);
                        }
                      }}
                      placeholder="Ask ENMA about this project, skills, or errors..."
                      aria-label="Message ENMA AI"
                      className="saas-input max-h-28 min-h-[40px] flex-1 resize-none px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, mode: 'voice' }))}
                      aria-label="Switch to Voice mode"
                      title="Voice mode"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0B10] text-zinc-300 transition-colors hover:border-violet-500/40 hover:text-white"
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="submit"
                      disabled={isSending || inputValue.trim().length < 2}
                      aria-label="Send message"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-black transition-colors hover:bg-zinc-200 disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {inputValue.length > 1500 && (
                    <p className="mt-1 text-right font-mono text-[10px] text-zinc-500">
                      {inputValue.length}/{MAX_PROMPT_LENGTH}
                    </p>
                  )}
                </form>
              </>
            ) : (
              /* EXPRESSIVE VOICE MODE */
              <div className="flex flex-1 flex-col items-center justify-between px-6 py-6 text-center">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-violet-300">
                    {isListening
                      ? 'Listening to your microphone...'
                      : isSending
                        ? 'Processing with ENMA...'
                        : isSpeaking
                          ? 'Speaking response...'
                          : 'ENMA Voice Ready'}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Browser Speech Recognition &amp; Text-to-Speech
                  </p>
                </div>

                <div className="my-4 flex flex-col items-center">
                  <EnmaOrb state={orbState} size="lg" />
                  {voiceTranscript && (
                    <p className="mt-5 max-w-xs rounded-lg border border-white/[0.08] bg-[#13131A] px-3 py-2 text-xs text-zinc-300">
                      &ldquo;{voiceTranscript}&rdquo;
                    </p>
                  )}
                  {lastEnmaMessage && !isListening && !isSending && (
                    <p className="mt-3 line-clamp-3 max-w-xs text-xs leading-relaxed text-zinc-400">
                      {lastEnmaMessage.text}
                    </p>
                  )}
                  {voiceStatusError && (
                    <p
                      role="status"
                      className="mt-3 max-w-xs rounded-lg border border-amber-500/35 bg-amber-950/30 px-3 py-2 text-xs text-amber-200"
                    >
                      {voiceStatusError}
                    </p>
                  )}
                </div>

                <div className="w-full space-y-3">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setPrefs((p) => {
                          if (p.autoSpeak && isSpeaking) stopSpeaking();
                          return { ...p, autoSpeak: !p.autoSpeak };
                        })
                      }
                      aria-label={prefs.autoSpeak ? 'Mute spoken replies' : 'Unmute spoken replies'}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.1] bg-[#13131A] text-zinc-300 hover:text-white"
                    >
                      {prefs.autoSpeak ? (
                        <Volume2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!speechSupported || isSending}
                      onClick={handleToggleVoiceMic}
                      aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
                      className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold transition-colors disabled:opacity-45 ${
                        isListening
                          ? 'bg-red-500 text-white hover:bg-red-400'
                          : 'bg-white text-black hover:bg-zinc-200'
                      }`}
                    >
                      {isListening ? (
                        <MicOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Mic className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {!speechSupported
                          ? 'Mic Unsupported'
                          : isListening
                            ? 'Stop Listening'
                            : 'Tap to Speak'}
                      </span>
                    </button>

                    {isSpeaking && (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        aria-label="Stop speaking"
                        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-3.5 text-xs font-medium text-amber-200"
                      >
                        <Square className="h-3 w-3" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      recognitionRef.current?.stop();
                      setIsListening(false);
                      setPrefs((p) => ({ ...p, mode: 'chat' }));
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Return to Text Chat</span>
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Single Fixed Floating Launcher */}
      <motion.button
        ref={launcherRef}
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setPrefs((p) => ({ ...p, minimized: false }));
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        transition={{ duration: 0.16, ease: SAAS_EASE }}
        aria-label={isOpen ? 'Close ENMA AI assistant' : 'Open ENMA AI assistant'}
        aria-expanded={isOpen}
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-white/[0.14] bg-[#111118]/95 shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(139,92,246,0.22)] backdrop-blur-xl transition-colors hover:border-violet-400/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
          prefs.minimized && !isOpen ? 'px-3.5 py-2' : 'p-2 pr-4'
        }`}
      >
        <EnmaOrb state={orbState} size="md" />
        <div className="text-left">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-xs font-semibold text-white">ENMA</span>
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                hasError
                  ? 'bg-red-400'
                  : isListening || isSpeaking
                    ? 'bg-cyan-400'
                    : isSending
                      ? 'bg-amber-300'
                      : 'bg-emerald-400'
              }`}
            />
          </div>
          <span className="block text-[10px] text-zinc-400">
            {isOpen ? 'Active' : prefs.minimized ? 'Minimized' : 'AI Assistant'}
          </span>
        </div>
      </motion.button>
    </>
  );
}
