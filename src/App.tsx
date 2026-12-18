import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Compass,
  Heart,
  Ticket,
  User,
  Settings,
  Volume2,
  Pause,
  Play,
  MapPin,
} from 'lucide-react';
import { AppSection, Artist, RecommendationBucket } from './types';
import { ARTISTS_CATALOG } from './data/artists';
import { SAMPLE_CONCERTS } from './data/concerts';
import { rankDiscoveryArtists } from './utils/recommendation';
import { useUserPreferences } from './hooks/usePersistentState';
import { useAudioPreview } from './hooks/useAudioPreview';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ArtistDetailDrawer } from './components/ArtistDetailDrawer';
import { DiscoverPage } from './pages/DiscoverPage';
import { FollowingPage } from './pages/FollowingPage';
import { ConcertsPage } from './pages/ConcertsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'following', label: 'Following', icon: Heart },
  { id: 'concerts', label: 'Concerts', icon: Ticket },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const { preferences, updatePreferences, resetAllPreferences } = useUserPreferences();
  const [activeSection, setActiveSection] = useState<AppSection>('discover');
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [concertArtistFilter, setConcertArtistFilter] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(!preferences.onboardingCompleted);
  const [onboardingKey, setOnboardingKey] = useState(0);

  const audio = useAudioPreview();

  const rankedArtists = useMemo(
    () => rankDiscoveryArtists(ARTISTS_CATALOG, preferences),
    [preferences]
  );

  const handleRequestAudio = useCallback(
    (artist: Artist) => {
      audio.fetchArtistPreviews(artist.id, artist.name, artist.featuredSong.title);
    },
    [audio.fetchArtistPreviews]
  );

  // Preload followed artists and concert artists selectively (never all 510 at once)
  useEffect(() => {
    if (activeSection === 'concerts') {
      const concertArtistIds = new Set(SAMPLE_CONCERTS.map((c) => c.artistId));
      ARTISTS_CATALOG.filter((a) => concertArtistIds.has(a.id)).forEach((artist) => {
        if (!audio.artistTracksMap[artist.id]) {
          audio.fetchArtistPreviews(artist.id, artist.name, artist.featuredSong.title);
        }
      });
    } else if (activeSection === 'profile' || activeSection === 'discover') {
      ARTISTS_CATALOG.filter((a) => preferences.followedArtistIds.includes(a.id))
        .slice(-12)
        .forEach((artist) => {
          if (!audio.artistTracksMap[artist.id]) {
            audio.fetchArtistPreviews(artist.id, artist.name, artist.featuredSong.title);
          }
        });
    }
  }, [activeSection, preferences.followedArtistIds, audio.artistTracksMap, audio.fetchArtistPreviews]);

  const handleLikeArtist = useCallback(
    (artistId: string, bucket?: RecommendationBucket) => {
      audio.stopPlayback();
      updatePreferences((prev) => ({
        ...prev,
        followedArtistIds: prev.followedArtistIds.includes(artistId)
          ? prev.followedArtistIds
          : [...prev.followedArtistIds, artistId],
        dislikedArtistIds: prev.dislikedArtistIds.filter((id) => id !== artistId),
        discoveredArtistIds: prev.discoveredArtistIds.includes(artistId)
          ? prev.discoveredArtistIds
          : [...prev.discoveredArtistIds, artistId],
        interactionHistory: [
          ...(prev.interactionHistory ?? []),
          { artistId, action: 'like', timestamp: Date.now(), bucket },
        ],
      }));
    },
    [audio, updatePreferences]
  );

  const handleDislikeArtist = useCallback(
    (artistId: string, bucket?: RecommendationBucket) => {
      audio.stopPlayback();
      updatePreferences((prev) => ({
        ...prev,
        dislikedArtistIds: prev.dislikedArtistIds.includes(artistId)
          ? prev.dislikedArtistIds
          : [...prev.dislikedArtistIds, artistId],
        discoveredArtistIds: prev.discoveredArtistIds.includes(artistId)
          ? prev.discoveredArtistIds
          : [...prev.discoveredArtistIds, artistId],
        interactionHistory: [
          ...(prev.interactionHistory ?? []),
          { artistId, action: 'dislike', timestamp: Date.now(), bucket },
        ],
      }));
    },
    [audio, updatePreferences]
  );

  const handleToggleFollow = useCallback(
    (artistId: string) => {
      updatePreferences((prev) => {
        const exists = prev.followedArtistIds.includes(artistId);
        return {
          ...prev,
          followedArtistIds: exists
            ? prev.followedArtistIds.filter((id) => id !== artistId)
            : [...prev.followedArtistIds, artistId],
          dislikedArtistIds: prev.dislikedArtistIds.filter((id) => id !== artistId),
          discoveredArtistIds: prev.discoveredArtistIds.includes(artistId)
            ? prev.discoveredArtistIds
            : [...prev.discoveredArtistIds, artistId],
        };
      });
    },
    [updatePreferences]
  );

  const handleResetDeck = useCallback(() => {
    updatePreferences({ dislikedArtistIds: [] });
  }, [updatePreferences]);

  const handleToggleSaveConcert = useCallback(
    (concertId: string) => {
      updatePreferences((prev) => {
        const exists = prev.savedConcertIds.includes(concertId);
        return {
          ...prev,
          savedConcertIds: exists
            ? prev.savedConcertIds.filter((id) => id !== concertId)
            : [...prev.savedConcertIds, concertId],
        };
      });
    },
    [updatePreferences]
  );

  const handleSelectArtistById = useCallback((artistId: string, artistName: string) => {
    const found =
      ARTISTS_CATALOG.find((a) => a.id === artistId) ??
      ARTISTS_CATALOG.find((a) => a.name.toLowerCase() === artistName.toLowerCase()) ??
      null;
    if (found) setSelectedArtist(found);
  }, []);

  const handleViewArtistConcerts = useCallback((artistName: string) => {
    setConcertArtistFilter(artistName);
    setActiveSection('concerts');
  }, []);

  const activeTrackInfo = audio.activeTrackInfo;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F7FBFD] text-[#152B3A]">
      {/* Onboarding Modal */}
      {showOnboarding && (
        <OnboardingFlow
          key={onboardingKey}
          initialUsername={preferences.username}
          initialCity={preferences.city}
          initialCountry={preferences.country}
          initialGenres={preferences.preferredGenres}
          initialFollowedIds={preferences.followedArtistIds}
          onComplete={({ username, city, country, preferredGenres, followedArtistIds }) => {
            updatePreferences({
              username,
              city,
              country,
              preferredGenres,
              followedArtistIds,
              discoveredArtistIds: Array.from(
                new Set([...preferences.discoveredArtistIds, ...followedArtistIds])
              ),
              onboardingCompleted: true,
            });
            setShowOnboarding(false);
          }}
        />
      )}

      {/* Mobile Compact Top Header (< 768px) */}
      <header className="sticky top-0 z-30 flex h-12 w-full items-center justify-between gap-2 border-b border-[#EAF1F4] bg-white/95 px-3.5 backdrop-blur-md md:hidden">
        <div className="flex shrink-0 items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
            <path
              d="M3 16 L10 5 L14 13 L21 7"
              fill="none"
              stroke="#55CBEA"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 19 L20 19"
              fill="none"
              stroke="#152B3A"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[#152B3A]">
            AURA
          </span>
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2">
          {activeTrackInfo && audio.isPlaying && (
            <button
              type="button"
              onClick={() => audio.stopPlayback()}
              aria-label={`Pause ${activeTrackInfo.title}`}
              className="flex min-h-[32px] max-w-[112px] min-w-0 items-center gap-1.5 rounded-lg bg-[#A5E8F5]/35 px-2 py-1 text-[11px] font-semibold text-[#152B3A]"
            >
              <Pause className="h-3 w-3 shrink-0 fill-current text-[#0E8FA8]" />
              <span className="truncate">{activeTrackInfo.title}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSection('concerts')}
            className="flex min-h-[36px] min-w-0 items-center gap-1 text-xs font-medium text-[#4B6475]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0E8FA8]" />
            <span className="max-w-[96px] truncate">{preferences.city || 'Location'}</span>
          </button>
        </div>
      </header>

      {/* Tablet Adaptive Top Navigation Bar (768px - 1279px) */}
      <header className="sticky top-0 z-30 hidden items-center justify-between gap-2 border-b border-[#EAF1F4] bg-white/95 px-4 py-2.5 backdrop-blur-md md:flex lg:gap-5 lg:px-6 lg:py-3 xl:hidden">
        <div className="flex shrink-0 items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
            <path
              d="M3 16 L10 5 L14 13 L21 7"
              fill="none"
              stroke="#55CBEA"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 19 L20 19"
              fill="none"
              stroke="#152B3A"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#152B3A]">
            AURA
          </span>
        </div>

        <nav aria-label="Tablet Navigation" className="flex items-center gap-0.5 lg:gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'concerts') setConcertArtistFilter('');
                  setActiveSection(item.id);
                }}
                className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors lg:gap-2 lg:px-3.5 ${
                  active
                    ? 'bg-[#A5E8F5]/35 font-semibold text-[#152B3A]'
                    : 'text-[#4B6475] hover:bg-[#F7FBFD] hover:text-[#152B3A]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#0E8FA8]' : 'text-[#6B8596]'}`} />
                <span>{item.label}</span>
                {item.id === 'following' && preferences.followedArtistIds.length > 0 && (
                  <span className="font-mono text-[11px] text-[#0E8FA8] tabular-nums">
                    {preferences.followedArtistIds.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {activeTrackInfo && audio.isPlaying && (
            <button
              type="button"
              onClick={() => audio.stopPlayback()}
              aria-label={`Pause ${activeTrackInfo.title}`}
              className="flex h-9 max-w-[115px] items-center gap-1.5 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-2.5 text-xs font-medium text-[#152B3A] lg:max-w-[170px]"
            >
              <Pause className="h-3.5 w-3.5 shrink-0 fill-current text-[#0E8FA8]" />
              <span className="truncate">{activeTrackInfo.title}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            aria-label="Open profile"
            className="flex items-center gap-2 rounded-xl border border-[#EAF1F4] bg-[#F7FBFD] p-1 transition-colors hover:border-[#55CBEA] lg:pr-2.5"
          >
            <img
              src="/src/assets/images/profile_headphones_avatar_1797595724057.jpg"
              alt={preferences.username || 'Profile'}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-lg object-cover"
            />
            <span className="hidden max-w-[96px] truncate text-xs font-semibold text-[#152B3A] lg:inline">
              {preferences.username || 'Profile'}
            </span>
          </button>
        </div>
      </header>

      <div className="flex min-h-screen w-full max-w-full">
        {/* Desktop Sidebar Navigation (1280px+) */}
        <aside className="hidden xl:sticky xl:top-0 xl:flex xl:h-screen xl:w-60 xl:shrink-0 xl:flex-col xl:justify-between xl:border-r xl:border-[#EAF1F4] xl:bg-white xl:p-5">
          <div className="space-y-8">
            <div className="flex items-center gap-2.5 px-2 pt-1">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
                <path
                  d="M3 16 L10 5 L14 13 L21 7"
                  fill="none"
                  stroke="#55CBEA"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 19 L20 19"
                  fill="none"
                  stroke="#152B3A"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-display text-xl font-extrabold tracking-tight text-[#152B3A]">
                AURA
              </span>
            </div>

            <nav aria-label="Primary Navigation" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'concerts') setConcertArtistFilter('');
                      setActiveSection(item.id);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#A5E8F5]/35 font-semibold text-[#152B3A]'
                        : 'text-[#4B6475] hover:bg-[#F7FBFD] hover:text-[#152B3A]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-[18px] w-[18px] ${
                          active ? 'text-[#0E8FA8]' : 'text-[#6B8596]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'following' && preferences.followedArtistIds.length > 0 && (
                      <span className="font-mono text-xs text-[#0E8FA8] tabular-nums">
                        {preferences.followedArtistIds.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3">
            {activeTrackInfo && audio.isPlaying && (
              <div className="rounded-2xl border border-[#DCE8EE] bg-[#F7FBFD] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#0E8FA8]">
                      <Volume2 className="h-3 w-3 shrink-0" />
                      <span>Playing Preview</span>
                    </p>
                    <p className="mt-0.5 truncate font-display text-xs font-semibold text-[#152B3A]">
                      {activeTrackInfo.title}
                    </p>
                    <p className="truncate text-[11px] text-[#4B6475]">
                      {activeTrackInfo.artistName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => audio.stopPlayback()}
                    aria-label="Pause active preview"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#152B3A] text-white hover:bg-[#1E3D52]"
                  >
                    {audio.isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveSection('profile')}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#EAF1F4] bg-[#F7FBFD] p-3 text-left transition-colors hover:border-[#A5E8F5]"
            >
              <img
                src="/src/assets/images/profile_headphones_avatar_1797595724057.jpg"
                alt={preferences.username}
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-xs font-semibold text-[#152B3A]">
                  {preferences.username}
                </p>
                <p className="truncate text-[11px] text-[#4B6475]">
                  {preferences.city}, {preferences.country}
                </p>
              </div>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="w-full min-w-0 flex-1 px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:py-6 xl:px-8 2xl:px-10">
          {activeSection === 'discover' && (
            <DiscoverPage
              rankedArtists={rankedArtists}
              allArtists={ARTISTS_CATALOG}
              preferences={preferences}
              artistTracksMap={audio.artistTracksMap}
              loadingArtists={audio.loadingArtists}
              activeTrackId={audio.activeTrackId}
              isPlaying={audio.isPlaying}
              currentTime={audio.currentTime}
              duration={audio.duration}
              audioError={audio.audioError}
              onLike={handleLikeArtist}
              onDislike={handleDislikeArtist}
              onResetDeck={handleResetDeck}
              onSelectArtist={(artist) => setSelectedArtist(artist)}
              onRequestAudio={handleRequestAudio}
              onPlayTrack={audio.togglePlay}
              onSeek={audio.seekTo}
              onOpenSettings={() => setActiveSection('settings')}
            />
          )}

          {activeSection === 'following' && (
            <FollowingPage
              artists={ARTISTS_CATALOG}
              concerts={SAMPLE_CONCERTS}
              followedArtistIds={preferences.followedArtistIds}
              artistTracksMap={audio.artistTracksMap}
              onRequestAudio={handleRequestAudio}
              onSelectArtist={(artist) => setSelectedArtist(artist)}
              onUnfollow={(id) =>
                updatePreferences((prev) => ({
                  ...prev,
                  followedArtistIds: prev.followedArtistIds.filter((a) => a !== id),
                }))
              }
              onViewArtistConcerts={handleViewArtistConcerts}
              onGoToDiscover={() => setActiveSection('discover')}
            />
          )}

          {activeSection === 'concerts' && (
            <ConcertsPage
              concerts={SAMPLE_CONCERTS}
              artists={ARTISTS_CATALOG}
              preferences={preferences}
              artistTracksMap={audio.artistTracksMap}
              initialArtistFilter={concertArtistFilter}
              onToggleSaveConcert={handleToggleSaveConcert}
              onSelectArtistById={handleSelectArtistById}
              onUpdateLocation={(city, country) => updatePreferences({ city, country })}
            />
          )}

          {activeSection === 'profile' && (
            <ProfilePage
              artists={ARTISTS_CATALOG}
              concerts={SAMPLE_CONCERTS}
              preferences={preferences}
              artistTracksMap={audio.artistTracksMap}
              onUpdatePreferences={(patch) => updatePreferences(patch)}
              onSelectArtist={(artist) => setSelectedArtist(artist)}
              onGoToConcerts={() => setActiveSection('concerts')}
              onCreateNewUser={() => {
                audio.stopPlayback();
                setSelectedArtist(null);
                setConcertArtistFilter('');
                resetAllPreferences();
                setOnboardingKey((k) => k + 1);
                setShowOnboarding(true);
                setActiveSection('discover');
              }}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsPage
              preferences={preferences}
              onUpdatePreferences={(patch) => updatePreferences(patch)}
              onReopenOnboarding={() => {
                setOnboardingKey((k) => k + 1);
                setShowOnboarding(true);
              }}
              onResetAll={() => {
                audio.stopPlayback();
                setSelectedArtist(null);
                setConcertArtistFilter('');
                resetAllPreferences();
                setOnboardingKey((k) => k + 1);
                setShowOnboarding(true);
                setActiveSection('discover');
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) with safe-area support */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid w-full grid-cols-5 items-center border-t border-[#EAF1F4] bg-white/95 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'concerts') setConcertArtistFilter('');
                setActiveSection(item.id);
              }}
              className={`flex h-full min-h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 transition-colors ${
                active ? 'text-[#0E8FA8]' : 'text-[#4B6475]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-[10px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Detailed Artist Modal / Drawer */}
      <ArtistDetailDrawer
        artist={selectedArtist}
        isFollowed={
          selectedArtist
            ? preferences.followedArtistIds.includes(selectedArtist.id)
            : false
        }
        concerts={SAMPLE_CONCERTS}
        savedConcertIds={preferences.savedConcertIds}
        resolvedAudio={selectedArtist ? audio.artistTracksMap[selectedArtist.id] : undefined}
        isLoadingAudio={selectedArtist ? Boolean(audio.loadingArtists[selectedArtist.id]) : false}
        activeTrackId={audio.activeTrackId}
        isPlaying={audio.isPlaying}
        currentTime={audio.currentTime}
        duration={audio.duration}
        audioError={audio.audioError}
        accentTheme={preferences.accentTheme}
        onClose={() => setSelectedArtist(null)}
        onToggleFollow={handleToggleFollow}
        onToggleSaveConcert={handleToggleSaveConcert}
        onRequestAudio={handleRequestAudio}
        onPlayTrack={audio.togglePlay}
        onSeek={audio.seekTo}
      />
    </div>
  );
}
