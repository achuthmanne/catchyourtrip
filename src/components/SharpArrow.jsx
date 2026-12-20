function SharpArrow({ className = '', direction = 'right' }) {
  const rotationStyle =
    direction === 'left' ? { transform: 'rotate(180deg)' } : undefined;

  return (
    <svg
      className={className}
      style={rotationStyle}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 10H16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="butt"
      />
      <path
        d="M11.5 5L16.5 10L11.5 15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeMiterlimit="10"
      />
    </svg>
  );
}

export default SharpArrow;
