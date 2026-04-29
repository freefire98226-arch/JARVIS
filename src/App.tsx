import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, MicOff, Activity, Shield, Cpu, 
  X, Globe, AlertCircle, RefreshCw
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getJarvisResponse } from './services/geminiService';
import { Login } from './components/Login';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface SystemLog {
  id: string;
  time: string;
  type: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  isError?: boolean;
}

// --- Components ---

const HexagonVisualizer = ({ isActive }: { isActive: boolean }) => {
  return (
    <div className="relative w-[480px] h-[480px] flex items-center justify-center">
      {/* Outer Orbit */}
      <div className="absolute w-[540px] h-[540px] border border-dashed border-[#444444]/40 rounded-full animate-[spin_60s_linear_infinite]" />
      
      {/* Main Rings */}
      <motion.div 
        className="absolute w-full h-full border border-accent/20 rounded-full"
        animate={isActive ? { scale: [1, 1.05, 1], opacity: [0.3, 0.6, 0.3] } : {}}
        transition={{ duration: 2, repeat: Infinity }}
      />
      
      <div className="absolute w-[400px] h-[400px] border-4 border-double border-accent/60 rounded-full opacity-60" />
      
      {/* Center Core (Avatar) */}
      <motion.div
        className={cn(
          "w-64 h-64 rounded-full relative flex items-center justify-center overflow-hidden transition-all duration-700",
          isActive ? "bg-accent/20 shadow-[0_0_80px_rgba(0,229,255,0.3)]" : "bg-white/5"
        )}
        animate={isActive ? {
          scale: [1, 1.1, 1],
        } : {}}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(0,229,255,0.4)_0%,transparent_70%)]" />
        
        {/* Female AI Avatar Image */}
        <img 
          src="https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?q=80&w=2576&auto=format&fit=crop" 
          alt="AI Avatar"
          className={cn(
            "absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-60 transition-opacity duration-700 md:scale-125",
            isActive ? "opacity-90 grayscale-0" : "opacity-40 grayscale"
          )}
          referrerPolicy="no-referrer"
        />

        <div className="relative z-10 text-accent/50">
          {!isActive && <Activity size={64} className="opacity-30" />}
        </div>
      </motion.div>
    </div>
  );
};

function JarvisDashboard({ onLogout }: { onLogout: () => void }) {
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [input, setInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const synth = window.speechSynthesis;

  // Initial Logs and Voices
  useEffect(() => {
    addLog('INITIALIZING OS WRAPPER...', 'info');
    setTimeout(() => addLog('BYPASSING KERNEL RESTRICTIONS...', 'warn'), 800);
    setTimeout(() => addLog('NEURAL LINK: STANDBY', 'success'), 1500);
    setTimeout(() => addLog('AWAITING VOICE INPUT', 'info'), 2200);

    // Initialize Voices
    const loadVoices = () => {
      const availableVoices = synth.getVoices();
      setVoices(availableVoices);
    };

    loadVoices();
    if (synth.onvoiceschanged !== undefined) {
      synth.onvoiceschanged = loadVoices;
    }

    // Initialize Recognition
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'hi-IN';

      rec.onstart = () => {
        setIsListening(true);
        addLog('STREAM ACTIVATED', 'info');
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        handleSendMessage(transcript);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        setIsListening(false);
        addLog(`ERROR: ${event.error}`, 'error');
      };

      setRecognition(rec);
    } else {
      addLog('VOICE ENGINE UNAVAILABLE', 'error');
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, logs]);

  const addLog = (message: string, type: SystemLog['type'] = 'info') => {
    const newLog: SystemLog = {
      id: Math.random().toString(36).substr(2, 9),
      time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
      message,
      type
    };
    setLogs(prev => [...prev.slice(-25), newLog]);
  };

  const speakResponse = (text: string) => {
    console.log('speakResponse called with:', text);
    
    // Attempt to reload voices if empty
    let currentVoices = voices;
    if (currentVoices.length === 0) {
      currentVoices = synth.getVoices();
    }
    
    if (isMuted || !text) {
      console.log('Skipping speech because isMuted:', isMuted, 'or no text');
      return;
    }
    synth.cancel();
    
    // Remove markdown symbols for cleaner speech
    const cleanText = text.replace(/[*#_`~]/g, '');
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Improved voice selection logic
    const hindiFemaleVoice = 
      // 1. High quality Hindi Female (the best bet)
      currentVoices.find(v => v.lang.startsWith('hi') && (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('rita') || v.name.toLowerCase().includes('heera') || v.name.toLowerCase().includes('kalpana')))
      // 2. Hindi Google (usually high quality)
      || currentVoices.find(v => v.lang.startsWith('hi') && (v.name.toLowerCase().includes('google')))
      // 3. Any Hindi
      || currentVoices.find(v => v.lang.startsWith('hi')) 
      // 4. Any Female
      || currentVoices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('samantha')) 
      // 5. Default
      || currentVoices[0];
      
    if (hindiFemaleVoice) {
      utterance.voice = hindiFemaleVoice;
      console.log('Selected voice:', hindiFemaleVoice.name);
    } else {
      console.log('No voice found, using default');
    }
    
    // Slightly higher pitch, slightly slower rate for a "more real" sounding AI assistant
    utterance.pitch = 1.15; 
    utterance.rate = 0.95;
    
    utterance.onstart = () => {
      console.log('Speech synthesis started');
      setIsSpeaking(true);
    };
    utterance.onend = () => {
      console.log('Speech synthesis ended');
      setIsSpeaking(false);
    };
    utterance.onerror = (event: any) => {
      console.error('Speech synthesis error:', event);
    };
    synth.speak(utterance);
    console.log('synth.speak called');
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessing) return;
    
    // Add to command history
    setCommandHistory(prev => {
      const updated = [text, ...prev].slice(0, 50);
      return updated;
    });
    setHistoryIndex(-1);

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsProcessing(true);
    addLog(`PROCESSING STREAM: ${text.substring(0, 20).toUpperCase()}...`, 'info');

    try {
      const history = messages
        .filter(m => !m.isError)
        .map(m => ({ role: m.role, content: m.content }));
        
      const responseText = await getJarvisResponse(
        text, 
        history, 
        0, 
        (count, delay, model) => {
          addLog(`NEURAL CONGESTION: RETRY ${count}/5 USING ${model} IN ${delay/1000}S`, 'warn');
        }
      );
      
      const isQuotaError = responseText.includes('Quota Exceeded');
      
      const jarvisMsg: ChatMessage = { 
        id: (Date.now() + 1).toString(), 
        role: 'model', 
        content: responseText,
        isError: isQuotaError || responseText.includes('Protocol failure')
      };
      
      setMessages(prev => [...prev, jarvisMsg]);
      
      if (!jarvisMsg.isError) {
        speakResponse(responseText);
        addLog('SEQUENCE COMPLETE', 'success');
      } else {
        addLog('PROTOCOL STALLED: QUOTA EXCEEDED', 'error');
      }
    } catch (error) {
      addLog('PROTOCOL FAILURE', 'error');
      const errorMsg: ChatMessage = { 
        id: (Date.now() + 1).toString(), 
        role: 'model', 
        content: "Boss, I encountered a critical neural error. The mainframe connection is unstable.",
        isError: true
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetry = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      // Remove failed response
      setMessages(prev => prev.filter((_, i) => i !== prev.length - 1));
      handleSendMessage(lastUserMsg.content);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0 && historyIndex < commandHistory.length - 1) {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(commandHistory[nextIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setInput(commandHistory[nextIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput('');
      }
    }
  };

  const toggleListening = () => {
    if (isListening) recognition?.stop();
    else recognition?.start();
  };

  return (
    <div className="min-h-screen bg-bg-dark text-white font-sans overflow-hidden flex flex-col xl:flex-row relative">
      {/* DEV AMESH LABEL */}
      <div className="fixed top-6 right-6 z-50 flex items-center gap-3">
        <button onClick={onLogout} className="text-xs text-white/50 hover:text-white">LOGOUT</button>
        <div className="flex items-center gap-2 mr-4">
          <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          <span className="text-[10px] font-mono text-accent/60 uppercase">System Linked</span>
        </div>
        <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-white/40">Developer Profile</div>
        <div className="px-4 py-1.5 bg-accent/10 border border-accent/20 text-accent font-bold text-xs tracking-widest uppercase rounded-sm shadow-[0_0_20px_rgba(0,229,255,0.1)]">
          DEV AMESH
        </div>
      </div>

      {/* Asymmetric Text */}
      <div className="hidden xl:flex fixed left-5 top-1/2 -translate-y-1/2 vertical-rl rotate-180 text-[10px] uppercase tracking-[0.4em] text-white/5 font-mono select-none pointer-events-none">
        NEURAL INTERFACE ENGINE V4.0.2
      </div>

      <div className="flex-1 dashboard grid grid-cols-1 xl:grid-cols-[2fr_1fr] xl:grid-rows-[1fr_auto_1fr] h-screen p-6 xl:p-14 gap-8">
        
        {/* Center: Core Display */}
        <main className="core-display relative flex flex-col items-center justify-center row-span-3">
          <div className="title-block absolute top-0 text-center z-20">
            <motion.h1 
              initial={{ letterSpacing: '15px', opacity: 0 }}
              animate={{ letterSpacing: '-4px', opacity: 1 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="text-7xl xl:text-[7rem] font-[900] tracking-[-0.05em] uppercase leading-none mb-4"
            >
              JARVIS
            </motion.h1>
            <div className="inline-flex items-center gap-2 bg-accent text-bg-dark px-4 py-1 font-mono text-[11px] font-bold tracking-[0.15em] rounded-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-bg-dark animate-pulse" />
              SYSTEM ACTIVE
            </div>
          </div>

          <HexagonVisualizer isActive={isListening || isSpeaking || isProcessing} />

          <div className="listening-indicator absolute bottom-0 flex items-center gap-4 bg-black/20 px-6 py-4 rounded-lg border border-white/5 backdrop-blur-sm z-20">
            <div className="flex items-end gap-1.5 h-8">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-[3px] bg-accent rounded-full"
                  animate={{
                    height: (isListening || isSpeaking) ? [12, 32, 12] : 12,
                    opacity: (isListening || isSpeaking) ? [0.4, 1, 0.4] : 0.4
                  }}
                  transition={{
                    duration: 0.5,
                    repeat: Infinity,
                    delay: i * 0.1
                  }}
                  style={{ height: i === 2 ? '24px' : i === 1 || i === 3 ? '18px' : '12px' }}
                />
              ))}
            </div>
            <div className="font-mono text-xs tracking-widest text-[#444444]">
              {isListening ? 'STREAM CAPTURE...' : isProcessing ? 'CALCULATING...' : 'READY FOR COMMAND...'}
            </div>
          </div>
        </main>

        {/* Right: Command Feed & Logs */}
        <aside className="command-feed relative flex flex-col h-full bg-white/[0.02] border border-white/5 p-8 max-h-screen overflow-hidden">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#444444] mb-6 font-mono font-bold">Protocol Log / Streams</div>
          
          {/* Messages or Logs Unified Feed */}
          <div className="flex-1 overflow-y-auto mb-6 pr-2 space-y-6 custom-scrollbar" ref={scrollRef}>
            {/* System Logs (Theme specific) */}
            <div className="space-y-2 opacity-50 mb-8 border-b border-white/5 pb-8">
              {logs.map((log) => (
                <div key={log.id} className="feed-line flex gap-3 font-mono text-[11px]">
                  <span className="text-[#444444] shrink-0">[{log.time}]</span>
                  <span className={cn(
                    "uppercase",
                    log.type === 'error' ? "text-red-500" : log.type === 'warn' ? "text-yellow-500" : "text-[#444444]"
                  )}>
                    {log.message}
                  </span>
                </div>
              ))}
            </div>

            {/* Chat Interaction */}
            {messages.map((msg) => (
              <div key={msg.id} className={cn(
                "flex flex-col gap-2 p-4 border border-white/5 rounded-sm transition-all",
                msg.role === 'user' ? "bg-white/[0.01] border-l-2 border-l-[#444444]" : cn(
                  "bg-accent/5 border-l-2 border-l-accent",
                  msg.isError && "bg-red-500/5 border-l-red-500"
                )
              )}>
                <div className="flex justify-between items-start">
                  <span className="text-[9px] uppercase tracking-widest font-mono text-[#444444]">
                    {msg.role === 'user' ? 'Operator Command' : 'Neural Response'}
                  </span>
                  {msg.isError && (
                    <AlertCircle className="w-3 h-3 text-red-500" />
                  )}
                </div>
                <div className={cn(
                  "text-sm leading-relaxed",
                  msg.role === 'user' ? "text-white/70" : (msg.isError ? "text-red-400" : "text-accent/90")
                )}>
                  <div className="markdown-content">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
                {msg.isError && msg.role === 'model' && (
                  <button 
                    onClick={handleRetry}
                    className="flex items-center gap-2 mt-2 text-[10px] font-mono text-red-400 hover:text-red-300 transition-colors bg-red-500/10 px-2 py-1 rounded"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Attempt Re-synchronization
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Minimal Input */}
          <div className="mt-auto pt-6 border-t border-white/5">
            <div className="relative">
              <div className="absolute -top-6 left-0 text-[9px] uppercase tracking-widest text-[#444444] font-mono">Override Terminal Input</div>
              <div className="flex gap-4 items-center">
                <div className="flex-1 relative group">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-sm py-4 px-10 focus:outline-none focus:border-accent/40 transition-all text-sm font-mono text-white/80 placeholder:text-[#444444]"
                    placeholder="ENTER COMMAND..."
                  />
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleListening}
                  className={cn(
                    "shrink-0 w-12 h-12 rounded-sm flex items-center justify-center transition-all",
                    isListening ? "bg-red-500 text-white" : "bg-accent text-bg-dark hover:bg-white transition-colors"
                  )}
                >
                  {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </motion.button>
              </div>
            </div>
            <p className="mt-4 text-[10px] text-[#444444] font-mono leading-relaxed opacity-60">
              Biometric link established. Neural processing online. Voice authorization persistent.
            </p>
          </div>
        </aside>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
        }
        .vertical-rl {
          writing-mode: vertical-rl;
        }
        .markdown-content p {
          margin-bottom: 0.5rem;
        }
        .markdown-content p:last-child {
          margin-bottom: 0;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check if user is already authenticated
    if (localStorage.getItem('isAuthenticated') === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    localStorage.setItem('isAuthenticated', 'true');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('isAuthenticated');
  };

  return (
    <>
      {isAuthenticated ? (
        <JarvisDashboard onLogout={handleLogout} />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </>
  );
}

