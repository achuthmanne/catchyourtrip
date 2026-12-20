import { useEffect, useState } from 'react';
import AppNavbar from './AppNavbar';
import { loadHostTickets } from '../data/ticketsStore';
import './TicketHostScreen.css';

function TicketHostScreen({ currentUser, onSignOut, onSwitchPath, onBackHome }) {
  const [activeTab, setActiveTab] = useState('host');
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!currentUser?.id) return undefined;

    loadHostTickets(currentUser.id).then((rows) => {
      if (!cancelled) setTickets(rows);
    });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  return (
    <div className="host-screen">
      <AppNavbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ticketCount={tickets.length}
        currentUser={currentUser}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="host-main">
        <div className="host-page-head">
          {activeTab === 'host' && (
            <>
              <h1 className="host-title">
                host your <span className="host-title-accent">spare seat</span>
              </h1>
              <p className="host-subtitle">
                nav bar is live — ready to design the clean step-by-step ticket
                form right here next.
              </p>
            </>
          )}

          {activeTab === 'my-tickets' && (
            <>
              <h1 className="host-title">
                your <span className="host-title-accent">hosted tickets</span>
              </h1>
              <p className="host-subtitle">
                manage availability or mark tickets sold in one tap.
              </p>
            </>
          )}

          {activeTab === 'plan-trip' && (
            <>
              <h1 className="host-title">
                plan a <span className="host-title-accent">trip club</span>
              </h1>
              <p className="host-subtitle">
                shared student holiday squads & budget planner — coming next.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default TicketHostScreen;
