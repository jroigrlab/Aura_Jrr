import { useEffect } from 'react';
import { X, Heart, UserMinus, Play, Pause, Calendar, MapPin, Disc3 } from 'lucide-react';
import { Artist, Concert, AccentThemeMode } from '../types';
import { ArtistVisual } from './ArtistVisual';
import { MiniPlayer } from './MiniPlayer';
import { ActiveTrackInfo, ResolvedArtistAudio } from '../hooks/useAudioPreview';

interface ArtistDetailDrawerProps {
  artist: Artist | null;
  isFollowed: boolean;
  concerts: Concert[];
  savedConcertIds: string[];
  resolvedAudio?: ResolvedArtistAudio;
  isLoadingAudio: boolean;
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  accentTheme: AccentThemeMode;
  onClose: () => void;
  onToggleFollow: (artistId: string) => void;
  onToggleSaveConcert: (concertId: string) => void;
  onRequestAudio: (artist: Artist) => void;
  onPlayTrack: (track: ActiveTrackInfo & { previewUrl: string | null | undefined }) => void;
  onSeek: (seconds: number) => void;
}

export function ArtistDetailDrawer({
  artist,
  isFollowed,
  concerts,
  savedConcertIds,
  resolvedAudio,
  isLoadingAudio,
  activeTrackId,
  isPlaying,
  currentTime,
  duration,
  audioError,
  accentTheme,
  onClose,
  onToggleFollow,
  onToggleSaveConcert,
  onRequestAudio,
  onPlayTrack,
  onSeek,
}: ArtistDetailDrawerProps) {
  useEffect(() => {
    if (artist) {
      onRequestAudio(artist);
    }
  }, [artist, onRequestAudio]);

  useEffect(() => {
    if (!artist) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [artist, onClose]);

  if (!artist) return null;

  const artistConcerts = concerts.filter(
    (c) =>
      c.artistId === artist.id ||
      c.artistName.toLowerCase() === artist.name.toLowerCase()
  );

  // Merge catalog popular songs with exact live preview matches (and append live tracks if catalog has only featured)
  const baseTracks = artist.popularSongs.map((song, idx) => {
    const matchedLive =
      resolvedAudio?.tracks.find(
        (t) =>
          t.title.toLowerCase().includes(song.title.toLowerCase()) ||
          song.title.toLowerCase().includes(t.title.toLowerCase())
      ) ??
      (idx === 0 ? resolvedAudio?.featuredTrack : undefined) ??
      resolvedAudio?.tracks[idx];

    return {
      ...song,
      title: matchedLive?.title ?? song.title,
      album: matchedLive?.album ?? song.album,
      previewUrl: matchedLive?.previewUrl ?? null,
      artworkUrl: matchedLive?.artworkUrl ?? null,
    };
  });

  const existingTitles = new Set(baseTracks.map((t) => t.title.toLowerCase()));
  const extraLiveTracks =
    artist.popularSongs.length <= 1 && resolvedAudio?.tracks
      ? resolvedAudio.tracks
          .filter((t) => !existingTitles.has(t.title.toLowerCase()))
          .slice(0, 4)
          .map((t, idx) => {
            const totalSec = Math.max(30, Math.round((t.durationMs || 180000) / 1000));
            const mins = Math.floor(totalSec / 60);
            const secs = String(totalSec % 60).padStart(2, '0');
            return {
              id: `${artist.id}-live-${idx}`,
              title: t.title,
              album: t.album,
              durationLabel: `${mins}:${secs}`,
              releaseYear: t.releaseYear || artist.featuredSong.releaseYear,
              bpm: artist.featuredSong.bpm,
              previewUrl: t.previewUrl,
              artworkUrl: t.artworkUrl,
            };
          })
      : [];

  const tracks = [...baseTracks, ...extraLiveTracks];

  const primaryTrack = tracks[0] ?? {
    ...artist.featuredSong,
    title: resolvedAudio?.featuredTrack?.title ?? artist.featuredSong.title,
    album: resolvedAudio?.featuredTrack?.album ?? artist.featuredSong.album,
    previewUrl: resolvedAudio?.featuredTrack?.previewUrl ?? null,
    artworkUrl: resolvedAudio?.featuredTrack?.artworkUrl ?? null,
  };

  const primaryTrackKey = `${artist.id}-${primaryTrack.id}`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#152B3A]/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${artist.name} artist profile`}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col overflow-x-hidden overflow-y-auto bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#EAF1F4] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#4B6475] sm:text-xs">Artist Profile</p>
            <h2 className="truncate font-display text-base font-bold text-[#152B3A] sm:text-lg">
              {artist.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFollow(artist.id)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:gap-2 sm:px-4 sm:text-sm ${
                isFollowed
                  ? 'border border-[#DCE8EE] bg-[#F7FBFD] text-[#152B3A] hover:bg-[#EAF1F4]'
                  : 'bg-[#55CBEA] text-[#152B3A] hover:bg-[#41BFE2]'
              }`}
            >
              {isFollowed ? (
                <>
                  <UserMinus className="h-4 w-4" />
                  <span>Unfollow</span>
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4" />
                  <span>Follow</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close artist details"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAF1F4] text-[#152B3A] transition-colors hover:bg-[#F7FBFD]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="pb-safe space-y-6 p-4 pb-8 sm:space-y-8 sm:p-8">
          {/* Hero Split */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-stretch md:grid-cols-[220px_minmax(0,1fr)] md:gap-6">
            <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl border border-[#EAF1F4] sm:mx-0 sm:max-w-none sm:self-start">
              <ArtistVisual
                artist={artist}
                imageUrl={resolvedAudio?.artistImageUrl ?? primaryTrack.artworkUrl}
                aspectClass="aspect-square"
              />
            </div>

            <div className="flex min-w-0 flex-col justify-between space-y-4 sm:space-y-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#0E8FA8]">
                  <span className="break-words">{artist.genres.join(' · ')}</span>
                </div>
                <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight break-words text-[#152B3A] sm:mt-2 sm:text-3xl">
                  {artist.name}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed break-words text-[#4B6475] sm:mt-3">
                  {artist.biography}
                </p>
                {(artist.subgenres.length > 0 || artist.moods.length > 0) && (
                  <p className="mt-2 text-xs break-words text-[#4B6475]">
                    {[...artist.subgenres.slice(0, 2), ...artist.moods.slice(0, 2)].join(' · ')}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-[#EAF1F4] pt-4 sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate text-[11px] text-[#4B6475]">Monthly Listeners</p>
                  <p className="mt-0.5 truncate font-display text-base font-bold text-[#152B3A] tabular-nums sm:text-lg">
                    {artist.monthlyListeners}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] text-[#4B6475]">Popularity</p>
                  <p className="mt-0.5 font-display text-base font-bold text-[#0E8FA8] tabular-nums sm:text-lg">
                    {artist.popularity}/100
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] text-[#4B6475]">Origin</p>
                  <p className="mt-0.5 truncate font-display text-xs font-semibold text-[#152B3A] sm:text-sm">
                    {artist.origin}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Featured Preview Player */}
          <div>
            <h3 className="mb-3 font-display text-sm font-semibold text-[#152B3A]">
              Featured Track Preview
            </h3>
            <MiniPlayer
              trackId={primaryTrackKey}
              title={primaryTrack.title}
              album={primaryTrack.album}
              durationLabel={primaryTrack.durationLabel}
              bpm={primaryTrack.bpm}
              previewUrl={primaryTrack.previewUrl}
              artworkUrl={primaryTrack.artworkUrl}
              isLoading={isLoadingAudio}
              isActiveTrack={activeTrackId === primaryTrackKey}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              audioError={audioError}
              accentTheme={accentTheme}
              onTogglePlay={() =>
                onPlayTrack({
                  trackId: primaryTrackKey,
                  artistName: artist.name,
                  title: primaryTrack.title,
                  album: primaryTrack.album,
                  artworkUrl: primaryTrack.artworkUrl,
                  previewUrl: primaryTrack.previewUrl,
                })
              }
              onSeek={onSeek}
            />
          </div>

          {/* Popular Songs List */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#152B3A]">
                Most Popular Songs
              </h3>
              <span className="text-xs text-[#4B6475]">
                {resolvedAudio && resolvedAudio.source !== 'demo'
                  ? 'Live audio previews ready'
                  : 'Track catalog'}
              </span>
            </div>

            <div className="divide-y divide-[#EAF1F4] rounded-2xl border border-[#EAF1F4] bg-[#F7FBFD]/60">
              {tracks.map((track, idx) => {
                const trackKey = `${artist.id}-${track.id}`;
                const active = activeTrackId === trackKey;
                const canPlay = Boolean(track.previewUrl);

                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-3 px-3 py-3 sm:gap-4 sm:px-4"
                  >
                    <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                      <span className="w-5 shrink-0 font-mono text-xs text-[#6B8596] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DCE8EE] bg-[#152B3A] text-[#A5E8F5]">
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt={track.album}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Disc3 className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-[#152B3A]">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[#4B6475]">
                          {track.album} · {track.releaseYear}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden font-mono text-xs text-[#4B6475] tabular-nums sm:inline">
                        {track.durationLabel}
                      </span>
                      <button
                        type="button"
                        disabled={!canPlay}
                        onClick={() =>
                          onPlayTrack({
                            trackId: trackKey,
                            artistName: artist.name,
                            title: track.title,
                            album: track.album,
                            artworkUrl: track.artworkUrl,
                            previewUrl: track.previewUrl,
                          })
                        }
                        aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
                          canPlay
                            ? active && isPlaying
                              ? 'bg-[#55CBEA] text-[#152B3A]'
                              : 'border border-[#DCE8EE] bg-white text-[#152B3A] hover:border-[#55CBEA]'
                            : 'cursor-not-allowed bg-[#EAF1F4] text-[#8DA4B2]'
                        }`}
                      >
                        {active && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Concerts */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#152B3A]">
                Upcoming Tour Dates
              </h3>
              <span className="text-xs text-[#4B6475]">Sample concert schedule</span>
            </div>

            {artistConcerts.length === 0 ? (
              <p className="rounded-2xl border border-[#EAF1F4] bg-[#F7FBFD] px-4 py-5 text-sm text-[#4B6475]">
                No upcoming dates listed for {artist.name} in the current schedule.
              </p>
            ) : (
              <div className="space-y-3">
                {artistConcerts.map((concert) => {
                  const saved = savedConcertIds.includes(concert.id);
                  return (
                    <div
                      key={concert.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EAF1F4] bg-[#F7FBFD] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="font-display text-sm font-semibold break-words text-[#152B3A]">
                          {concert.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B6475]">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-[#0E8FA8]" />
                            {concert.date}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#0E8FA8]" />
                            {concert.venue} · {concert.city}, {concert.country}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSaveConcert(concert.id)}
                          className={`min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:w-auto sm:min-h-[40px] ${
                            saved
                              ? 'border-[#55CBEA] bg-[#A5E8F5]/35 text-[#152B3A]'
                              : 'border-[#DCE8EE] bg-white text-[#4B6475] hover:text-[#152B3A]'
                          }`}
                        >
                          {saved ? 'Saved' : 'Save Date'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
