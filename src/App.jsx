import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import SplashScreen from './components/SplashScreen';
import RoleSelectScreen from './components/RoleSelectScreen';
import TicketHostScreen from './components/TicketHostScreen';
import TicketSeekerScreen from './components/TicketSeekerScreen';
import TicketDetailScreen from './components/TicketDetailScreen';
import PrivacyPolicyScreen from './components/PrivacyPolicyScreen';
import TermsScreen from './components/TermsScreen';
import NotFoundScreen from './components/NotFoundScreen';
import HostAuthModal from './components/HostAuthModal';

const AdminDashboardScreen = lazy(() =>
  import('./components/AdminDashboardScreen'),
);
import FeedbackWidget from './components/FeedbackWidget';
import { supabase } from './lib/supabaseClient';
import {
  clearLegacyLocalStorage,
  consumePendingOAuthScreen,
  signOutAccount,
  syncHostFromAuthUser,
} from './data/authStore';
import {
  applyDocumentSeo,
  buildRoutePath,
  getRouteSeoMeta,
  parseRoute,
} from './utils/router';
import { buildTicketSlug } from './utils/ticketSlug';

function resolvePendingRoute(pendingTarget) {
  if (!pendingTarget) return null;
  if (pendingTarget.startsWith('/')) {
    return parseRoute(pendingTarget);
  }
  if (pendingTarget === 'host') {
    return { screen: 'host', hostTab: 'host', mode: 'train', known: true };
  }
  if (pendingTarget === 'seeker') {
    return { screen: 'seeker', hostTab: 'host', mode: 'all', known: true };
  }
  return null;
}

function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);

  const navigate = useCallback((nextRoute, { replace = false } = {}) => {
    const targetRoute = {
      screen: nextRoute?.screen || 'splash',
      hostTab: nextRoute?.hostTab === 'my-tickets' ? 'my-tickets' : 'host',
      mode: nextRoute?.mode || 'train',
      ticketSlug: nextRoute?.ticketSlug || '',
      ticketId: nextRoute?.ticketId || '',
      known: true,
    };
    const nextPath = buildRoutePath(targetRoute);
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (currentFull !== nextPath) {
      window.history[replace ? 'replaceState' : 'pushState']({}, '', nextPath);
    }
    setRoute(targetRoute);
  }, []);

  useEffect(() => {
    if (route.screen !== 'ticket') {
      applyDocumentSeo(getRouteSeoMeta(route));
    }
  }, [route]);

  useEffect(() => {
    clearLegacyLocalStorage();

    const initialParsed = parseRoute(window.location.pathname);
    if (!initialParsed.known && !window.location.search && !window.location.hash) {
      window.history.replaceState({}, '', '/');
    }

    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);

    let mounted = true;

    const hydrateAuthUser = async (authUser) => {
      if (!authUser) return;
      const hostProfile = await syncHostFromAuthUser(authUser);
      if (!mounted || !hostProfile) return;
      setCurrentUser(hostProfile);

      const pendingTarget = consumePendingOAuthScreen();
      const pendingRoute = resolvePendingRoute(pendingTarget);
      if (pendingRoute) {
        navigate(pendingRoute, { replace: true });
      } else if (
        window.location.search.includes('code=') ||
        window.location.hash.includes('access_token=')
      ) {
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryOpen(true);
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }
      if (session?.user) {
        await hydrateAuthUser(session.user);
      }
      if (mounted) {
        setAuthReady(true);
      }
    });

    return () => {
      mounted = false;
      window.removeEventListener('popstate', handlePopState);
      subscription.unsubscribe();
    };
  }, [navigate]);

  const handleSelectRole = (role) => {
    if (role === 'host') {
      navigate({ screen: 'host', hostTab: 'host', mode: 'train' });
      return;
    }
    if (role === 'seeker') {
      navigate({ screen: 'seeker', mode: 'all' });
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setCurrentUser(null);
  };

  return (
    <>
      {route.screen === 'privacy' ? (
        <PrivacyPolicyScreen
          onBackHome={() => navigate({ screen: 'splash' })}
        />
      ) : route.screen === 'terms' ? (
        <TermsScreen
          onBackHome={() => navigate({ screen: 'splash' })}
          onOpenPrivacy={() => navigate({ screen: 'privacy' })}
        />
      ) : route.screen === 'admin' ? (
        !authReady ? (
          <div style={{ minHeight: '100vh', background: '#ffffff' }} />
        ) : currentUser?.role !== 'admin' ? (
          <NotFoundScreen onBackHome={() => navigate({ screen: 'splash' })} />
        ) : (
          <Suspense
            fallback={
              <div style={{ minHeight: '100vh', background: '#ffffff' }} />
            }
          >
            <AdminDashboardScreen
              currentUser={currentUser}
              onSignOut={handleSignOut}
              onBackHome={() => navigate({ screen: 'splash' })}
            />
          </Suspense>
        )
      ) : route.screen === 'ticket' ? (
        <TicketDetailScreen
          key={route.ticketId}
          ticketId={route.ticketId}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => navigate({ screen: 'role' })}
          onBackHome={() => navigate({ screen: 'splash' })}
          onBrowseMode={(mode) => navigate({ screen: 'seeker', mode })}
        />
      ) : route.screen === 'seeker' ? (
        <TicketSeekerScreen
          currentUser={currentUser}
          activeMode={route.mode}
          onModeChange={(nextMode) =>
            navigate({ screen: 'seeker', mode: nextMode }, { replace: true })
          }
          onOpenTicket={(ticket) =>
            navigate({
              screen: 'ticket',
              ticketSlug: buildTicketSlug(ticket),
              ticketId: ticket.id,
              mode: ticket.mode,
            })
          }
          onAuthenticated={setCurrentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => navigate({ screen: 'role' })}
          onBackHome={() => navigate({ screen: 'splash' })}
        />
      ) : route.screen === 'host' ? (
        <TicketHostScreen
          currentUser={currentUser}
          activeTab={route.hostTab}
          initialMode={route.mode}
          onTabChange={(nextTab, currentMode) =>
            navigate({
              screen: 'host',
              hostTab: nextTab,
              mode: currentMode,
            })
          }
          onModeChange={(nextMode) =>
            navigate(
              { screen: 'host', hostTab: 'host', mode: nextMode },
              { replace: true },
            )
          }
          onAuthenticated={setCurrentUser}
          onSignOut={handleSignOut}
          onSwitchPath={() => navigate({ screen: 'role' })}
          onBackHome={() => navigate({ screen: 'splash' })}
        />
      ) : route.screen === 'role' ? (
        <RoleSelectScreen
          onBack={() => navigate({ screen: 'splash' })}
          onSelectRole={handleSelectRole}
        />
      ) : (
        <SplashScreen
          onGetStarted={() => navigate({ screen: 'role' })}
          onOpenPrivacy={() => navigate({ screen: 'privacy' })}
          onOpenTerms={() => navigate({ screen: 'terms' })}
        />
      )}

      {route.screen !== 'splash' &&
      route.screen !== 'role' &&
      route.screen !== 'admin' ? (
        <FeedbackWidget currentUser={currentUser} route={route} />
      ) : null}

      <HostAuthModal
        open={passwordRecoveryOpen}
        intent="recovery"
        onClose={() => setPasswordRecoveryOpen(false)}
      />
    </>
  );
}

export default App;
