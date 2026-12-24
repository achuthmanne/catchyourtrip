import React from 'react';
import './VerifiedSellerBadge.css';

/**
 * Crisp geometric ticket-seal icon matching SharpArrow miter styling.
 */
export function VerifiedSealMark({ size = 13 }) {
  return (
    <svg
      className="vs-badge-mark"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      {/* Chamfered octagon / ticket-stamp seal */}
      <path
        d="M5 1.25H11L14.75 5V11L11 14.75H5L1.25 11V5L5 1.25Z"
        className="vs-badge-seal-bg"
      />
      {/* Sharp corner-notched accent border */}
      <path
        d="M5 1.25H11L14.75 5V11L11 14.75H5L1.25 11V5L5 1.25Z"
        className="vs-badge-seal-ring"
        strokeWidth="1.2"
        strokeLinejoin="miter"
      />
      {/* Sharp miter checkmark */}
      <path
        d="M4.8 8.2L7 10.4L11.4 5.7"
        className="vs-badge-check"
        strokeWidth="1.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

/**
 * Unique Verified Seller badge for catch your ticket.
 * Shown only when the ticket's WhatsApp number is verified.
 * @param {object} props
 * @param {'stamp'|'inline'|'pill'} [props.variant='stamp']
 * @param {string} [props.label='verified seller']
 * @param {string} [props.className='']
 */
export default function VerifiedSellerBadge({
  variant = 'stamp',
  label = 'verified seller',
  className = '',
}) {
  return (
    <span
      className={`vs-badge vs-badge--${variant} ${className}`.trim()}
      title="verified WhatsApp number"
      aria-label={label}
    >
      <VerifiedSealMark size={variant === 'inline' ? 12 : 13} />
      <span className="vs-badge-text">{label}</span>
    </span>
  );
}
