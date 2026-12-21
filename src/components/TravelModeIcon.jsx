import { BusFront, Globe, Plane, TrainFront } from 'lucide-react';

export function TravelModeIllustration({ mode, active = false, className = '' }) {
  const accent = active ? '#ef233c' : '#d4d4d8';
  const stroke = '#0a0a0a';

  if (mode === 'all') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8.5 34.5L18.5 39.5L41 28.25L31 23.25Z"
          fill="#e4e4e7"
        />
        <path
          d="M11 21L29 12L39 17V24L21 33L11 28V21Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M9 24L27 15L37 20V28.5L19 37.5L9 32.5V24Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path
          d="M28.5 19.25L36.2 23.1V27.9L28.5 31.75V19.25Z"
          fill={accent}
        />
        <path
          d="M28.5 19.25V31.75"
          stroke={stroke}
          strokeWidth="1.3"
          strokeDasharray="2 2"
          strokeLinecap="round"
        />
        <path
          d="M13.5 26.5L22.5 22M13.5 30L19 27.25"
          stroke={stroke}
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (mode === 'train') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 38.5L15 42L41 29L34 25.5Z"
          fill="#e4e4e7"
        />
        <path
          d="M7 40.5L41.5 23.25"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M13 43.5L43 28.5"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M10 31.5C8.8 30 9.4 27.4 11.4 25.4L16 21.4L35 11.9C37.4 10.7 40 11.9 40 14.5V22L17 33.5C14 35 11.2 33 10 31.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 29.8L39.2 18.45V21.7L17 32.8L12.2 31.6L16.5 29.8Z"
          fill={accent}
        />
        <path
          d="M16.5 29.8L39.2 18.45M17 32.8L39.2 21.7"
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M11.6 26.6L16.8 22.6L20.5 24.4L15.2 28.4L11.6 26.6Z"
          fill="#0a0a0a"
        />
        <path
          d="M22.5 21.4L26.2 19.55V22.45L22.5 24.3V21.4ZM28.5 18.4L32.2 16.55V19.45L28.5 21.3V18.4ZM34.5 15.4L37.8 13.75V16.65L34.5 18.3V15.4Z"
          fill="#0a0a0a"
        />
        <path
          d="M17.5 22.2L37 12.45"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (mode === 'bus') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8.5 35.5L18.5 40.5L41 29.25L31 24.25Z"
          fill="#e4e4e7"
        />
        <path
          d="M9 20L29 10L39 15V27L19 37L9 32V20Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path
          d="M20 31.4L38.2 22.3V25.9L20 35V31.4Z"
          fill={accent}
        />
        <path
          d="M9 20L19 25L39 15M19 25V37"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 22.5L17.2 25.6V30.4L11 27.3V22.5Z"
          fill="#0a0a0a"
        />
        <path
          d="M21.2 25.6L25.4 23.5V27.2L21.2 29.3V25.6ZM27.2 22.6L31.4 20.5V24.2L27.2 26.3V22.6ZM33.2 19.6L37 17.7V21.4L33.2 23.3V19.6Z"
          fill="#0a0a0a"
        />
        <ellipse
          cx="24.2"
          cy="34.7"
          rx="2.3"
          ry="3.1"
          transform="rotate(-12 24.2 34.7)"
          fill="#0a0a0a"
        />
        <circle cx="24.2" cy="34.7" r="0.85" fill="#ffffff" />
        <ellipse
          cx="34.5"
          cy="29.55"
          rx="2.3"
          ry="3.1"
          transform="rotate(-12 34.5 29.55)"
          fill="#0a0a0a"
        />
        <circle cx="34.5" cy="29.55" r="0.85" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg
      className={className}
      width="44"
      height="44"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.5 39.5L14 36.25M11.5 41.5L17 38.75"
        stroke="#d4d4d8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M21 22.5L14.5 11.5L18.5 9.8L28.5 19.2"
        fill="#ffffff"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 26.5L8 17.5L12 16L17 24.2Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 29.5C9.2 28.4 9.7 26.4 11.6 25.3L33.8 12.6C36.9 10.8 39.9 11 40.5 12.6C41.1 14.2 38.6 16.5 35.5 18.3L13.3 31C12.1 31.6 11.2 30.5 10.5 29.5Z"
        fill="#ffffff"
        stroke={stroke}
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M34.2 13.7L37.4 12.4L36.3 15L33.7 15.5L34.2 13.7Z"
        fill="#0a0a0a"
      />
      <path
        d="M24.2 22.8L31.2 35.8L34.8 33.7L29.5 20.2"
        fill="#ffffff"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M28.2 28.8L31.2 35.8L34.8 33.7L32.2 27.1L28.2 28.8Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 29L15 35L17.5 33.5L14.8 27.8"
        fill="#ffffff"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TravelModeIcon({ mode, className = '', size = 17, strokeWidth = 1.75 }) {
  if (mode === 'train') {
    return (
      <TrainFront
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'bus') {
    return (
      <BusFront
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'flight') {
    return (
      <Plane
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  return (
    <Globe
      className={className}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
    />
  );
}

export default TravelModeIcon;
