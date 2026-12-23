import './DiscountBadge.css';

/**
 * Crisp two-tier savings badge ("save ₹70" + "8% off" inner pill).
 * @param {object} props
 * @param {number|string} props.savings
 * @param {number|string} props.discountPercent
 * @param {string} [props.className='']
 */
export default function DiscountBadge({
  savings,
  discountPercent,
  className = '',
}) {
  return (
    <span
      className={`cyt-discount-badge ${className}`.trim()}
      aria-label={`save ₹${savings}, ${discountPercent}% off`}
    >
      <span className="cyt-discount-save">save ₹{savings}</span>
      <span className="cyt-discount-pct">{discountPercent}% off</span>
    </span>
  );
}
