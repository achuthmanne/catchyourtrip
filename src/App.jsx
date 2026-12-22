import { useEffect, useState } from 'react';
import SplashScreen from './components/SplashScreen';
import RoleSelectScreen from './components/RoleSelectScreen';
import TicketHostScreen from './components/TicketHostScreen';
import TicketSeekerScreen from './components/TicketSeekerScreen';
import PrivacyPolicyScreen from './components/PrivacyPolicyScreen';
import HostAuthModal from './components/HostAuthModal';
import { supabase } from './lib/supabaseClient';
import {
  clearLegacyLocalStorage,
  consumePendingOAuthScreen,
  signOutAccount,
  syncHostFromAuthUser,
} from './data/authStore';

function App() {
  const [screen, setScreen] = useState(() =>
    window.location.pathname.replace(/\/+$/, '') === '/privacy'
      ? 'privacy'
      : 'splash',
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);

  useEffect(() => {
    clearLegacyLocalStorage();

    let mounted = true;

    const hydrateAuthUser = async (authUser) => {
      if (!authUser) return;
      const hostProfile = await syncHostFromAuthUser(authUser);
      if (!mounted || !hostProfile) return;
      setCurrentUser(hostProfile);
      const pendingScreen = consumePendingOAuthScreen();
      if (pendingScreen === 'host') {
        setScreen('host');
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        hydrateAuthUser(data.session.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryOpen(true);
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        return;
      }
      if (session?.user) {
        hydrateAuthUser(session.user);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSelectRole = (role) => {
    if (role === 'host') {
      setScreen('host');
      return;
    }
    if (role === 'seeker') {
      setScreen('seeker');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setCurrentUser(null);
  };

  return (
    <>
      {screen === 'privacy' ? (
        <PrivacyPolicyScreen
          onBackHome={() => {
            window.history.replaceState({}, '', '/');
            setScreen('splash');
          }}
        />
      ) : screen === 'seeker' ? (
        <TicketSeekerScreen
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => setScreen('role')}
          onBackHome={() => setScreen('splash')}
        />
      ) : screen === 'host' ? (
        <TicketHostScreen
          currentUser={currentUser}
          onAuthenticated={setCurrentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => setScreen('role')}
          onBackHome={() => setScreen('splash')}
        />
      ) : screen === 'role' ? (
        <RoleSelectScreen
          onBack={() => setScreen('splash')}
          onSelectRole={handleSelectRole}
        />
      ) : (
        <SplashScreen
          onGetStarted={() => setScreen('role')}
          onOpenPrivacy={() => {
            window.history.pushState({}, '', '/privacy');
            setScreen('privacy');
          }}
        />
      )}

      <HostAuthModal
        open={passwordRecoveryOpen}
        intent="recovery"
        onClose={() => setPasswordRecoveryOpen(false)}
      />
    </>
  );
}

export default App;
