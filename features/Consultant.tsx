
import React, { useState, useRef, useEffect } from 'react';
import { getGeneralResponse, generateEducationalGuide, generateAudioGuide, generateVideoGuide, generateInfographic } from '../services/gemini';
import { logAdvisorSubmission } from '../services/supabase';
import { OutputFormat } from '../types';

// Audio decoding utilities
function decodeBase64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface ConsultantProps {
  initialPrompt?: string | null;
  onPromptHandled?: () => void;
}

const Consultant: React.FC<ConsultantProps> = ({ initialPrompt, onPromptHandled }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<OutputFormat>('text');
  const [isProcessingGuide, setIsProcessingGuide] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{ type: string; url?: string; content?: string; rawAudio?: string } | null>(null);
  const [videoStatus, setVideoStatus] = useState<string>('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const didInitRef = useRef(false);

  useEffect(() => {
    if (initialPrompt && !didInitRef.current) {
      handleSend(initialPrompt);
      didInitRef.current = true;
      if (onPromptHandled) onPromptHandled();
    }
  }, [initialPrompt]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (customInput?: string) => {
    const textToSubmit = customInput || input;
    if (!textToSubmit.trim() || isLoading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: textToSubmit }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));
      const response = await getGeneralResponse(textToSubmit, history);
      const finalResponse = response || 'I apologize, but I encountered an error processing that request.';
      setMessages(prev => [...prev, { role: 'model', content: finalResponse }]);
      logAdvisorSubmission(textToSubmit, finalResponse, selectedFormat);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'model', content: 'System Error: Unable to reach AI Gateway. Please check your connection.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (base64Data: string) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      const uint8 = decodeBase64ToUint8Array(base64Data);
      const audioBuffer = await decodeAudioData(uint8, ctx);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.start();
    } catch (err) {
      console.error("Audio playback failed:", err);
    }
  };

  const handleGenerateStepByStep = async (topic: string) => {
    setIsProcessingGuide(true);
    setGeneratedResult(null);
    setVideoStatus('Initializing Multi-Modal Engine...');
    
    try {
      const guide = await generateEducationalGuide(topic, "Professional advisor deep-dive");
      
      if (selectedFormat === 'text') {
        setGeneratedResult({ type: 'text', content: guide });
      } else if (selectedFormat === 'audio') {
        setVideoStatus('Synthesizing Neural Voice...');
        const audioData = await generateAudioGuide(guide);
        if (audioData) {
          setGeneratedResult({ type: 'audio', rawAudio: audioData });
          playAudio(audioData);
        }
      } else if (selectedFormat === 'video') {
        setVideoStatus('Generating High-Fidelity Video (60-90s)...');
        const videoUrl = await generateVideoGuide(topic);
        setGeneratedResult({ type: 'video', url: videoUrl });
      } else if (selectedFormat === 'infographic') {
        setVideoStatus('Rendering Visual Assets...');
        const imageUrl = await generateInfographic(topic);
        if (imageUrl) setGeneratedResult({ type: 'infographic', url: imageUrl });
      }
    } catch (err) {
      console.error(err);
      alert("Multimodal generation failed. Please try a simpler prompt.");
    } finally {
      setIsProcessingGuide(false);
      setVideoStatus('');
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-700 h-[calc(100vh-140px)] min-h-[650px] overflow-hidden">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center shrink-0 gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <span className="bg-indigo-600 text-white p-2 rounded-2xl shadow-lg shadow-indigo-200">🧠</span>
            AI Advisor Studio
          </h2>
          <p className="text-slate-500 text-xs font-semibold ml-1 uppercase tracking-wider">Multi-Modal Problem Solving Workspace</p>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          {(['text', 'audio', 'video', 'infographic'] as OutputFormat[]).map(fmt => (
            <button
              key={fmt}
              onClick={() => setSelectedFormat(fmt)}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                selectedFormat === fmt 
                ? 'bg-indigo-600 text-white shadow-lg' 
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace Area */}
      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* Left: Chat Control Center */}
        <div className="flex-[1.4] flex flex-col bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden min-h-[400px]">
          
          {/* Scrollable Messages Area */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-slate-50/20">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center px-12 space-y-8">
                <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-5xl animate-bounce duration-[3000ms] shadow-inner">🎯</div>
                <div className="max-w-md">
                  <h3 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">System Initialization</h3>
                  <p className="text-slate-400 text-sm leading-relaxed mb-10 font-medium">
                    State your challenge. I will generate professional roadmaps, visual infographics, or audio guidance.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      "Strategic business pivoting", 
                      "Conflict resolution in HR", 
                      "Technical architecture review", 
                      "Long-term career mapping"
                    ].map((hint, i) => (
                      <button key={i} onClick={() => handleSend(hint)} className="p-4 bg-white border border-slate-100 rounded-2xl text-[11px] font-bold text-slate-500 hover:border-indigo-500 hover:text-indigo-600 hover:shadow-xl transition-all text-left">
                        {hint}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                <div className={`max-w-[85%] ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
                  <div className={`inline-block p-6 rounded-[2rem] text-sm font-medium leading-relaxed ${
                    m.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none shadow-2xl shadow-indigo-100' 
                    : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-sm'
                  }`}>
                    {m.content}
                  </div>
                  {m.role === 'model' && (
                    <div className="mt-4 flex gap-2">
                       <button 
                        onClick={() => handleGenerateStepByStep(m.content)}
                        className="px-6 py-3 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-black transition-all flex items-center gap-2 shadow-xl hover:-translate-y-1"
                      >
                        <span className="text-indigo-400 animate-pulse">✨</span> Deploy {selectedFormat} Output
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-100 p-6 rounded-[2rem] rounded-tl-none flex items-center space-x-3 shadow-sm">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Processing...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Persistent Input Interface at bottom of panel */}
          <div className="p-6 border-t border-slate-100 bg-white shrink-0">
             <div className="flex items-center gap-4 max-w-5xl mx-auto">
               <div className="flex-1 relative group">
                 <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Describe your challenge..."
                  className="w-full pl-8 pr-8 py-5 bg-slate-50 border-2 border-slate-100 rounded-[2rem] outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 focus:bg-white text-sm font-bold text-slate-800 transition-all placeholder:text-slate-300"
                 />
                 <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-3">
                    <button className="p-2 text-slate-300 hover:text-indigo-600 transition-colors hidden sm:block">
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    </button>
                 </div>
               </div>
               <button 
                onClick={() => handleSend()}
                disabled={isLoading || !input.trim()}
                className="w-16 h-16 bg-indigo-600 text-white rounded-[1.5rem] shadow-xl hover:bg-indigo-700 hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:scale-100 flex items-center justify-center shrink-0"
               >
                 {isLoading ? (
                   <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                 ) : (
                   <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                 )}
               </button>
             </div>
          </div>
        </div>

        {/* Right: Asset Workspace (Output Studio) */}
        <div className="lg:w-[450px] shrink-0 flex flex-col overflow-hidden">
          <div className="bg-slate-900 rounded-[2.5rem] flex-1 flex flex-col text-white shadow-2xl overflow-hidden border border-slate-800">
            {/* Studio Header */}
            <div className="p-8 border-b border-white/5 bg-white/5 shrink-0 flex justify-between items-center">
               <div>
                  <h3 className="font-black text-xl tracking-tight">Project Workspace</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Asset Engine: Online</span>
                  </div>
               </div>
               <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                  <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                  <div className="w-2 h-2 rounded-full bg-slate-700"></div>
               </div>
            </div>

            {/* Studio Body (Scrollable Results) */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              {isProcessingGuide ? (
                <div className="h-full flex flex-col items-center justify-center space-y-8 animate-pulse text-center">
                  <div className="relative">
                    <div className="w-28 h-28 border-[6px] border-indigo-500/10 rounded-full"></div>
                    <div className="absolute inset-0 border-[6px] border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <div>
                    <h4 className="font-black text-indigo-400 text-xl mb-2 tracking-tight">Synthesizing Asset</h4>
                    <p className="text-[11px] text-slate-500 uppercase tracking-[0.2em] font-black">{videoStatus || "Analyzing Multi-Modal Context"}</p>
                  </div>
                </div>
              ) : generatedResult ? (
                <div className="space-y-6 animate-in zoom-in-95 duration-500 pb-8">
                   <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/10 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                      
                      <div className="flex justify-between items-center mb-10 relative z-10">
                         <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-400/10 px-4 py-2 rounded-xl">Target: AI {generatedResult.type} Output</span>
                         {generatedResult.rawAudio && (
                           <button onClick={() => playAudio(generatedResult.rawAudio!)} className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl hover:bg-indigo-500 hover:scale-105 transition-all">
                             <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                           </button>
                         )}
                      </div>

                      <div className="relative z-10">
                        {generatedResult.type === 'text' && (
                          <div className="text-sm text-slate-300 leading-relaxed font-serif p-8 bg-black/40 rounded-[2rem] border border-white/5 whitespace-pre-wrap">
                            {generatedResult.content}
                          </div>
                        )}

                        {generatedResult.type === 'audio' && (
                          <div className="text-center py-12 bg-black/40 rounded-[2.5rem] border border-white/5">
                             <div className="w-24 h-24 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-indigo-500/30">
                                <svg className="w-12 h-12 text-indigo-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15.536a5 5 0 001.414 1.414m2.828 2.828A9 9 0 0110 21" /></svg>
                             </div>
                             <h4 className="font-black text-xl mb-3 tracking-tight">Audio Briefing Ready</h4>
                             <p className="text-[11px] text-slate-500 mb-10 px-12 leading-relaxed uppercase tracking-wider font-bold">Neural voice synthesis of your strategic solution.</p>
                             <div className="px-10">
                               <button onClick={() => playAudio(generatedResult.rawAudio!)} className="w-full py-5 bg-white text-slate-900 rounded-[1.5rem] font-black text-[11px] uppercase tracking-[0.2em] hover:bg-slate-100 transition-all shadow-2xl">Initialize Playback</button>
                             </div>
                          </div>
                        )}

                        {generatedResult.type === 'video' && (
                          <div className="rounded-[2.5rem] overflow-hidden bg-black aspect-video border border-white/10 ring-8 ring-white/5 shadow-2xl">
                            <video src={generatedResult.url} controls autoPlay className="w-full h-full object-cover"></video>
                          </div>
                        )}

                        {generatedResult.type === 'infographic' && (
                          <div className="rounded-[2.5rem] overflow-hidden border border-white/10 group relative shadow-2xl ring-8 ring-white/5">
                            <img src={generatedResult.url} alt="Result" className="w-full hover:scale-105 transition-transform duration-[4000ms] cursor-zoom-in" />
                            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity p-8 text-center">
                              <h5 className="font-black text-xl mb-6 tracking-tight">Solution Visualized</h5>
                              <button onClick={() => window.open(generatedResult.url)} className="px-10 py-5 bg-white text-slate-900 rounded-[1.5rem] font-black text-[11px] uppercase tracking-[0.2em] hover:bg-slate-100 transition-all">Download HD Capture</button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-12 pt-10 border-t border-white/10 relative z-10">
                        <button 
                          onClick={() => {
                            if (generatedResult.url) window.open(generatedResult.url);
                            else {
                               const blob = new Blob([generatedResult.content || ''], { type: 'text/plain' });
                               const url = URL.createObjectURL(blob);
                               const a = document.createElement('a');
                               a.href = url;
                               a.download = 'aura-mind-asset.txt';
                               a.click();
                            }
                          }}
                          className="w-full py-5 bg-white/5 rounded-[1.5rem] text-[11px] font-black uppercase tracking-[0.2em] hover:bg-white/10 transition-all border border-white/10 flex items-center justify-center gap-4 group"
                        >
                          <svg className="w-6 h-6 text-indigo-400 group-hover:translate-y-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                          Archive Workspace Result
                        </button>
                      </div>
                   </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center px-10 py-10">
                   <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center text-5xl mb-12 border border-white/5 animate-pulse shadow-inner">⚙️</div>
                   <h4 className="text-xl font-black text-white mb-3 tracking-tight">No Active Assets</h4>
                   <p className="text-xs text-slate-500 leading-relaxed font-bold uppercase tracking-widest px-8 opacity-60">
                     Submit a challenge to generate professional roadmaps and visual guides.
                   </p>
                </div>
              )}
            </div>

            <div className="p-8 bg-black/60 border-t border-white/5 shrink-0">
               <div className="flex items-center gap-5 text-[11px] font-black uppercase tracking-[0.3em] text-slate-600">
                  <span className="w-2.5 h-2.5 bg-green-500 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.6)]"></span>
                  Multi-Modal Engine: Online
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Consultant;
