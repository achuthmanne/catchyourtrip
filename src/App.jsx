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

function getInitialPathState() {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/privacy') {
    return { screen: 'privacy', hostTab: 'host' };
  }
  if (path === '/my-tickets') {
    return { screen: 'host', hostTab: 'my-tickets' };
  }
  return { screen: 'splash', hostTab: 'host' };
}

function App() {
  const [initialPath] = useState(() => getInitialPathState());
  const [screen, setScreen] = useState(initialPath.screen);
  const [hostInitialTab, setHostInitialTab] = useState(initialPath.hostTab);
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
      if (pendingScreen === 'host' || pendingScreen === 'seeker') {
        if (window.location.search || window.location.hash) {
          window.history.replaceState({}, '', '/');
        }
        setScreen(pendingScreen);
      }
    };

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
      setHostInitialTab('host');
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
          onAuthenticated={setCurrentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => setScreen('role')}
          onBackHome={() => setScreen('splash')}
        />
      ) : screen === 'host' ? (
        <TicketHostScreen
          currentUser={currentUser}
          initialTab={hostInitialTab}
          onAuthenticated={setCurrentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => {
            if (window.location.pathname !== '/') {
              window.history.replaceState({}, '', '/');
            }
            setScreen('role');
          }}
          onBackHome={() => {
            if (window.location.pathname !== '/') {
              window.history.replaceState({}, '', '/');
            }
            setScreen('splash');
          }}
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
