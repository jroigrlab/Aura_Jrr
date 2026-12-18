import { useState, useMemo, useEffect } from 'react';
import { Search, UserMinus, Calendar, ArrowUpRight, Compass } from 'lucide-react';
import { Artist, Concert } from '../types';
import { ArtistVisual } from '../components/ArtistVisual';
import { ResolvedArtistAudio } from '../hooks/useAudioPreview';

interface FollowingPageProps {
  artists: Artist[];
  concerts: Concert[];
  followedArtistIds: string[];
  artistTracksMap: Record<string, ResolvedArtistAudio>;
  onRequestAudio: (artist: Artist) => void;
  onSelectArtist: (artist: Artist) => void;
  onUnfollow: (artistId: string) => void;
  onViewArtistConcerts: (artistName: string) => void;
  onGoToDiscover: () => void;
}

export function FollowingPage({
  artists,
  concerts,
  followedArtistIds,
  artistTracksMap,
  onRequestAudio,
  onSelectArtist,
  onUnfollow,
  onViewArtistConcerts,
  onGoToDiscover,
}: FollowingPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');

  const followedArtists = useMemo(
    () => artists.filter((a) => followedArtistIds.includes(a.id)),
    [artists, followedArtistIds]
  );

  useEffect(() => {
    followedArtists.slice(0, 24).forEach((artist) => {
      if (!artistTracksMap[artist.id]) {
        onRequestAudio(artist);
      }
    });
  }, [followedArtists, artistTracksMap, onRequestAudio]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    followedArtists.forEach((a) => set.add(a.primaryGenre));
    return ['All', ...Array.from(set)];
  }, [followedArtists]);

  const filteredArtists = useMemo(() => {
    return followedArtists.filter((artist) => {
      const matchesSearch =
        !searchQuery.trim() ||
        artist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        artist.primaryGenre.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGenre = genreFilter === 'All' || artist.primaryGenre === genreFilter;
      return matchesSearch && matchesGenre;
    });
  }, [followedArtists, searchQuery, genreFilter]);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 2xl:max-w-[1440px]">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#152B3A] sm:text-3xl">
            Following
          </h1>
          <p className="mt-1 text-sm text-[#4B6475]">
            Your curated lineup of favourite artists and direct access to their upcoming tour dates.
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE8EE] bg-white px-4 py-2 text-xs font-medium text-[#152B3A]">
          <span className="font-mono font-semibold text-[#0E8FA8] tabular-nums">
            {followedArtists.length}
          </span>{' '}
          {followedArtists.length === 1 ? 'artist followed' : 'artists followed'}
        </div>
      </div>

      {followedArtists.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#DCE8EE] bg-white px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A5E8F5]/35 text-[#0E8FA8]">
            <Compass className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#152B3A]">
            No followed artists yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#4B6475]">
            Head to Discover and swipe right on artists you enjoy to build your personal music roster.
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#55CBEA] px-5 py-2.5 text-sm font-semibold text-[#152B3A] transition-colors hover:bg-[#41BFE2]"
          >
            <Compass className="h-4 w-4" />
            <span>Explore Discover</span>
          </button>
        </div>
      ) : (
        <>
          {/* Search & Genre Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4B6475]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search followed artists..."
                className="h-11 w-full rounded-xl border border-[#DCE8EE] bg-white pr-3 pl-10 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:outline-none"
              />
            </div>

            <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5 rounded-xl border border-[#EAF1F4] bg-white p-1.5 sm:w-auto sm:p-1">
              {availableGenres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setGenreFilter(genre)}
                  className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-[36px] ${
                    genreFilter === genre
                      ? 'bg-[#152B3A] text-white'
                      : 'text-[#4B6475] hover:text-[#152B3A]'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* Grid */}
          {filteredArtists.length === 0 ? (
            <div className="rounded-3xl border border-[#EAF1F4] bg-white p-10 text-center text-sm text-[#4B6475]">
              No followed artists match "{searchQuery}".
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4">
              {filteredArtists.map((artist) => {
                const resolved = artistTracksMap[artist.id];
                const realPhoto = resolved?.artistImageUrl ?? resolved?.featuredTrack?.artworkUrl ?? null;
                const nextConcert = concerts.find(
                  (c) =>
                    c.artistId === artist.id ||
                    c.artistName.toLowerCase() === artist.name.toLowerCase()
                );

                return (
                  <article
                    key={artist.id}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white transition-all hover:border-[#A5E8F5] hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectArtist(artist)}
                      className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#152B3A]"
                    >
                      <ArtistVisual
                        artist={artist}
                        imageUrl={realPhoto}
                        aspectClass="aspect-square"
                      />
                    </button>

                    <div className="flex flex-1 flex-col justify-between space-y-4 p-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectArtist(artist)}
                          className="flex w-full items-start justify-between gap-2 text-left"
                        >
                          <div className="min-w-0">
                            <h2 className="truncate font-display text-lg font-bold text-[#152B3A] group-hover:text-[#0E8FA8]">
                              {artist.name}
                            </h2>
                            <p className="mt-0.5 truncate text-xs font-medium text-[#0E8FA8]">
                              {artist.primaryGenre}
                            </p>
                          </div>
                          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#4B6475] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>

                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#4B6475]">
                          {artist.shortDescription}
                        </p>
                      </div>

                      <div className="space-y-3">
                        {nextConcert ? (
                          <button
                            type="button"
                            onClick={() => onViewArtistConcerts(artist.name)}
                            className="flex w-full items-center justify-between rounded-xl bg-[#F7FBFD] px-3 py-2.5 text-left text-xs transition-colors hover:bg-[#EAF1F4]"
                          >
                            <span className="flex min-w-0 items-center gap-2 text-[#152B3A]">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
                              <span className="truncate font-medium">
                                {nextConcert.city} · {nextConcert.date}
                              </span>
                            </span>
                            <span className="shrink-0 font-medium text-[#0E8FA8]">Concert</span>
                          </button>
                        ) : (
                          <div className="rounded-xl bg-[#F7FBFD] px-3 py-2.5 text-xs text-[#6B8596]">
                            No scheduled dates in current feed
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 border-t border-[#EAF1F4] pt-3">
                          <button
                            type="button"
                            onClick={() => onSelectArtist(artist)}
                            className="min-h-[44px] flex-1 rounded-xl bg-[#F7FBFD] px-3 py-2 text-xs font-semibold text-[#152B3A] transition-colors hover:bg-[#A5E8F5]/35 sm:min-h-[40px]"
                          >
                            Open Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => onUnfollow(artist.id)}
                            aria-label={`Remove ${artist.name} from following`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAF1F4] text-[#4B6475] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C] sm:h-10 sm:w-10"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
