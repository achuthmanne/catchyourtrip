import { useEffect, useState } from 'react';
import SplashScreen from './components/SplashScreen';
import RoleSelectScreen from './components/RoleSelectScreen';
import HostAuthScreen from './components/HostAuthScreen';
import TicketHostScreen from './components/TicketHostScreen';
import TicketSeekerScreen from './components/TicketSeekerScreen';
import { clearLegacyLocalStorage } from './data/authStore';

function App() {
  const [screen, setScreen] = useState('splash');
  const [currentUser, setCurrentUser] = useState(null);
  const [authTarget, setAuthTarget] = useState('host');
  const [seekerInitialTab, setSeekerInitialTab] = useState('browse');
  const [urgentDraft, setUrgentDraft] = useState(null);

  useEffect(() => {
    clearLegacyLocalStorage();
  }, []);

  const handleSelectRole = (role) => {
    if (role === 'host') {
      setUrgentDraft(null);
      setAuthTarget('host');
      setScreen(currentUser ? 'host' : 'host-auth');
      return;
    }
    if (role === 'seeker') {
      setUrgentDraft(null);
      setSeekerInitialTab('browse');
      setScreen('seeker');
    }
  };

  const handleAuthenticated = (user) => {
    setCurrentUser(user);
    if (authTarget === 'seeker') {
      setSeekerInitialTab('requests');
      setScreen('seeker');
      return;
    }
    setScreen('host');
  };

  const handleRequestSeekerSignIn = (draft = null) => {
    if (draft) setUrgentDraft(draft);
    setAuthTarget('seeker');
    setSeekerInitialTab('requests');
    setScreen('host-auth');
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setScreen((prev) => (prev === 'host' ? 'host-auth' : prev));
  };

  if (screen === 'seeker') {
    return (
      <TicketSeekerScreen
        currentUser={currentUser}
        initialTab={seekerInitialTab}
        urgentDraft={urgentDraft}
        onRequestSignIn={handleRequestSeekerSignIn}
        onSignOut={handleSignOut}
        onSwitchPath={() => setScreen('role')}
        onBackHome={() => setScreen('splash')}
      />
    );
  }

  if (screen === 'host-auth') {
    return (
      <HostAuthScreen
        purpose={authTarget}
        onBackHome={() => setScreen('splash')}
        onSwitchPath={() => setScreen('role')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (screen === 'host') {
    return (
      <TicketHostScreen
        currentUser={currentUser}
        onSignOut={handleSignOut}
        onSwitchPath={() => setScreen('role')}
        onBackHome={() => setScreen('splash')}
      />
    );
  }

  if (screen === 'role') {
    return (
      <RoleSelectScreen
        onBack={() => setScreen('splash')}
        onSelectRole={handleSelectRole}
      />
    );
  }

  return <SplashScreen onGetStarted={() => setScreen('role')} />;
}

export default App;
