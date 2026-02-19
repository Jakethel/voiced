import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Home } from './views/Home';
import { Dictionary } from './views/Dictionary';
import { Snippets } from './views/Snippets';
import { Styles } from './views/Styles';
import { Metrics } from './views/Metrics';
import { Settings } from './views/Settings';
import { Onboarding } from './views/Onboarding';
import { Overlay } from './views/Overlay';
import { AppProvider } from './context/AppContext';

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if user has completed onboarding
    const checkOnboarding = async () => {
      try {
        if (!window.voiced) {
          setError('window.voiced API not available');
          return;
        }
        const settings = await window.voiced.getSettings();
        const apiStatus = await window.voiced.getApiKeyStatus('whisper-api');
        setIsOnboarded(apiStatus.hasKey);
      } catch (err) {
        console.error('Onboarding check failed:', err);
        setError(String(err));
        setIsOnboarded(false); // Fallback to show onboarding
      }
    };
    
    checkOnboarding();

    // Listen for navigation events from main process
    window.voiced?.on('navigate', (path: string) => {
      navigate(path);
    });
  }, [navigate]);

  // Show error if something went wrong
  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-white p-8">
        <div className="text-red-600 text-center">
          <h1 className="text-xl font-bold mb-2">Error</h1>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  // Show overlay if on overlay route
  if (location.pathname === '/overlay') {
    return <Overlay />;
  }

  // Loading state
  if (isOnboarded === null) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show onboarding if not completed
  if (!isOnboarded) {
    return (
      <AppProvider>
        <Onboarding onComplete={() => setIsOnboarded(true)} />
      </AppProvider>
    );
  }

  return (
    <AppProvider>
      <div className="h-screen flex bg-gray-50 dark:bg-gray-900">
        {/* Draggable title bar area */}
        <div className="fixed top-0 left-0 right-0 h-8 drag-region z-50" />
        
        {/* Sidebar */}
        <Sidebar />
        
        {/* Main content */}
        <main className="flex-1 ml-64 pt-8 overflow-auto">
          <div className="p-6">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/dictionary" element={<Dictionary />} />
              <Route path="/snippets" element={<Snippets />} />
              <Route path="/styles" element={<Styles />} />
              <Route path="/metrics" element={<Metrics />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </div>
        </main>
      </div>
    </AppProvider>
  );
}

export default App;
