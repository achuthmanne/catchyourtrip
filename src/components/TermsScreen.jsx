import SharpArrow from './SharpArrow';
import './PrivacyPolicyScreen.css';

function TermsScreen({ onBackHome, onOpenPrivacy }) {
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
              Terms &amp; <span className="privacy-title-accent">Conditions</span>
            </h1>
            <p className="privacy-updated">
              Effective Date: December 24, 2026 · Last Updated: December 24, 2026
            </p>
            <p className="privacy-lead">
              Welcome to <strong>catch your ticket</strong>. By browsing,
              listing, contacting a user, or completing any transaction after
              connecting through the Platform, both{' '}
              <strong>Sellers (Hosts)</strong> and{' '}
              <strong>Buyers / Travelers (Seekers)</strong> agree to follow these
              Terms &amp; Conditions, our community transparency rules, and all
              applicable Indian laws.
            </p>
          </div>

          <section className="privacy-section">
            <h2>1. Free Peer-to-Peer Board &amp; Zero Payment Liability</h2>
            <p>
              <strong>catch your ticket</strong> is strictly a free
              peer-to-peer discovery bulletin board. We do{' '}
              <strong>not</strong> sell tickets, issue primary bookings, process
              UPI/card payments, hold escrow funds, collect commissions, or
              guarantee the authenticity of any listing. All negotiations,
              verification of PNR/M-ticket/QR/redeem codes, and money transfers
              occur strictly directly between Hosts and Seekers at their own
              discretion and risk.
            </p>
          </section>

          <section className="privacy-section">
            <h2>2. Indian Railways Act Compliance (Train Listings)</h2>
            <ul className="privacy-list">
              <li>
                <strong>Section 143 Notice:</strong> Under the Indian Railways
                Act, 1989 (including Section 143) and IRCTC rules, unauthorized
                commercial reselling, black-marketing, or profiteering on
                reserved railway tickets is strictly illegal.
              </li>
              <li>
                <strong>Permitted Use Only:</strong> Train listings may only be
                used for genuine spare-seat/berth coordination among travelers,
                co-passenger berth swaps, or passenger name transfers strictly
                permitted under official Railway/IRCTC rules (such as eligible
                family/blood-relative transfers at reservation counters) at or
                below printed face value.
              </li>
              <li>
                <strong>Account Limit &amp; Sole Responsibility:</strong> Each
                account is capped at a maximum of{' '}
                <strong>3 active train tickets</strong>. Hosts bear sole legal
                responsibility for complying with Indian Railways and IRCTC
                regulations.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>3. Honest Pricing &amp; Anti-Fake-Discount Rules</h2>
            <ul className="privacy-list">
              <li>
                <strong>No Price Inflation:</strong> When entering an optional{' '}
                <em>original price</em> (or voucher value), Hosts must provide the
                true printed/face value. Entering a falsely inflated original
                price solely to display a misleading discount badge is strictly
                prohibited.
              </li>
              <li>
                <strong>No Overpricing:</strong> Selling price must not exceed
                the original fare/value when provided. Overpriced or misleading
                listings may be flagged immediately by Seekers.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>4. Community Flagging, Warning Alerts &amp; Auto-Hide Rules</h2>
            <ul className="privacy-list">
              <li>
                <strong>Transparent Feedback:</strong> Signed-in Seekers can
                mark listings as <em>Helpful (Like)</em> or report issues via{' '}
                <em>Dislike / Flag</em> (wrong ticket details, high/unfair
                price, already sold/no reply, or suspected scam).
              </li>
              <li>
                <strong>Automated Threshold Moderation:</strong> Listings whose
                net community flags exceed helpful likes trigger automatic
                enforcement — <strong>3 or more net flags</strong> send an
                official warning email to the Host, and{' '}
                <strong>5 or more net flags</strong> (or{' '}
                <strong>3 or more suspected-scam reports</strong>) automatically
                hide the listing from public search results.
              </li>
              <li>
                <strong>Keep Availability Updated:</strong> Hosts must promptly
                mark listings <em>On Hold</em> or <em>Sold</em> (or delete them)
                in <em>My Tickets</em> once no longer available.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>5. Category Rules (Buses, Cabs, Movies, Events, Hotels &amp; Vouchers)</h2>
            <ul className="privacy-list">
              <li>
                Hosts must verify carrier, theatre, event organizer, hotel, or
                brand redemption transfer terms before posting.
              </li>
              <li>
                In the <strong>Vouchers</strong> category, only genuine unused
                gift cards, discount coupons, travel/lounge passes, or official
                game top-up/redeem codes may be posted. Selling personal gaming
                accounts/IDs, pirated keys, or already-redeemed codes is banned.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>6. Seeker (Buyer &amp; Traveler) Terms &amp; Pre-Payment Verification</h2>
            <ul className="privacy-list">
              <li>
                <strong>Verify Everything Before Paying:</strong> Seekers must
                independently verify all booking details <strong>before</strong>{' '}
                sending any advance money or UPI transfer — including validity and
                expiry dates, travel/show dates, PNR or live booking status, seat
                or room allocation, and exact venue/route details.
              </li>
              <li>
                <strong>Category-Specific Buyer Checks:</strong>
                {' '}For <strong>Trains</strong> and <strong>Buses</strong>,
                verify PNR/ticket status and applicable IRCTC/carrier passenger
                transfer &amp; ID rules before boarding. For <strong>Cabs</strong>,
                confirm pickup point and driver/vehicle details (prefer paying at
                pickup). For <strong>Movies &amp; Events</strong>, use official
                app transfers or in-person QR/wristband handover before paying.
                For <strong>Hotels</strong>, call the property directly to confirm
                booking validity and guest-name transfer rules. For{' '}
                <strong>Vouchers &amp; Redeem Codes</strong>, check expiry dates,
                minimum spend/terms, and verify redemption cleanly before final
                payment.
              </li>
              <li>
                <strong>Zero Platform Responsibility on Deals &amp; Money:</strong>{' '}
                <strong>catch your ticket</strong> is strictly a discovery
                bulletin board and has <strong>no connection</strong> to
                payments, refunds, ticket authenticity, or delivery between a
                Seeker and Host. Paying any money is strictly at the
                Seeker&apos;s own discretion and risk — pay only after verifying
                to your full satisfaction.
              </li>
              <li>
                <strong>Respectful &amp; Honest Seeker Conduct:</strong> Use{' '}
                <em>Helpful (Like)</em> and <em>Flag / Dislike</em> honestly
                based on genuine experience. Do not file false scam reports or
                spam/harass any Host&apos;s WhatsApp number for unrelated messages.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>7. Verified Seller Badge</h2>
            <p>
              The <em>verified seller</em> stamp confirms that a Host verified
              ownership of their listed <code>+91</code> WhatsApp number via an
              automated verification check. It confirms phone ownership only and
              does not constitute an endorsement, financial guarantee, or carrier
              verification — Seekers must still verify every booking independently
              before making any payment.
            </p>
          </section>

          <section className="privacy-section">
            <h2>8. Limitation of Liability &amp; Grievance Contact</h2>
            <p>
              To the fullest extent permitted by applicable law,{' '}
              <strong>catch your ticket</strong> disclaims all liability for any
              financial loss, advance-payment fraud, denied boarding/entry, code
              redemption failure, or dispute between users. To report abuse,
              scams, or request takedowns, write to{' '}
              <a
                href="mailto:support@catchyourticket.in"
                className="privacy-link"
              >
                support@catchyourticket.in
              </a>{' '}
              or{' '}
              <a
                href="mailto:privacy@catchyourticket.in"
                className="privacy-link"
              >
                privacy@catchyourticket.in
              </a>
              . See also our{' '}
              <a
                href="/privacy"
                className="privacy-link"
                onClick={(event) => {
                  if (onOpenPrivacy) {
                    event.preventDefault();
                    onOpenPrivacy();
                  }
                }}
              >
                Privacy Policy
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

export default TermsScreen;
