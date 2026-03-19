
import React, { useState, useEffect } from 'react';
import { AppView, User } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './features/Dashboard';
import CVBuilder from './features/CVBuilder';
import Consultant from './features/Consultant';
import Learning from './features/Learning';
import Writer from './features/Writer';
import AdminPanel from './features/AdminPanel';
import Auth from './features/Auth';
import { supabase } from './services/supabase';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser({
          name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
          avatar: session.user.user_metadata.avatar_url
        });
        setIsAuthenticated(true);
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser({
          name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
          avatar: session.user.user_metadata.avatar_url
        });
        setIsAuthenticated(true);
      } else if (!user || user.email !== 'guest@auramind.ai') {
        setUser(null);
        setIsAuthenticated(false);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => {});
    setUser(null);
    setIsAuthenticated(false);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleLogin = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleNavigateWithPrompt = (view: AppView, prompt?: string) => {
    if (prompt) {
      setPendingPrompt(prompt);
    }
    setCurrentView(view);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  const renderView = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return <Dashboard onViewChange={handleNavigateWithPrompt} user={user!} />;
      case AppView.CV_BUILDER:
        return <CVBuilder />;
      case AppView.CONSULTANT:
        return <Consultant initialPrompt={pendingPrompt} onPromptHandled={() => setPendingPrompt(null)} />;
      case AppView.LEARNING:
        return <Learning />;
      case AppView.WRITER:
        return <Writer />;
      case AppView.ADMIN_PANEL:
        return <AdminPanel />;
      default:
        return <Dashboard onViewChange={handleNavigateWithPrompt} user={user!} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar currentView={currentView} onViewChange={setCurrentView} isAdmin={user?.email === 'admin@auramind.ai'} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header user={user!} onLogout={handleLogout} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {renderView()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
