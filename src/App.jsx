import { useEffect, useState } from 'react';
import SplashScreen from './components/SplashScreen';
import RoleSelectScreen from './components/RoleSelectScreen';
import HostAuthScreen from './components/HostAuthScreen';
import TicketHostScreen from './components/TicketHostScreen';
import { clearLegacyLocalStorage } from './data/authStore';

function App() {
  const [screen, setScreen] = useState('splash');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    clearLegacyLocalStorage();
  }, []);

  const handleSelectRole = (role) => {
    if (role === 'host') {
      setScreen(currentUser ? 'host' : 'host-auth');
    }
  };

  const handleAuthenticated = (user) => {
    setCurrentUser(user);
    setScreen('host');
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setScreen('host-auth');
  };

  if (screen === 'host-auth') {
    return (
      <HostAuthScreen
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
