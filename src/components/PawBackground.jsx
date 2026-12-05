import { PawPrint } from 'lucide-react';

const TRACKS = [
  'left-[4%] top-24 -rotate-12',
  'right-[8%] top-40 rotate-12',
  'left-[12%] top-[58%] rotate-6',
  'right-[14%] top-[72%] -rotate-12',
  'left-[48%] top-[88%] rotate-12',
];

export default function PawBackground() {
  return (
    <div aria-hidden="true" className="paw-background">
      {TRACKS.map((position, index) => (
        <PawPrint
          key={position}
          className={`paw-drift absolute h-8 w-8 text-teal-800 ${position}`}
          style={{ animationDelay: `${index * -1.7}s` }}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}
