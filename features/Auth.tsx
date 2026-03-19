
import React, { useState } from 'react';
import { User } from '../types';
import { supabase } from '../services/supabase';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotification(null);

    try {
      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
        if (signInError) throw signInError;
      } else {
        const { error: signUpError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.name,
            }
          }
        });
        if (signUpError) throw signUpError;
        setNotification({ 
          type: 'success', 
          text: "Registration Successful! Your neural account has been created. Please check your email inbox to verify your identity." 
        });
        // Reset form for next login
        setFormData({ ...formData, password: '' });
      }
    } catch (err: any) {
      const msg = err.message === 'Failed to fetch' 
        ? "Unable to connect to Supabase. The project might be paused. Try 'Continue as Guest' below to use the AI features."
        : err.message || "An authentication error occurred.";
      setNotification({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleGuestAccess = () => {
    onLogin({
      name: 'Guest User',
      email: 'guest@auramind.ai',
      avatar: undefined
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row items-stretch overflow-hidden">
      {/* Left Branding Panel */}
      <div className="flex-1 bg-gradient-to-br from-indigo-950 via-indigo-800 to-indigo-600 p-12 text-white flex flex-col justify-between hidden md:flex relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-white blur-[120px] rounded-full opacity-30 animate-pulse"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-400 blur-[100px] rounded-full opacity-20"></div>
        </div>
        <div className="relative z-10">
          <h1 className="text-5xl font-black tracking-tighter mb-2 text-white">AuraMind AI</h1>
          <p className="text-indigo-200 text-xl font-medium tracking-wide">Intelligent Life & Career Ecosystem</p>
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center py-12">
          <div className="relative w-full max-w-lg aspect-square">
            <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/80 to-transparent z-10 rounded-[3rem]"></div>
            <img 
              src="https://images.unsplash.com/photo-1593508512255-86ab42a8e620?auto=format&fit=crop&q=80&w=1200" 
              alt="AI-Human Connection" 
              className="w-full h-full object-cover rounded-[3.5rem] shadow-2xl mix-blend-luminosity opacity-80"
            />
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <div className="w-64 h-64 border-2 border-indigo-400/30 rounded-full animate-ping opacity-20"></div>
              <div className="absolute bg-white/10 backdrop-blur-md p-4 rounded-full border border-white/20 shadow-xl">
                 <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
            </div>
          </div>
        </div>
        <div className="relative z-10 space-y-8">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[2.5rem] shadow-2xl">
            <blockquote className="text-2xl font-medium italic leading-relaxed text-indigo-50">
              "The future of professional success and personal well-being is unified by intelligence. <span className="text-white font-bold not-italic">AuraMind is that bridge.</span>"
            </blockquote>
            <div className="mt-8 flex items-center space-x-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-white to-indigo-100 flex items-center justify-center shadow-lg">
                <span className="text-indigo-600 text-xl font-black">ES</span>
              </div>
              <div>
                <p className="font-black text-xl tracking-tight">Dr. Elena Sterling</p>
                <p className="text-indigo-300 text-xs font-bold uppercase tracking-[0.2em]">Chief of AI Innovation</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="w-full md:w-[540px] bg-white p-8 md:p-20 flex flex-col justify-center">
        <div className="max-w-md mx-auto w-full">
          <div className="mb-14">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">{isLogin ? 'Welcome Back' : 'Join AuraMind'}</h2>
            <p className="text-slate-500 mt-3 font-medium text-lg">Access your neural dashboard to continue.</p>
          </div>

          {notification && (
            <div className={`mb-8 p-6 rounded-[1.5rem] text-sm font-bold flex items-start gap-3 animate-in fade-in slide-in-from-top-4 ${
              notification.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
            }`}>
              <div className={`p-1 rounded-full ${notification.type === 'success' ? 'bg-emerald-100' : 'bg-red-100'}`}>
                {notification.type === 'success' ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                )}
              </div>
              <p className="leading-relaxed">{notification.text}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-7">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Full Identity Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-indigo-600/5 focus:border-indigo-600 transition-all font-bold text-slate-800"
                  placeholder="e.g. Alexander Pierce"
                  required={!isLogin}
                  disabled={loading}
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Node Email Address</label>
              <input 
                type="email" 
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-indigo-600/5 focus:border-indigo-600 transition-all font-bold text-slate-800"
                placeholder="identity@auramind.ai"
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Security Key</label>
              </div>
              <input 
                type="password" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-indigo-600/5 focus:border-indigo-600 transition-all font-bold text-slate-800"
                placeholder="••••••••••••"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-4 pt-4">
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs shadow-2xl shadow-slate-900/20 hover:bg-black hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center disabled:opacity-70"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  isLogin ? 'Initialize System' : 'Create Neural Account'
                )}
              </button>

              <button 
                type="button"
                onClick={handleGuestAccess}
                className="w-full py-5 bg-white border-2 border-slate-100 text-slate-600 rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs hover:bg-slate-50 hover:border-slate-200 transition-all flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Continue as Guest
              </button>
            </div>
          </form>

          <div className="mt-12 pt-10 border-t border-slate-100 text-center">
            <p className="text-slate-400 font-bold text-sm">
              {isLogin ? "New to the ecosystem?" : "Already part of the network?"}
              <button 
                onClick={() => {
                  setIsLogin(!isLogin);
                  setNotification(null);
                }}
                className="ml-2 text-indigo-600 font-black hover:underline"
              >
                {isLogin ? 'Register Identity' : 'Initialize Login'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
