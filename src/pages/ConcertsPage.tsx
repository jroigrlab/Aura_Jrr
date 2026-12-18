import { useState, useMemo, useEffect } from 'react';
import {
  MapPin,
  Calendar,
  Heart,
  ExternalLink,
  Info,
  Globe,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Artist, Concert, UserPreferences } from '../types';
import { MUSIC_GENRES } from '../data/artists';
import { ResolvedArtistAudio } from '../hooks/useAudioPreview';

interface ConcertsPageProps {
  concerts: Concert[];
  artists: Artist[];
  preferences: UserPreferences;
  artistTracksMap: Record<string, ResolvedArtistAudio>;
  initialArtistFilter?: string;
  onToggleSaveConcert: (concertId: string) => void;
  onSelectArtistById: (artistId: string, artistName: string) => void;
  onUpdateLocation: (city: string, country: string) => void;
}

export function ConcertsPage({
  concerts,
  artists,
  preferences,
  artistTracksMap,
  initialArtistFilter = '',
  onToggleSaveConcert,
  onSelectArtistById,
  onUpdateLocation,
}: ConcertsPageProps) {
  const [scopeTab, setScopeTab] = useState<'near' | 'international' | 'saved'>('near');
  const [countryFilter, setCountryFilter] = useState('All');
  const [artistFilter, setArtistFilter] = useState(initialArtistFilter || 'All');
  const [genreFilter, setGenreFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<'all' | 'q1' | 'q2'>('all');
  const [followedOnly, setFollowedOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [liveEvents, setLiveEvents] = useState<Concert[]>([]);
  const [feedNotice, setFeedNotice] = useState<string>(
    'Sample concert schedule shown for demonstration. Configure Ticketmaster API for live confirmed dates.'
  );
  const [feedSource, setFeedSource] = useState<'demo' | 'ticketmaster'>('demo');

  useEffect(() => {
    if (initialArtistFilter) {
      setArtistFilter(initialArtistFilter);
      const hasLocal = concerts.some(
        (c) =>
          c.artistName.toLowerCase() === initialArtistFilter.toLowerCase() &&
          (c.city.toLowerCase() === preferences.city.toLowerCase() ||
            c.country.toLowerCase() === preferences.country.toLowerCase())
      );
      setScopeTab(hasLocal ? 'near' : 'international');
    }
  }, [initialArtistFilter, concerts, preferences.city, preferences.country]);

  useEffect(() => {
    let cancelled = false;
    const loadConcerts = async () => {
      try {
        const params = new URLSearchParams({
          city: preferences.city,
        });
        const res = await fetch(`/api/concerts?${params.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          source: 'demo' | 'ticketmaster';
          notice: string;
          events: Concert[];
        };
        if (cancelled) return;
        setFeedSource(data.source);
        if (data.notice) setFeedNotice(data.notice);
        if (data.events && data.events.length > 0) {
          setLiveEvents(data.events);
        }
      } catch {
        // Keep demo schedule notice
      }
    };
    loadConcerts();
    return () => {
      cancelled = true;
    };
  }, [preferences.city]);

  const combinedConcerts = useMemo(() => {
    return liveEvents.length > 0 ? [...liveEvents, ...concerts] : concerts;
  }, [liveEvents, concerts]);

  const followedSet = useMemo(
    () => new Set(preferences.followedArtistIds),
    [preferences.followedArtistIds]
  );

  const uniqueCountries = useMemo(() => {
    const set = new Set<string>();
    combinedConcerts.forEach((c) => {
      if (c.country.toLowerCase() !== preferences.country.toLowerCase()) {
        set.add(c.country);
      }
    });
    return ['All', ...Array.from(set).sort()];
  }, [combinedConcerts, preferences.country]);

  const uniqueArtists = useMemo(() => {
    const names = Array.from(new Set(combinedConcerts.map((c) => c.artistName))).sort();
    return ['All', ...names];
  }, [combinedConcerts]);

  const filteredConcerts = useMemo(() => {
    const userCity = preferences.city.trim().toLowerCase();
    const userCountry = preferences.country.trim().toLowerCase();

    const list = combinedConcerts.filter((concert) => {
      const matchesCityOrCountry =
        concert.city.toLowerCase() === userCity ||
        concert.country.toLowerCase() === userCountry;

      if (scopeTab === 'near' && !matchesCityOrCountry) return false;
      if (scopeTab === 'international' && concert.country.toLowerCase() === userCountry) {
        return false;
      }
      if (scopeTab === 'saved' && !preferences.savedConcertIds.includes(concert.id)) {
        return false;
      }

      if (scopeTab === 'international' && countryFilter !== 'All' && concert.country !== countryFilter) {
        return false;
      }
      if (artistFilter !== 'All' && concert.artistName !== artistFilter) {
        return false;
      }
      if (genreFilter !== 'All' && concert.genre !== genreFilter) {
        return false;
      }
      if (dateFilter === 'q1' && concert.date > '2027-03-31') {
        return false;
      }
      if (dateFilter === 'q2' && concert.date <= '2027-03-31') {
        return false;
      }
      if (followedOnly) {
        const isFollowed =
          followedSet.has(concert.artistId) ||
          artists.some(
            (a) =>
              followedSet.has(a.id) &&
              a.name.toLowerCase() === concert.artistName.toLowerCase()
          );
        if (!isFollowed) return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      const aFollowed = followedSet.has(a.artistId) ? 1 : 0;
      const bFollowed = followedSet.has(b.artistId) ? 1 : 0;
      if (aFollowed !== bFollowed) return bFollowed - aFollowed;
      return a.date.localeCompare(b.date);
    });
  }, [
    combinedConcerts,
    preferences.city,
    preferences.country,
    preferences.savedConcertIds,
    scopeTab,
    countryFilter,
    artistFilter,
    genreFilter,
    dateFilter,
    followedOnly,
    followedSet,
    artists,
  ]);

  const groupedByCountry = useMemo(() => {
    const groups = new Map<string, Concert[]>();
    for (const c of filteredConcerts) {
      const key = `${c.country} · ${c.region}`;
      const existing = groups.get(key) ?? [];
      existing.push(c);
      groups.set(key, existing);
    }
    return Array.from(groups.entries());
  }, [filteredConcerts]);

  const renderConcertCard = (concert: Concert) => {
    const isSaved = preferences.savedConcertIds.includes(concert.id);
    const isFollowedArtist = followedSet.has(concert.artistId);
    const resolvedImage =
      artistTracksMap[concert.artistId]?.artistImageUrl ||
      concert.image ||
      '/src/assets/images/concert_arena_hero_1797594605581.jpg';

    return (
      <article
        key={concert.id}
        className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white transition-all hover:border-[#A5E8F5] hover:shadow-md"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[#152B3A]">
          <img
            src={resolvedImage}
            alt={`${concert.artistName} live at ${concert.venue}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[50%_18%]"
          />

          <div className="absolute top-3 right-3">
            <button
              type="button"
              onClick={() => onToggleSaveConcert(concert.id)}
              aria-label={isSaved ? 'Remove saved concert' : 'Save concert to favourites'}
              className={`flex h-10 w-10 items-center justify-center rounded-xl backdrop-blur-md transition-colors ${
                isSaved
                  ? 'bg-[#55CBEA] text-[#152B3A]'
                  : 'bg-[#152B3A]/60 text-white hover:bg-[#152B3A]/85'
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-4 p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#0E8FA8]">
              <span className="font-medium">{concert.genre}</span>
              {isFollowedArtist && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#152B3A]">Following</span>
                </>
              )}
              {concert.isSampleData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4B6475]">Sample Schedule</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectArtistById(concert.artistId, concert.artistName)}
              className="block text-left font-display text-lg font-bold text-[#152B3A] hover:text-[#0E8FA8]"
            >
              {concert.artistName}
            </button>

            <h3 className="text-sm font-medium text-[#4B6475]">
              {concert.title}
            </h3>

            <div className="space-y-1 pt-1 text-xs text-[#4B6475]">
              <p className="flex items-center gap-2 font-mono tabular-nums">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
                <span>{concert.date}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
                <span className="truncate">
                  {concert.venue} · {concert.city}, {concert.country}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#EAF1F4] pt-3">
            <div>
              <p className="text-[11px] text-[#4B6475]">Tickets from</p>
              <p className="font-display text-sm font-bold text-[#152B3A] tabular-nums">
                {concert.priceLabel}
              </p>
            </div>

            <a
              href={concert.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#152B3A] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#1E3D52] sm:min-h-[40px]"
            >
              <span>{concert.isSampleData ? 'Explore Tickets' : 'Buy Tickets'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </article>
    );
  };

  const activeFilterCount =
    (countryFilter !== 'All' && scopeTab === 'international' ? 1 : 0) +
    (artistFilter !== 'All' ? 1 : 0) +
    (genreFilter !== 'All' ? 1 : 0) +
    (dateFilter !== 'all' ? 1 : 0) +
    (followedOnly ? 1 : 0);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 sm:space-y-6 2xl:max-w-[1440px]">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#152B3A] sm:text-3xl">
            Concerts &amp; Live Dates
          </h1>
          <p className="mt-1 text-sm text-[#4B6475]">
            Prioritising artists you follow near{' '}
            <span className="font-medium text-[#152B3A]">
              {preferences.city}, {preferences.country}
            </span>{' '}
            and worldwide.
          </p>
        </div>

        {/* Scope Segmented Tabs */}
        <div className="grid w-full grid-cols-3 items-center gap-1 rounded-xl border border-[#EAF1F4] bg-white p-1 sm:flex sm:w-auto sm:self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setScopeTab('near')}
            className={`min-h-[42px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-[38px] sm:px-3.5 ${
              scopeTab === 'near'
                ? 'bg-[#55CBEA] text-[#152B3A]'
                : 'text-[#4B6475] hover:text-[#152B3A]'
            }`}
          >
            Near You
          </button>
          <button
            type="button"
            onClick={() => setScopeTab('international')}
            className={`min-h-[42px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-[38px] sm:px-3.5 ${
              scopeTab === 'international'
                ? 'bg-[#55CBEA] text-[#152B3A]'
                : 'text-[#4B6475] hover:text-[#152B3A]'
            }`}
          >
            International
          </button>
          <button
            type="button"
            onClick={() => setScopeTab('saved')}
            className={`min-h-[42px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold whitespace-nowrap tabular-nums transition-colors sm:min-h-[38px] sm:px-3.5 ${
              scopeTab === 'saved'
                ? 'bg-[#152B3A] text-white'
                : 'text-[#4B6475] hover:text-[#152B3A]'
            }`}
          >
            Saved ({preferences.savedConcertIds.length})
          </button>
        </div>
      </div>

      {/* Honest Data Source Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#DCE8EE] bg-white px-4 py-3 text-xs text-[#4B6475]">
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0E8FA8] sm:mt-0" />
          <span>{feedNotice}</span>
        </div>
        <span className="font-mono text-[11px] text-[#0E8FA8]">
          {feedSource === 'ticketmaster' ? 'Ticketmaster Live' : 'Demo Schedule'}
        </span>
      </div>

      {/* Mobile Collapsible Filter Trigger */}
      <div className="sm:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-[#EAF1F4] bg-white px-4 py-2.5 text-xs font-semibold text-[#152B3A]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0E8FA8]" />
            <span>
              Filter Concerts{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </span>
          {mobileFiltersOpen ? (
            <ChevronUp className="h-4 w-4 text-[#4B6475]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#4B6475]" />
          )}
        </button>
      </div>

      {/* Filters Toolbar */}
      <div
        className={`${
          mobileFiltersOpen ? 'grid grid-cols-1' : 'hidden sm:grid'
        } gap-3 rounded-2xl border border-[#EAF1F4] bg-white p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5`}
      >
        {scopeTab === 'international' ? (
          <label className="block min-w-0">
            <span className="text-[11px] font-medium text-[#4B6475]">Country</span>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="mt-1 h-11 w-full max-w-full min-w-0 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-xs font-medium text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
            >
              {uniqueCountries.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Countries' : c}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block min-w-0">
            <span className="text-[11px] font-medium text-[#4B6475]">Your City</span>
            <select
              value={`${preferences.city}::${preferences.country}`}
              onChange={(e) => {
                const [c, co] = e.target.value.split('::');
                if (c && co) onUpdateLocation(c, co);
              }}
              className="mt-1 h-11 w-full max-w-full min-w-0 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-xs font-medium text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
            >
              <option value={`${preferences.city}::${preferences.country}`}>
                {preferences.city}, {preferences.country}
              </option>
              <option value="Barcelona::Spain">Barcelona, Spain</option>
              <option value="Madrid::Spain">Madrid, Spain</option>
              <option value="London::United Kingdom">London, United Kingdom</option>
              <option value="Paris::France">Paris, France</option>
              <option value="Berlin::Germany">Berlin, Germany</option>
              <option value="New York::United States">New York, United States</option>
              <option value="Los Angeles::United States">Los Angeles, United States</option>
              <option value="Tokyo::Japan">Tokyo, Japan</option>
              <option value="Seoul::South Korea">Seoul, South Korea</option>
            </select>
          </label>
        )}

        <label className="block min-w-0">
          <span className="text-[11px] font-medium text-[#4B6475]">Artist</span>
          <select
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            className="mt-1 h-11 w-full max-w-full min-w-0 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-xs font-medium text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
          >
            {uniqueArtists.map((a) => (
              <option key={a} value={a}>
                {a === 'All' ? 'All Artists' : a}
              </option>
            ))}
          </select>
        </label>

        <label className="block min-w-0">
          <span className="text-[11px] font-medium text-[#4B6475]">Genre</span>
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="mt-1 h-11 w-full max-w-full min-w-0 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-xs font-medium text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
          >
            <option value="All">All Genres</option>
            {MUSIC_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <label className="block min-w-0">
          <span className="text-[11px] font-medium text-[#4B6475]">Date Window</span>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | 'q1' | 'q2')}
            className="mt-1 h-11 w-full max-w-full min-w-0 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-xs font-medium text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
          >
            <option value="all">All Upcoming Dates</option>
            <option value="q1">Feb – Mar 2027</option>
            <option value="q2">Apr – Jun 2027</option>
          </select>
        </label>

        <div className="flex min-w-0 items-end sm:col-span-2 md:col-span-1">
          <button
            type="button"
            onClick={() => setFollowedOnly((prev) => !prev)}
            className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors sm:h-10 ${
              followedOnly
                ? 'border-[#55CBEA] bg-[#A5E8F5]/35 text-[#152B3A]'
                : 'border-[#DCE8EE] bg-[#F7FBFD] text-[#4B6475] hover:text-[#152B3A]'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Followed Only</span>
          </button>
        </div>
      </div>

      {/* Results Area */}
      {filteredConcerts.length === 0 ? (
        <div className="rounded-3xl border border-[#EAF1F4] bg-white p-12 text-center">
          <Globe className="mx-auto h-8 w-8 text-[#55CBEA]" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#152B3A]">
            No concerts match these filters
          </h2>
          <p className="mt-1.5 text-sm text-[#4B6475]">
            {scopeTab === 'near'
              ? `Try switching to International dates or clearing your active filters.`
              : 'Reset filters or save concerts using the heart icon on any date.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setArtistFilter('All');
                setGenreFilter('All');
                setCountryFilter('All');
                setDateFilter('all');
                setFollowedOnly(false);
              }}
              className="min-h-[40px] rounded-xl border border-[#DCE8EE] bg-white px-4 py-2 text-xs font-semibold text-[#152B3A] hover:bg-[#F7FBFD]"
            >
              Reset Filters
            </button>
            {scopeTab === 'near' && (
              <button
                type="button"
                onClick={() => setScopeTab('international')}
                className="min-h-[40px] rounded-xl bg-[#55CBEA] px-4 py-2 text-xs font-semibold text-[#152B3A] hover:bg-[#41BFE2]"
              >
                Browse International
              </button>
            )}
          </div>
        </div>
      ) : scopeTab === 'international' ? (
        <div className="space-y-8">
          {groupedByCountry.map(([groupLabel, items]) => (
            <section key={groupLabel} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#EAF1F4] pb-2">
                <h2 className="font-display text-base font-bold text-[#152B3A]">
                  {groupLabel}
                </h2>
                <span className="font-mono text-xs text-[#4B6475] tabular-nums">
                  {items.length} {items.length === 1 ? 'date' : 'dates'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4">
                {items.map(renderConcertCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredConcerts.map(renderConcertCard)}
        </div>
      )}
    </div>
  );
}
