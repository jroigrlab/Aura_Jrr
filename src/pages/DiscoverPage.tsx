import React, { useState, useEffect, useRef } from 'react';
import { Heart, X, RotateCcw, ArrowUpRight, Sparkles, SlidersHorizontal } from 'lucide-react';
import { Artist, RecommendationBucket, UserPreferences } from '../types';
import { RankedArtist } from '../utils/recommendation';
import { ArtistVisual } from '../components/ArtistVisual';
import { MiniPlayer } from '../components/MiniPlayer';
import { ActiveTrackInfo, ResolvedArtistAudio } from '../hooks/useAudioPreview';

const BUCKET_LABELS: Record<RecommendationBucket, string> = {
  similar: 'Similar Match',
  related: 'Related Wave',
  favourite_genre: 'Favourite Genre',
  unexpected: 'Discovery Pick',
};

interface DiscoverPageProps {
  rankedArtists: RankedArtist[];
  allArtists: Artist[];
  preferences: UserPreferences;
  artistTracksMap: Record<string, ResolvedArtistAudio>;
  loadingArtists: Record<string, boolean>;
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  onLike: (artistId: string, bucket?: RecommendationBucket) => void;
  onDislike: (artistId: string, bucket?: RecommendationBucket) => void;
  onResetDeck: () => void;
  onSelectArtist: (artist: Artist) => void;
  onRequestAudio: (artist: Artist) => void;
  onPlayTrack: (track: ActiveTrackInfo & { previewUrl: string | null | undefined }) => void;
  onSeek: (seconds: number) => void;
  onOpenSettings: () => void;
}

export function DiscoverPage({
  rankedArtists,
  allArtists,
  preferences,
  artistTracksMap,
  loadingArtists,
  activeTrackId,
  isPlaying,
  currentTime,
  duration,
  audioError,
  onLike,
  onDislike,
  onResetDeck,
  onSelectArtist,
  onRequestAudio,
  onPlayTrack,
  onSeek,
  onOpenSettings,
}: DiscoverPageProps) {
  const currentItem = rankedArtists[0] ?? null;
  const nextItem = rankedArtists[1] ?? null;

  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentArtist = currentItem?.artist ?? null;

  // Preload current artist + next 3 queued artists so images & previews load smoothly
  useEffect(() => {
    rankedArtists.slice(0, 4).forEach((item) => {
      onRequestAudio(item.artist);
    });
  }, [rankedArtists, onRequestAudio]);

  const triggerAction = (direction: 'left' | 'right') => {
    if (!currentArtist || exitDirection) return;
    const bucket = currentItem?.bucket;
    setExitDirection(direction);
    const delay = preferences.reducedMotion ? 40 : 210;
    window.setTimeout(() => {
      if (direction === 'right') {
        onLike(currentArtist.id, bucket);
      } else {
        onDislike(currentArtist.id, bucket);
      }
      setExitDirection(null);
      setDragOffset({ x: 0, y: 0 });
    }, delay);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentArtist) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerAction('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerAction('right');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="slider"]')) return;

    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = (e.clientY - dragStartRef.current.y) * 0.25;
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;

    if (dragOffset.x > 105) {
      triggerAction('right');
    } else if (dragOffset.x < -105) {
      triggerAction('left');
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const resolved = currentArtist ? artistTracksMap[currentArtist.id] : undefined;
  const featuredLive = currentArtist
    ? resolved?.featuredTrack ?? resolved?.tracks[0]
    : undefined;

  const displayTrackTitle = featuredLive?.title ?? currentArtist?.featuredSong.title ?? '';
  const displayTrackAlbum = featuredLive?.album ?? currentArtist?.featuredSong.album ?? '';
  const displayTrackArtwork = featuredLive?.artworkUrl ?? null;
  const displayPreviewUrl = featuredLive?.previewUrl ?? null;
  const trackKey = currentArtist
    ? `${currentArtist.id}-${featuredLive?.id ?? currentArtist.featuredSong.id}`
    : '';

  const translateX =
    exitDirection === 'right'
      ? 420
      : exitDirection === 'left'
        ? -420
        : dragOffset.x;
  const translateY = exitDirection ? 18 : dragOffset.y;
  const rotateDeg = exitDirection
    ? exitDirection === 'right'
      ? 12
      : -12
    : dragOffset.x * 0.035;
  const opacity = exitDirection ? 0 : 1;

  const swipeProgress = Math.min(1, Math.abs(dragOffset.x) / 110);
  const swipeIntent = dragOffset.x > 28 ? 'like' : dragOffset.x < -28 ? 'dislike' : null;

  const recentFollowed = allArtists
    .filter((a) => preferences.followedArtistIds.includes(a.id))
    .slice(-4)
    .reverse();

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 2xl:max-w-[1440px]">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#152B3A] sm:text-3xl">
            Discover Artists
          </h1>
          <p className="mt-1 text-sm text-[#4B6475]">
            Swipe right to follow, left to skip. Recommendations adapt in real time to your taste.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
          <span className="text-xs font-medium text-[#4B6475] tabular-nums">
            {rankedArtists.length} in queue · {preferences.followedArtistIds.length} following
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE8EE] bg-white px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[#152B3A] transition-colors hover:border-[#55CBEA] sm:min-h-[40px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0E8FA8]" />
            <span>Taste Preferences</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Layout: 1-Col Stack on Mobile/Tablet, 2-Column on Desktop (1280px+) */}
      <div className="grid w-full grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,820px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,880px)_minmax(0,1fr)]">
        {/* Interactive Swipe Stack */}
        <div className="mx-auto w-full min-w-0 max-w-[440px] sm:max-w-4xl xl:max-w-none">
          {currentArtist && currentItem ? (
            <div className="w-full min-w-0 space-y-4">
              <div className="relative w-full min-w-0">
                {nextItem && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-3xl border border-[#DCE8EE] bg-white/75 shadow-sm"
                  />
                )}

                <div
                  key={currentArtist.id}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{
                    transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg)`,
                    opacity,
                    transition: isDragging
                      ? 'none'
                      : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
                  }}
                  className="animate-card-in relative z-10 w-full min-w-0 cursor-grab touch-pan-y overflow-hidden rounded-3xl border border-[#DCE8EE] bg-white shadow-[0_18px_45px_-20px_rgba(21,43,58,0.16)] active:cursor-grabbing sm:grid sm:grid-cols-[270px_minmax(0,1fr)] sm:items-center md:grid-cols-[310px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)] 2xl:grid-cols-[335px_minmax(0,1fr)]"
                >
                  {/* Clean 1:1 Square Photo Frame */}
                  <div className="w-full min-w-0 p-3.5 pb-0 sm:p-5 sm:pr-0">
                    <div
                      className="relative aspect-square w-full cursor-pointer overflow-hidden rounded-2xl border border-[#EAF1F4] bg-[#152B3A]"
                      onClick={() => {
                        if (Math.abs(dragOffset.x) < 8) {
                          onSelectArtist(currentArtist);
                        }
                      }}
                    >
                      <ArtistVisual
                        artist={currentArtist}
                        imageUrl={resolved?.artistImageUrl ?? displayTrackArtwork}
                        aspectClass="aspect-square w-full"
                      />

                      {/* Swipe Feedback Indicator */}
                      {swipeIntent && (
                        <div
                          style={{ opacity: swipeProgress }}
                          className={`pointer-events-none absolute top-3 rounded-xl border-2 px-3.5 py-1 font-display text-sm font-bold tracking-wide uppercase backdrop-blur-sm ${
                            swipeIntent === 'like'
                              ? 'left-3 border-[#55CBEA] bg-[#152B3A]/75 text-[#A5E8F5]'
                              : 'right-3 border-white/80 bg-[#152B3A]/75 text-white'
                          }`}
                        >
                          {swipeIntent === 'like' ? 'Follow' : 'Skip'}
                        </div>
                      )}

                      {/* Top-right Profile Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectArtist(currentArtist);
                        }}
                        aria-label={`Open full profile for ${currentArtist.name}`}
                        className="absolute top-3 right-3 flex h-9 items-center gap-1.5 rounded-xl bg-[#152B3A]/65 px-3 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-[#152B3A]/85"
                      >
                        <span>Profile</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Clean Dedicated White Card Body */}
                  <div className="flex w-full min-w-0 flex-col justify-between space-y-3.5 p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-3 sm:gap-4">
                      <div
                        onClick={() => onSelectArtist(currentArtist)}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <h2 className="font-display text-xl leading-tight font-bold tracking-tight break-words text-[#152B3A] sm:text-2xl">
                          {currentArtist.name}
                        </h2>
                        <p className="mt-1 text-xs font-medium break-words text-[#0E8FA8]">
                          {currentArtist.primaryGenre}
                          {currentArtist.subgenres[0] ? ` · ${currentArtist.subgenres[0]}` : ''} ·{' '}
                          {currentArtist.origin}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5 text-right">
                        <div className="flex items-center justify-end gap-1.5 text-xs text-[#4B6475]">
                          <span>Popularity</span>
                          <span className="font-mono font-semibold text-[#152B3A] tabular-nums">
                            {currentArtist.popularity}
                          </span>
                        </div>
                        <div className="mt-1.5 ml-auto h-1.5 w-16 overflow-hidden rounded-full bg-[#EAF1F4] sm:w-20">
                          <div
                            className="h-full rounded-full bg-[#55CBEA]"
                            style={{ width: `${currentArtist.popularity}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-start gap-1.5 text-xs font-medium text-[#4B6475]">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
                      <span className="min-w-0 leading-snug break-words">
                        {currentItem.matchReason} ·{' '}
                        <span className="text-[#0E8FA8]">
                          {BUCKET_LABELS[currentItem.bucket]}
                        </span>
                      </span>
                    </div>

                    <p
                      onClick={() => onSelectArtist(currentArtist)}
                      className="cursor-pointer text-sm leading-relaxed break-words text-[#4B6475] hover:text-[#152B3A]"
                    >
                      {currentArtist.shortDescription}
                    </p>

                    {/* Embedded Mini Player */}
                    <div>
                      <p className="mb-2 text-[11px] font-medium text-[#4B6475]">
                        Recommended song preview
                      </p>
                      <MiniPlayer
                        trackId={trackKey}
                        title={displayTrackTitle}
                        album={displayTrackAlbum}
                        durationLabel={currentArtist.featuredSong.durationLabel}
                        bpm={currentArtist.featuredSong.bpm}
                        previewUrl={displayPreviewUrl}
                        artworkUrl={displayTrackArtwork}
                        isLoading={Boolean(loadingArtists[currentArtist.id])}
                        isActiveTrack={activeTrackId === trackKey}
                        isPlaying={isPlaying}
                        currentTime={currentTime}
                        duration={duration}
                        audioError={audioError}
                        accentTheme={preferences.accentTheme}
                        onTogglePlay={() =>
                          onPlayTrack({
                            trackId: trackKey,
                            artistName: currentArtist.name,
                            title: displayTrackTitle,
                            album: displayTrackAlbum,
                            artworkUrl: displayTrackArtwork,
                            previewUrl: displayPreviewUrl,
                          })
                        }
                        onSeek={onSeek}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Large Dislike / Like Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-1 sm:flex sm:items-center sm:justify-center sm:gap-5">
                <button
                  type="button"
                  onClick={() => triggerAction('left')}
                  aria-label={`Dislike ${currentArtist.name}`}
                  className="group flex h-14 items-center justify-center gap-2.5 rounded-2xl border border-[#DCE8EE] bg-white px-5 font-display text-sm font-semibold text-[#152B3A] shadow-sm transition-all hover:border-[#B6CBD6] hover:bg-[#F7FBFD] active:scale-95 sm:min-w-[152px] sm:px-6"
                >
                  <X className="h-5 w-5 text-[#4B6475] transition-transform group-hover:scale-110" />
                  <span>Dislike</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerAction('right')}
                  aria-label={`Like and follow ${currentArtist.name}`}
                  className="group flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-[#55CBEA] px-5 font-display text-sm font-semibold text-[#152B3A] shadow-sm transition-all hover:bg-[#41BFE2] active:scale-95 sm:min-w-[152px] sm:px-6"
                >
                  <Heart className="h-5 w-5 fill-[#152B3A]/15 text-[#152B3A] transition-transform group-hover:scale-110" />
                  <span>Like</span>
                </button>
              </div>

              <p className="text-center text-xs text-[#6B8596]">
                <span className="sm:hidden">Swipe card left or right, or tap Dislike / Like</span>
                <span className="hidden sm:inline">
                  Drag card left or right, or use keyboard arrows
                </span>
              </p>
            </div>
          ) : (
            <div className="aura-aero-grid flex flex-col items-center justify-center rounded-3xl border border-[#DCE8EE] bg-white p-8 text-center sm:p-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A5E8F5]/35 text-[#0E8FA8]">
                <RotateCcw className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-[#152B3A]">
                You have explored every artist in this rotation
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#4B6475]">
                Reset skipped artists to re-discover them with your updated taste profile, or browse your followed lineup.
              </p>
              <button
                type="button"
                onClick={onResetDeck}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#152B3A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3D52]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Refresh Discovery Stack</span>
              </button>
            </div>
          )}
        </div>

        {/* Adaptive Queue & Recent Follows: 1-Col Mobile, 2-Column Tablet, Vertical Sidebar Desktop */}
        <aside className="mx-auto grid w-full min-w-0 max-w-[440px] grid-cols-1 gap-5 sm:max-w-4xl md:grid-cols-2 xl:max-w-none xl:grid-cols-1 xl:gap-6">
          <div className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#152B3A]">
                Up Next in Your Feed
              </h3>
              <span className="shrink-0 font-mono text-xs text-[#4B6475] tabular-nums">
                {Math.max(0, rankedArtists.length - 1)} queued
              </span>
            </div>
            <p className="mt-1 text-xs text-[#4B6475]">
              Order updates dynamically after each swipe based on genre and sonic affinity.
            </p>

            {rankedArtists.length <= 1 ? (
              <p className="mt-4 text-xs text-[#6B8596]">
                No further artists waiting in the current queue.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#EAF1F4]">
                {rankedArtists.slice(1, 5).map((item, idx) => {
                  const itemResolved = artistTracksMap[item.artist.id];
                  return (
                    <button
                      key={item.artist.id}
                      type="button"
                      onClick={() => onSelectArtist(item.artist)}
                      className="flex min-h-[52px] w-full min-w-0 items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[#F7FBFD]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-5 shrink-0 font-mono text-xs text-[#6B8596] tabular-nums">
                          {String(idx + 2).padStart(2, '0')}
                        </span>
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#EAF1F4]">
                          <ArtistVisual
                            artist={item.artist}
                            imageUrl={itemResolved?.artistImageUrl}
                            aspectClass="h-full w-full"
                            compact
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold text-[#152B3A]">
                            {item.artist.name}
                          </p>
                          <p className="truncate text-xs text-[#4B6475]">
                            {item.matchReason}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-[#0E8FA8] tabular-nums">
                        {item.artist.popularity}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#152B3A]">
                Recently Followed
              </h3>
              <span className="shrink-0 font-mono text-xs text-[#4B6475] tabular-nums">
                {preferences.followedArtistIds.length} total
              </span>
            </div>

            {recentFollowed.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-[#4B6475]">
                Artists you like will appear here immediately and prioritize their upcoming concerts.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:gap-3">
                {recentFollowed.map((artist) => {
                  const itemResolved = artistTracksMap[artist.id];
                  return (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => onSelectArtist(artist)}
                      className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-[#EAF1F4] bg-[#F7FBFD] p-2.5 text-left transition-colors hover:border-[#55CBEA]"
                    >
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                        <ArtistVisual
                          artist={artist}
                          imageUrl={itemResolved?.artistImageUrl}
                          aspectClass="h-full w-full"
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-semibold text-[#152B3A]">
                          {artist.name}
                        </p>
                        <p className="truncate text-[11px] text-[#4B6475]">
                          {artist.primaryGenre}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
