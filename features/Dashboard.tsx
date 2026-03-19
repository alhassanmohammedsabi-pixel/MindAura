
import React, { useState } from 'react';
import { AppView, User } from '../types';

interface DashboardProps {
  onViewChange: (view: AppView, prompt?: string) => void;
  user: User;
}

const Dashboard: React.FC<DashboardProps> = ({ onViewChange, user }) => {
  const [quickProblem, setQuickProblem] = useState('');

  const stats = [
    { label: 'CVs Generated', value: '4', icon: '📄' },
    { label: 'Advisor Sessions', value: '12', icon: '🧠' },
    { label: 'Learning Goals', value: '85%', icon: '🚀' },
    { label: 'Documents Saved', value: '23', icon: '📂' },
  ];

  const handleQuickSolve = () => {
    if (!quickProblem.trim()) return;
    onViewChange(AppView.CONSULTANT, quickProblem);
    setQuickProblem('');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl p-8 text-white shadow-xl overflow-hidden relative">
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">Welcome back, {user.name}!</h2>
          <p className="text-indigo-100 opacity-90 max-w-xl">
            AuraMind is ready to assist you today. Build your perfect professional presence or resolve complex life challenges with our expert AI.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <button 
              onClick={() => onViewChange(AppView.CV_BUILDER)}
              className="px-6 py-3 bg-white text-indigo-600 rounded-xl font-semibold shadow-lg hover:bg-slate-50 transition-all flex items-center"
            >
              <span className="mr-2">✨</span> Build New CV
            </button>
            <button 
              onClick={() => onViewChange(AppView.CONSULTANT)}
              className="px-6 py-3 bg-indigo-500 text-white border border-indigo-400 rounded-xl font-semibold hover:bg-indigo-400 transition-all flex items-center"
            >
              <span className="mr-2">💡</span> Ask Advisor
            </button>
          </div>
        </div>
        <div className="absolute top-0 right-0 p-8 hidden lg:block opacity-20">
          <svg className="w-64 h-64" viewBox="0 0 200 200" fill="currentColor"><path d="M41.3,-65.3C53.7,-58.4,64.1,-47.5,70.8,-34.8C77.5,-22.1,80.5,-7.6,78.2,6.1C75.9,19.7,68.4,32.4,59.3,44.4C50.2,56.4,39.6,67.6,26.6,72.7C13.6,77.7,-1.8,76.7,-16.9,72.6C-32,68.5,-46.8,61.4,-57.8,50.4C-68.8,39.4,-76,24.6,-78.3,8.9C-80.6,-6.8,-78,-23.5,-70.5,-37.8C-63.1,-52.1,-50.8,-64.1,-37.1,-70.3C-23.4,-76.5,-8.3,-76.9,3.7,-83.4C15.8,-89.9,28.9,-72.3,41.3,-65.3Z" transform="translate(100 100)" /></svg>
        </div>
      </div>

      <section className="bg-white p-8 rounded-3xl border border-indigo-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5">
           <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
        </div>
        <div className="max-w-3xl">
          <h3 className="text-xl font-bold text-slate-800 mb-2">What problem are you solving today?</h3>
          <p className="text-slate-500 mb-6 text-sm">Enter your challenge below and our AI Advisor will generate a comprehensive multi-modal solution.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input 
              type="text" 
              value={quickProblem}
              onChange={(e) => setQuickProblem(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleQuickSolve()}
              placeholder="e.g. How do I balance career growth with family time?"
              className="flex-1 px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 font-medium"
            />
            <button 
              onClick={handleQuickSolve}
              className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Solve with AI</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className="text-3xl mb-4">{stat.icon}</div>
            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold text-slate-800">Recent Projects</h3>
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 border-b border-slate-50 last:border-0 flex items-center justify-between hover:bg-slate-50 cursor-pointer">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                    {i === 1 ? '📄' : i === 2 ? '🧠' : '📊'}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">
                      {i === 1 ? 'Senior Product Designer CV' : i === 2 ? 'Business Strategy Session' : 'Quarterly Growth Report'}
                    </p>
                    <p className="text-xs text-slate-400">Modified 2 hours ago</p>
                  </div>
                </div>
                <button className="text-slate-400 hover:text-indigo-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-bold text-slate-800">Learning Progress</h3>
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <div className="flex justify-between items-end mb-4">
              <div>
                <p className="text-slate-500 text-sm">Weekly Goal</p>
                <p className="text-2xl font-bold text-slate-800">12/15 Steps</p>
              </div>
              <div className="text-indigo-600 font-bold">80%</div>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-[80%]"></div>
            </div>
            <p className="text-xs text-slate-400 mt-4">Keep going! You are almost at your professional development target for this week.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
