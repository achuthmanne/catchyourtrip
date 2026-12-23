import SharpArrow from './SharpArrow';
import './PrivacyPolicyScreen.css';

function PrivacyPolicyScreen({ onBackHome }) {
  return (
    <div className="privacy-screen">
      <header className="privacy-header">
        <button
          type="button"
          className="privacy-brand-btn"
          onClick={onBackHome}
          aria-label="Back to home"
        >
          <span className="privacy-brand-text">
            catch{' '}
            <span className="privacy-brand-accent">
              your
              <svg
                className="privacy-brand-arc"
                viewBox="0 0 120 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 10 Q58 2 118 7"
                  stroke="#ef233c"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            ticket
          </span>
        </button>

        <button
          type="button"
          className="privacy-back-btn"
          onClick={onBackHome}
        >
          <SharpArrow direction="left" className="privacy-back-arrow" />
          <span>Back to Home</span>
        </button>
      </header>

      <main className="privacy-main">
        <article className="privacy-card">
          <div className="privacy-doc-head">
            <h1 className="privacy-title">
              Privacy <span className="privacy-title-accent">Policy</span>
            </h1>
            <p className="privacy-updated">
              Effective Date: December 22, 2026 · Last Updated: December 23, 2026
            </p>
            <p className="privacy-lead">
              <strong>catch your ticket</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or
              &ldquo;the Platform&rdquo;) operates a peer-to-peer ticket and booking
              transfer discovery service across Trains, Buses, Cabs, Movies,
              Events, Hotels &amp; Villas, and Brand/Game Gift Vouchers. This Privacy Policy
              explains clearly how we collect, protect, use, and limit personal
              information for both <strong>Sellers (Hosts)</strong> and{' '}
              <strong>Seekers (Travelers &amp; Buyers)</strong>.
            </p>
          </div>

          <section className="privacy-section">
            <h2>1. Our Role &amp; Platform Scope</h2>
            <p>
              catch your ticket is strictly an independent discovery and direct
              connection platform. We help individuals who cannot use an
              existing booking connect with Seekers looking for matching
              routes, dates, or passes. We do not issue primary tickets, process
              online payments, hold escrow funds, or act as a travel carrier or
              event organizer.
            </p>
          </section>

          <section className="privacy-section">
            <h2>2. Information We Collect</h2>
            <ul className="privacy-list">
              <li>
                <strong>Seller (Host) Account Information:</strong> When you
                create a host account via Google Sign-In or Email &amp; Password
                to publish a listing, we collect your full name, email address,
                and (where provided by Google OAuth) your profile avatar to
                authenticate your account and prevent anonymous spam.
              </li>
              <li>
                <strong>Listing &amp; Contact Details:</strong> When posting a
                ticket, Sellers provide category, service or event name, origin,
                destination or venue, travel/show date and time, seat or class
                details, original and asking fare, optional notes, and a{' '}
                <code>+91</code> WhatsApp contact number so Seekers can inquire
                directly.
              </li>
              <li>
                <strong>Seeker (Traveler &amp; Buyer) Information:</strong>{' '}
                Seekers can search and browse all active public listings without
                signing in or creating an account. We do not collect payment
                card data, bank details, or personal login credentials from
                Seekers to view listings. When a Seeker clicks{' '}
                <em>Message on WhatsApp</em>, communication takes place directly
                on WhatsApp outside our servers.
              </li>
              <li>
                <strong>Essential Session &amp; Draft Storage:</strong> We use
                essential browser storage (such as <code>sessionStorage</code>)
                strictly to preserve authenticated sessions, OAuth redirects,
                and unsaved listing drafts during sign-in. We do not run
                third-party advertising trackers.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>3. How We Use Information</h2>
            <ul className="privacy-list">
              <li>
                To create, authenticate, and secure Host accounts (including
                password recovery links sent to your registered email).
              </li>
              <li>
                To display active, date-valid listings to Seekers based on route,
                category, and date filters.
              </li>
              <li>
                To enforce platform safety rules — including train ticket count
                limits, anti-scalping fare checks (selling price must not exceed
                original fare when provided), and abuse prevention.
              </li>
              <li>
                To send essential service or account security communications.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>4. Privacy Protections for Sellers &amp; Seekers</h2>
            <ul className="privacy-list">
              <li>
                <strong>Email Addresses Are Never Public:</strong> A Seller&apos;s
                email address is kept strictly private for authentication and
                account security and is never displayed on public ticket cards.
              </li>
              <li>
                <strong>Full Seller Control (Hold, Sold, Delete):</strong>{' '}
                Sellers can change a listing status to <em>On Hold</em> to pause
                inquiries, mark it <em>Sold</em>, or permanently delete it at
                any time from <em>My Tickets</em>.
              </li>
              <li>
                <strong>Automatic Expiry of Past Listings:</strong> Listings
                whose journey or event date has passed automatically expire and
                are removed from active search results so contact numbers do not
                remain exposed indefinitely.
              </li>
              <li>
                <strong>Zero Sale of Personal Data:</strong> We never sell,
                rent, broker, or share Seller or Seeker phone numbers, email
                addresses, or personal profiles with third-party marketers or
                data brokers.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>5. Infrastructure, Security &amp; Third-Party Services</h2>
            <p>
              All traffic on the Platform is encrypted in transit over HTTPS/TLS.
              Authentication and database operations are hosted via{' '}
              <strong>Supabase</strong>, OAuth sign-in is processed via{' '}
              <strong>Google OAuth 2.0</strong> (using only basic profile and
              email scopes), and web delivery is served on{' '}
              <strong>Vercel</strong>. Each provider processes data strictly to
              deliver core authentication, hosting, and storage functionality.
            </p>
          </section>

          <section className="privacy-section">
            <h2>6. User Safety Advisory</h2>
            <p>
              Because transfers happen directly peer-to-peer between Sellers and
              Seekers, we strongly encourage users to verify ticket/PNR details
              and identity directly before completing any transfer, avoid sharing
              sensitive banking OTPs or unrelated personal documents, and follow
              applicable carrier, railway, or venue transfer rules.
            </p>
          </section>

          <section className="privacy-section">
            <h2>7. Your Rights, Data Deletion &amp; Grievance Contact</h2>
            <p>
              You may access, update, or request permanent deletion of your
              Host account and all associated ticket data at any time. For
              privacy inquiries, takedown requests, or account deletion, please
              contact our Privacy &amp; Grievance Support at{' '}
              <a
                href="mailto:privacy@catchyourticket.in"
                className="privacy-link"
              >
                privacy@catchyourticket.in
              </a>
              . To report suspicious listings, unverified seller activity, or
              spam, write to{' '}
              <a
                href="mailto:support@catchyourticket.in"
                className="privacy-link"
              >
                support@catchyourticket.in
              </a>
              . Verified requests are processed promptly.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

export default PrivacyPolicyScreen;
