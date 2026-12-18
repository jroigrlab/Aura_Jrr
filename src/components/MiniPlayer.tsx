import { useState } from 'react';
import { Play, Pause, Disc3, Volume2, AlertCircle } from 'lucide-react';
import { AccentThemeMode } from '../types';

interface MiniPlayerProps {
  trackId: string;
  title: string;
  album: string;
  durationLabel: string;
  bpm?: number;
  previewUrl?: string | null;
  artworkUrl?: string | null;
  isLoading?: boolean;
  isActiveTrack: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  accentTheme?: AccentThemeMode;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MiniPlayer({
  title,
  album,
  durationLabel,
  bpm,
  previewUrl,
  artworkUrl,
  isLoading = false,
  isActiveTrack,
  isPlaying,
  currentTime,
  duration,
  audioError,
  accentTheme = 'studio',
  onTogglePlay,
  onSeek,
}: MiniPlayerProps) {
  const [artFailed, setArtFailed] = useState(false);

  const hasPlayablePreview = Boolean(previewUrl);
  const effectiveDuration = isActiveTrack && duration > 0 ? duration : 30;
  const effectiveCurrent = isActiveTrack ? currentTime : 0;
  const progressPct = hasPlayablePreview
    ? Math.min(100, Math.max(0, (effectiveCurrent / effectiveDuration) * 100))
    : 0;

  const accentBarColor =
    accentTheme === 'horizon'
      ? 'bg-[#36B9DF]'
      : accentTheme === 'vice'
        ? 'bg-[#48BFE3]'
        : 'bg-[#55CBEA]';

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-[#EAF1F4] bg-[#F7FBFD] p-3 transition-colors sm:p-3.5">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        {/* Album Artwork */}
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#DCE8EE] bg-[#152B3A] sm:h-12 sm:w-12">
          {artworkUrl && !artFailed ? (
            <img
              src={artworkUrl}
              alt={`${album} artwork`}
              referrerPolicy="no-referrer"
              onError={() => setArtFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#152B3A] to-[#285069] text-[#A5E8F5]">
              <Disc3 className={`h-5 w-5 ${isActiveTrack && isPlaying ? 'animate-spin' : ''}`} />
            </div>
          )}
        </div>

        {/* Track Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-xs font-semibold text-[#152B3A] sm:text-sm">
              {title}
            </p>
            <span className="shrink-0 font-mono text-[10px] text-[#4B6475] tabular-nums sm:text-[11px]">
              {isActiveTrack && hasPlayablePreview
                ? `${formatSeconds(effectiveCurrent)} / ${formatSeconds(effectiveDuration)}`
                : durationLabel}
            </span>
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4B6475]">
            <span className="truncate">{album}</span>
            {bpm ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums">{bpm} BPM</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Play / Pause Button (min 44x44px hitbox) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          disabled={!hasPlayablePreview || isLoading}
          aria-label={isActiveTrack && isPlaying ? `Pause ${title}` : `Play ${title} preview`}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152B3A] ${
            hasPlayablePreview
              ? 'bg-[#152B3A] text-white hover:bg-[#1E3D52] active:scale-95'
              : 'cursor-not-allowed bg-[#EAF1F4] text-[#7A94A5]'
          }`}
        >
          {isLoading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : isActiveTrack && isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>
      </div>

      {/* Progress Track / Honest Demo State */}
      <div className="mt-3">
        {hasPlayablePreview ? (
          <div className="space-y-1.5">
            {accentTheme === 'voxel' ? (
              /* Subtle Minecraft-inspired stepped segment bar when Voxel theme is enabled */
              <div
                role="slider"
                aria-label="Audio preview progress"
                aria-valuemin={0}
                aria-valuemax={effectiveDuration}
                aria-valuenow={Math.round(effectiveCurrent)}
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / rect.width;
                  onSeek(ratio * effectiveDuration);
                }}
                className="grid h-2 w-full cursor-pointer grid-cols-[repeat(16,minmax(0,1fr))] gap-1"
              >
                {Array.from({ length: 16 }).map((_, idx) => {
                  const stepThreshold = ((idx + 1) / 16) * 100;
                  const active = progressPct >= stepThreshold - 3;
                  return (
                    <span
                      key={idx}
                      className={`h-full rounded-[2px] transition-colors ${
                        active ? accentBarColor : 'bg-[#DCE8EE]'
                      }`}
                    />
                  );
                })}
              </div>
            ) : (
              <div
                role="slider"
                aria-label="Audio preview progress"
                aria-valuemin={0}
                aria-valuemax={effectiveDuration}
                aria-valuenow={Math.round(effectiveCurrent)}
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / rect.width;
                  onSeek(ratio * effectiveDuration);
                }}
                className="group relative h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-[#DCE8EE]"
              >
                <div
                  className={`h-full rounded-full transition-all duration-150 ${accentBarColor}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#4B6475]">
              <span className="inline-flex min-w-0 items-center gap-1">
                <Volume2 className="h-3 w-3 shrink-0 text-[#0E8FA8]" />
                <span>30s audio preview</span>
              </span>
              {isActiveTrack && audioError ? (
                <span className="truncate text-[#B45309]">{audioError}</span>
              ) : (
                <span className="font-mono text-[10px] text-[#6B8596]">iTunes Stream</span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-[#EAF1F4]/80 px-2.5 py-1.5 text-[11px] text-[#4B6475]">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
              <span className="truncate">
                {isLoading
                  ? 'Checking audio preview stream...'
                  : 'Preview unavailable · Demo track info'}
              </span>
            </span>
            <span className="shrink-0 font-mono text-[10px] text-[#6B8596]">No playback</span>
          </div>
        )}
      </div>
    </div>
  );
}
