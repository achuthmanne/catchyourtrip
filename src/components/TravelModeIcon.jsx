import { BusFront, Globe, Plane, TrainFront } from 'lucide-react';

function TravelModeIcon({ mode, className = '' }) {
  if (mode === 'train') {
    return (
      <TrainFront
        className={className}
        size={17}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'bus') {
    return (
      <BusFront
        className={className}
        size={17}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }

  if (mode === 'flight') {
    return (
      <Plane
        className={className}
        size={17}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }

  return (
    <Globe
      className={className}
      size={17}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}

export default TravelModeIcon;
