import { useState, useEffect } from 'react';
import { Artist } from '../types';

interface ArtistVisualProps {
  artist: Artist;
  imageUrl?: string | null;
  className?: string;
  aspectClass?: string;
  compact?: boolean;
}

export function ArtistVisual({
  artist,
  imageUrl,
  className = '',
  aspectClass = 'aspect-[3/4]',
  compact = false,
}: ArtistVisualProps) {
  const effectiveUrl = imageUrl || artist.image || null;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [effectiveUrl]);

  const initials = artist.name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const showPhoto = Boolean(effectiveUrl) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#152B3A] ${aspectClass} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${artist.sleevePalette.base} 0%, ${artist.sleevePalette.secondary} 62%, #0F202C 100%)`,
      }}
    >
      {showPhoto ? (
        <img
          src={effectiveUrl!}
          alt={artist.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-[50%_18%] transition-transform duration-500"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center p-5 text-white">
          <svg
            viewBox="0 0 320 320"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <radialGradient id={`glow-${artist.id}`} cx="70%" cy="28%" r="65%">
                <stop offset="0%" stopColor={artist.sleevePalette.accent} stopOpacity="0.34" />
                <stop offset="55%" stopColor={artist.sleevePalette.secondary} stopOpacity="0.12" />
                <stop offset="100%" stopColor={artist.sleevePalette.base} stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="320" height="320" fill={`url(#glow-${artist.id})`} />
            <circle cx="160" cy="160" r="118" fill="none" stroke={artist.sleevePalette.accent} strokeOpacity="0.18" strokeWidth="1" />
            <circle cx="160" cy="160" r="82" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
            <circle cx="160" cy="160" r="46" fill="none" stroke={artist.sleevePalette.accent} strokeOpacity="0.28" strokeWidth="1.2" />
            <path
              d="M -20 250 L 160 190 L 340 230"
              fill="none"
              stroke={artist.sleevePalette.accent}
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </svg>

          <span
            className={`relative z-10 font-display font-bold tracking-tight text-white/90 ${
              compact ? 'text-xl' : 'text-5xl'
            }`}
          >
            {initials}
          </span>
        </div>
      )}
    </div>
  );
}
