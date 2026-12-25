import {
  Building2,
  BusFront,
  CarFront,
  Clapperboard,
  Globe,
  Sparkles,
  TicketPercent,
  TrainFront,
} from 'lucide-react';

export function TravelModeIllustration({ mode, active = false, className = '' }) {
  const accent = active ? '#ef233c' : '#d4d4d8';
  const stroke = '#0a0a0a';

  if (mode === 'all') {
    return (
      <svg
        className={className}
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <path d="M9 36.5L18.5 41.2L39.5 30.7L30 26Z" fill="#e4e4e7" />
        {/* Back fanned card */}
        <path
          d="M14.5 14L31.5 5.8L37.5 8.8V16.5L20.5 24.7L14.5 21.7V14Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Middle stacked card */}
        <path
          d="M11.5 19L30.5 9.8L37.5 13.3V22.5L18.5 31.7L11.5 28.2V19Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Front hero isometric ticket deck card */}
        <path
          d="M8.5 24L31.5 12.8L39.5 16.8V28L16.5 39.2L8.5 35.2V24Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Hero highlight stub panel */}
        <path
          d="M25.2 15.9L31.5 12.8L39.5 16.8V28L32.8 31.3L25.2 27.5V15.9Z"
          fill={accent}
        />
        {/* Left thickness bevel & edge stroke */}
        <path
          d="M8.5 24L16.5 28V39.2M16.5 28L39.5 16.8"
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Perforated tear divider */}
        <path
          d="M25.2 23.7V34.9"
          stroke={stroke}
          strokeWidth="1.25"
          strokeDasharray="1.8 1.8"
          strokeLinecap="round"
        />
        {/* Crisp mini lines inside front card */}
        <path
          d="M11 29.3L14.4 31M11 32.1L13.5 33.4"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Check / star dot inside accent stub */}
        <circle cx="33.2" cy="24.6" r="1.4" fill={active ? '#ffffff' : stroke} />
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
        <path d="M8 38.5L15 42L41 29L34 25.5Z" fill="#e4e4e7" />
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
        <path d="M8.5 35.5L18.5 40.5L41 29.25L31 24.25Z" fill="#e4e4e7" />
        <path
          d="M9 20L29 10L39 15V27L19 37L9 32V20Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path d="M20 31.4L38.2 22.3V25.9L20 35V31.4Z" fill={accent} />
        <path
          d="M9 20L19 25L39 15M19 25V37"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M11 22.5L17.2 25.6V30.4L11 27.3V22.5Z" fill="#0a0a0a" />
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

  if (mode === 'cab') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Isometric ground shadow */}
        <path d="M8 35.2L17.5 39.8L41.5 27.8L32 23.2Z" fill="#e4e4e7" />
        {/* Main sedan cab body in 3/4 isometric perspective */}
        <path
          d="M8.5 28.8L12.8 24.4L18.2 17.6L31 11.4L36.8 14.2L39.8 19.8V24.6L18.2 35.4L8.5 30.6V28.8Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Flush roof taxi sign */}
        <path
          d="M22.2 14.2L26.2 12.2L28.8 13.5L24.8 15.5Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Red lower accent band along side */}
        <path d="M18.2 31L39.1 20.55V23.9L18.2 34.4V31Z" fill={accent} />
        {/* Body beltline & front grille edge */}
        <path
          d="M8.5 28.8L18.2 33.6L39.8 22.8M12.8 24.4L18.2 27L39.8 16.2"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Windshield */}
        <path
          d="M14.8 23.4L18.8 18.4L24.2 21L20 26L14.8 23.4Z"
          fill="#0a0a0a"
        />
        {/* Side windows */}
        <path
          d="M22 25.4L27.2 22.8V25.8L22 28.4V25.4ZM29 21.9L34.2 19.3V22.3L29 24.9V21.9Z"
          fill="#0a0a0a"
        />
        {/* Front & rear wheels */}
        <ellipse
          cx="23.4"
          cy="33"
          rx="2.35"
          ry="3.1"
          transform="rotate(-12 23.4 33)"
          fill="#0a0a0a"
        />
        <circle cx="23.4" cy="33" r="0.85" fill="#ffffff" />
        <ellipse
          cx="34.8"
          cy="27.3"
          rx="2.35"
          ry="3.1"
          transform="rotate(-12 34.8 27.3)"
          fill="#0a0a0a"
        />
        <circle cx="34.8" cy="27.3" r="0.85" fill="#ffffff" />
      </svg>
    );
  }

  if (mode === 'movie') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <path d="M10 36.5L17 40L39.5 28.75L32.5 25.25Z" fill="#e4e4e7" />
        {/* Clapperboard main slate */}
        <path
          d="M11 22.5L32 12L37 14.5V28.5L16 39L11 36.5V22.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Left thickness & slate top bar */}
        <path
          d="M11 22.5L16 25V39M16 25L37 14.5"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Hinged open top clapper arm */}
        <path
          d="M11 22.5L9.5 18.2L31 7.6L34.2 9.4L35.2 13L16 22.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Clapper stripes */}
        <path
          d="M15.2 15.4L18.4 13.8L19.8 18L16.6 19.6L15.2 15.4ZM22.8 11.6L26 10L27.4 14.2L24.2 15.8L22.8 11.6Z"
          fill={accent}
        />
        {/* Play icon inside slate */}
        <path
          d="M23 24.4L29.2 26L23 31.4V24.4Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (mode === 'event') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <path d="M12 37.5L19 41L36 32.5L29 29Z" fill="#e4e4e7" />
        {/* Lanyard loop & metal clip */}
        <path
          d="M21 7.5C21 6.2 25 6.2 25 7.5V12.5"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x="21.4"
          y="11"
          width="3.4"
          height="3.6"
          rx="1"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.35"
        />
        {/* Standing upright VIP Event / Gaming Pass card */}
        <path
          d="M13 17.5L29.5 9.5L35 12.2V31.5L18.5 39.5L13 36.8V17.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Spine & top bevel */}
        <path
          d="M13 17.5L18.5 20.2V39.5M18.5 20.2L35 12.2"
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Red VIP top header strip */}
        <path d="M20.2 21.4L33.2 15.1V19L20.2 25.3V21.4Z" fill={accent} />
        {/* Bold center event star */}
        <path
          d="M26.8 24.4L27.9 26.8L30.5 26.5L28.5 28.4L29.2 31L26.8 29.5L24.4 31L25.1 28.4L23.1 26.5L25.7 26.8Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* Subtle spark dots */}
        <circle cx="11.5" cy="12" r="1.35" fill={accent} />
        <path
          d="M38.5 15V18M37 16.5H40"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (mode === 'hotel') {
    return (
      <svg
        className={className}
        width="44"
        height="44"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <path d="M8 34.5L18.5 39.8L41 28.5L30.5 23.2Z" fill="#e4e4e7" />
        {/* Secondary right wing with proper closed isometric roof */}
        <path
          d="M27 17.5L33 14.5L39 17.5V29.5L33 32.5L27 29.5V17.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M27 17.5L33 20.5L39 17.5M33 20.5V32.5"
          stroke={stroke}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Windows on right wing */}
        <path
          d="M35 22L37.4 20.8V23L35 24.2V22ZM35 25.8L37.4 24.6V26.8L35 28V25.8Z"
          fill="#0a0a0a"
        />
        {/* Main hotel tower */}
        <path
          d="M11 16.5L20.5 11.7L28.5 15.7V33.5L19 38.3L11 34.3V16.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path
          d="M11 16.5L19 20.5L28.5 15.7M19 20.5V38.3"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Red rooftop signboard / awning */}
        <path d="M13 15.8L20.5 12L26.5 15L19 18.8Z" fill={accent} />
        {/* Hotel entrance door */}
        <path
          d="M22.2 31.6L25.4 30V35.1L22.2 36.7V31.6Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Clean isometric window grid */}
        <path
          d="M13 20.5L16.5 22.25V24.75L13 23V20.5ZM13 25.5L16.5 27.25V29.75L13 28V25.5ZM21.2 22.2L26.2 19.7V22.2L21.2 24.7V22.2ZM21.2 26.8L26.2 24.3V26.8L21.2 29.3V26.8Z"
          fill="#0a0a0a"
        />
      </svg>
    );
  }

  if (mode === 'voucher') {
    return (
      <svg
        className={className}
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <path d="M9 36L18.5 40.8L39.5 30.3L30 25.5Z" fill="#e4e4e7" />
        {/* 3D Isometric Gift Card / Voucher body */}
        <path
          d="M10 19.5L28.5 10.25L38 15V29L19.5 38.25L10 33.5V19.5Z"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Vertical red gift ribbon wrap across top & front face */}
        <path
          d="M18 15.5L22.2 13.4L31.7 18.15V32.15L27.5 34.25V20.25L18 15.5Z"
          fill={accent}
        />
        {/* Horizontal red gift ribbon wrap across card front */}
        <path
          d="M19.5 28.2L38 18.95V22.95L19.5 32.2L10 27.45V23.45L19.5 28.2Z"
          fill={accent}
        />
        {/* Card crisp fold / spine edges */}
        <path
          d="M10 19.5L19.5 24.25L38 15M19.5 24.25V38.25"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Ribbon outline crispness */}
        <path
          d="M18 15.5L27.5 20.25V34.25M22.2 13.4L31.7 18.15V32.15"
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Bow loops sitting on top of the ribbon */}
        <path
          d="M25.2 16.3C22.2 13.8 20.3 11.4 21.8 10.2C23.3 9 25.4 11.8 25.2 16.3Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M25.2 16.3C26 12.1 28.5 9.8 30 11.1C31.5 12.4 28.6 14.9 25.2 16.3Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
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
      <path d="M8.5 34.5L18.5 39.5L41 28.25L31 23.25Z" fill="#e4e4e7" />
      <path
        d="M11 21L29 12L39 17V24L21 33L11 28V21Z"
        fill="#ffffff"
        stroke={stroke}
        strokeWidth="1.5"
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

  if (mode === 'cab') {
    return (
      <CarFront
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'movie') {
    return (
      <Clapperboard
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'event') {
    return (
      <Sparkles
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'hotel') {
    return (
      <Building2
        className={className}
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'voucher') {
    return (
      <TicketPercent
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
