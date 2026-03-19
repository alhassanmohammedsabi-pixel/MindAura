
import React, { useState, useRef, useEffect } from 'react';
import { LearningTrack, ChatMessage } from '../types';
import { getTutorResponse, generateAudioGuide } from '../services/gemini';
import { logLearningSubmission } from '../services/supabase';

const LEARNING_TRACKS: LearningTrack[] = [
  { id: '1', title: 'AI Ethics in Business', category: 'Management', difficulty: 'Beginner', duration: '15 min', icon: '⚖️', description: 'Explore the moral landscape of artificial intelligence in the modern workplace.' },
  { id: '2', title: 'Financial Independence 101', category: 'Finance', difficulty: 'Intermediate', duration: '25 min', icon: '💰', description: 'Master the fundamentals of wealth building and passive income strategies.' },
  { id: '3', title: 'Conscious Parenting', category: 'Life Skills', difficulty: 'Beginner', duration: '10 min', icon: '👶', description: 'Strategies for emotional intelligence and mindful connection with your children.' },
  { id: '4', title: 'Mastering Modern CVs', category: 'Career', difficulty: 'Expert', duration: '20 min', icon: '📝', description: 'Advanced techniques for building professional identities that stand out in 2024.' },
];

// Audio helpers
function decodeBase64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

const Learning: React.FC = () => {
  const [selectedTrack, setSelectedTrack] = useState<LearningTrack | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTtsActive, setIsTtsActive] = useState(false);
  const [concepts, setConcepts] = useState<string[]>([]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const startLesson = (track: LearningTrack) => {
    setSelectedTrack(track);
    setMessages([{
      role: 'model',
      content: `Welcome to the ${track.title} lab! I'm your AuraMind Tutor. Let's dive into ${track.category}. How would you like to start? We can begin with the basics, or is there a specific question you have in mind?`,
      timestamp: Date.now()
    }]);
    setConcepts([]);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg, timestamp: Date.now() }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));
      
      const response = await getTutorResponse(userMsg, history, selectedTrack?.title);
      
      if (response) {
        setMessages(prev => [...prev, { role: 'model', content: response, timestamp: Date.now() }]);
        
        // Persist to database
        if (selectedTrack) {
          logLearningSubmission(selectedTrack.id, selectedTrack.title, userMsg, response);
        }

        // Extract key concepts (simulated extraction for visual flair)
        const words = response.split(' ').filter(w => w.length > 8).slice(0, 1);
        if (words.length > 0 && !concepts.includes(words[0])) {
          setConcepts(prev => [...prev, words[0].replace(/[^a-zA-Z]/g, '')].slice(-5));
        }

        if (isTtsActive) {
          playTts(response);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const playTts = async (text: string) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      const base64 = await generateAudioGuide(text);
      if (base64) {
        const uint8 = decodeBase64ToUint8Array(base64);
        const buffer = await decodeAudioData(uint8, ctx);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start();
      }
    } catch (err) {
      console.error("TTS Error:", err);
    }
  };

  if (selectedTrack) {
    return (
      <div className="h-[calc(100vh-10rem)] flex flex-col lg:flex-row gap-6 animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
        {/* Tutor Control & Concepts Panel */}
        <div className="w-full lg:w-72 flex flex-col gap-4 min-h-0 shrink-0">
          <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl shrink-0">
            <button 
              onClick={() => setSelectedTrack(null)}
              className="mb-6 text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
              EXIT LABORATORY
            </button>
            <div className="mb-4">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Active Track</span>
              <h3 className="text-lg font-bold leading-tight">{selectedTrack.title}</h3>
            </div>
            <div className="space-y-4 pt-4 border-t border-white/10">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Progression</span>
                <span className="text-indigo-400 font-bold">Session Active</span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 w-1/3 animate-pulse"></div>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 shrink-0">Discovery Board</h4>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
              {concepts.length === 0 && (
                <p className="text-xs text-slate-400 italic">Key concepts will appear here as we explore...</p>
              )}
              {concepts.map((concept, i) => (
                <div key={i} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center gap-3 animate-in slide-in-from-left-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  <span className="text-sm font-semibold text-slate-700">{concept}</span>
                </div>
              ))}
            </div>
            <button 
              onClick={() => setIsTtsActive(!isTtsActive)}
              className={`mt-4 w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shrink-0 ${
                isTtsActive ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isTtsActive ? 'Voice Feedback: ON' : 'Voice Feedback: OFF'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            </button>
          </div>
        </div>

        {/* Interaction Hub */}
        <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-xl flex flex-col overflow-hidden relative min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                <div className={`max-w-[85%] p-5 rounded-3xl shadow-sm ${
                  m.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-none'
                }`}>
                  {m.role === 'model' && (
                    <div className="mb-2 flex items-center gap-2">
                      <div className="w-5 h-5 bg-indigo-100 rounded-full flex items-center justify-center">
                        <span className="text-[10px] text-indigo-600">✨</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AuraMind Tutor</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-50 p-4 rounded-3xl flex space-x-2 items-center">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-100"></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-200"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-6 bg-slate-50/50 border-t border-slate-100 shrink-0">
            <div className="max-w-4xl mx-auto flex gap-3">
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Ask your tutor anything..."
                className="flex-1 px-6 py-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all text-slate-800"
              />
              <button 
                onClick={handleSendMessage}
                disabled={isLoading || !input.trim()}
                className="px-6 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 disabled:opacity-50 transition-all min-w-[100px] flex items-center justify-center"
              >
                {isLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Send'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Learning Lab</h2>
          <p className="text-slate-500 font-medium">Interactive AI-guided education for a professional edge.</p>
        </div>
        <div className="bg-white p-2 rounded-2xl border border-slate-200 flex gap-2">
           <div className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold">ALL COURSES</div>
           <div className="px-4 py-2 text-slate-400 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer">MY PROGRESS</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {LEARNING_TRACKS.map((track) => (
          <div 
            key={track.id} 
            onClick={() => startLesson(track)}
            className="group relative bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
               <span className="text-8xl">{track.icon}</span>
            </div>
            
            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform">
              {track.icon}
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">{track.category}</span>
                <span className="text-[10px] font-bold text-slate-400">{track.duration}</span>
              </div>
              <h4 className="text-xl font-bold text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors">{track.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{track.description}</p>
            </div>

            <div className="mt-8 flex items-center justify-between pt-6 border-t border-slate-50">
              <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                track.difficulty === 'Beginner' ? 'bg-green-50 text-green-600' : 
                track.difficulty === 'Intermediate' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'
              }`}>
                {track.difficulty}
              </span>
              <span className="text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">Start Lab →</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 max-w-2xl">
          <h3 className="text-2xl font-bold mb-4">Unleash Your Potential</h3>
          <p className="text-indigo-100/70 text-sm leading-relaxed mb-8">
            The AuraMind Learning Lab uses advanced Socratic reasoning to help you master complex topics. Unlike traditional courses, our AI interacts with you in real-time to bridge knowledge gaps.
          </p>
          <div className="flex gap-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-indigo-900 bg-slate-800 flex items-center justify-center text-xs font-bold">
                  {String.fromCharCode(64 + i)}
                </div>
              ))}
            </div>
            <p className="text-xs text-indigo-200/80 flex items-center">
              Join 1,240+ professionals learning today
            </p>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-1/3 h-full bg-indigo-500/10 blur-3xl rounded-full translate-x-1/2"></div>
      </div>
    </div>
  );
};

export default Learning;
