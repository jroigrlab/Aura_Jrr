import { useState } from 'react';
import { MapPin, Check, Edit3, Music2, Calendar, Compass, UserPlus } from 'lucide-react';
import { Artist, Concert, UserPreferences } from '../types';
import { MUSIC_GENRES } from '../data/artists';
import { computeUserTasteSummary } from '../utils/recommendation';
import { ArtistVisual } from '../components/ArtistVisual';
import { ResolvedArtistAudio } from '../hooks/useAudioPreview';

interface ProfilePageProps {
  artists: Artist[];
  concerts: Concert[];
  preferences: UserPreferences;
  artistTracksMap: Record<string, ResolvedArtistAudio>;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onSelectArtist: (artist: Artist) => void;
  onGoToConcerts: () => void;
  onCreateNewUser: () => void;
}

export function ProfilePage({
  artists,
  concerts,
  preferences,
  artistTracksMap,
  onUpdatePreferences,
  onSelectArtist,
  onGoToConcerts,
  onCreateNewUser,
}: ProfilePageProps) {
  const [editing, setEditing] = useState(false);
  const [usernameInput, setUsernameInput] = useState(preferences.username);
  const [cityInput, setCityInput] = useState(preferences.city);
  const [countryInput, setCountryInput] = useState(preferences.country);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const taste = computeUserTasteSummary(artists, preferences);
  const followedArtists = artists.filter((a) => preferences.followedArtistIds.includes(a.id));
  const savedConcerts = concerts.filter((c) => preferences.savedConcertIds.includes(c.id));

  const saveEdit = () => {
    onUpdatePreferences({
      username: usernameInput.trim() || 'Listener',
      city: cityInput.trim() || 'Barcelona',
      country: countryInput.trim() || 'Spain',
    });
    setEditing(false);
  };

  const toggleGenre = (genre: string) => {
    const exists = preferences.preferredGenres.includes(genre);
    const next = exists
      ? preferences.preferredGenres.filter((g) => g !== genre)
      : [...preferences.preferredGenres, genre];
    onUpdatePreferences({ preferredGenres: next });
  };

  const sonicAxes: Array<{ label: string; value: number }> = [
    { label: 'Energy', value: taste.profile.energy },
    { label: 'Atmosphere', value: taste.profile.atmosphere },
    { label: 'Electronic', value: taste.profile.electronic },
    { label: 'Melodic', value: taste.profile.melodic },
    { label: 'Experimental', value: taste.profile.experimental },
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 2xl:max-w-[1440px]">
      {/* Identity Header Card */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center md:gap-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#DCE8EE] bg-[#EAF1F4] sm:h-20 sm:w-20">
              {!avatarFailed ? (
                <img
                  src="/src/assets/images/profile_headphones_avatar_1797595724057.jpg"
                  alt={preferences.username}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#152B3A] font-display text-xl font-bold text-[#A5E8F5]">
                  {preferences.username.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="Username"
                    className="h-11 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-sm font-semibold text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
                  />
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="City"
                    className="h-11 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
                  />
                  <input
                    type="text"
                    value={countryInput}
                    onChange={(e) => setCountryInput(e.target.value)}
                    placeholder="Country"
                    className="h-11 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:outline-none sm:h-10"
                  />
                </div>
              ) : (
                <>
                  <h1 className="truncate font-display text-xl font-bold tracking-tight text-[#152B3A] sm:text-2xl">
                    {preferences.username}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4B6475]">
                    <MapPin className="h-4 w-4 shrink-0 text-[#0E8FA8]" />
                    <span className="truncate">
                      {preferences.city}, {preferences.country}
                    </span>
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {editing ? (
              <button
                type="button"
                onClick={saveEdit}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#55CBEA] px-4 py-2 text-sm font-semibold text-[#152B3A] hover:bg-[#41BFE2] sm:w-auto"
              >
                <Check className="h-4 w-4" />
                <span>Save Profile</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput(preferences.username);
                    setCityInput(preferences.city);
                    setCountryInput(preferences.country);
                    setEditing(true);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-4 py-2 text-xs font-medium whitespace-nowrap text-[#152B3A] transition-colors hover:border-[#55CBEA] sm:flex-initial sm:text-sm"
                >
                  <Edit3 className="h-4 w-4 text-[#0E8FA8]" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={onCreateNewUser}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#152B3A] px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-[#1E3D52] sm:flex-initial sm:text-sm"
                >
                  <UserPlus className="h-4 w-4 text-[#A5E8F5]" />
                  <span>Create New User</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#EAF1F4] pt-5 sm:mt-8 sm:gap-4 sm:pt-6">
          <div>
            <p className="text-[11px] text-[#4B6475] sm:text-xs">Followed Artists</p>
            <p className="mt-1 font-display text-xl font-bold text-[#152B3A] tabular-nums sm:text-2xl">
              {preferences.followedArtistIds.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#4B6475] sm:text-xs">Discovered</p>
            <p className="mt-1 font-display text-xl font-bold text-[#0E8FA8] tabular-nums sm:text-2xl">
              {preferences.discoveredArtistIds.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#4B6475] sm:text-xs">Saved Concerts</p>
            <p className="mt-1 font-display text-xl font-bold text-[#152B3A] tabular-nums sm:text-2xl">
              {preferences.savedConcertIds.length}
            </p>
          </div>
        </div>
      </section>

      {/* Taste Summary & Editable Genres */}
      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
        {/* Musical Taste Summary */}
        <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#152B3A]">
              Musical Taste Profile
            </h2>
            <span className="font-mono text-xs text-[#0E8FA8] tabular-nums">
              {Math.round(taste.learningConfidence * 100)}% Calibrated
            </span>
          </div>

          <p className="mt-3 font-display text-base font-semibold text-[#152B3A]">
            {taste.headline}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#4B6475]">{taste.description}</p>
          {taste.topSubgenres.length > 0 && (
            <p className="mt-2 text-xs font-medium text-[#0E8FA8]">
              {taste.topSubgenres.join(' · ')}
            </p>
          )}

          <div className="mt-6 space-y-3.5">
            {sonicAxes.map((axis) => (
              <div key={axis.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#152B3A]">{axis.label}</span>
                  <span className="font-mono font-semibold text-[#0E8FA8] tabular-nums">
                    {axis.value}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EAF1F4]">
                  <div
                    className="h-full rounded-full bg-[#55CBEA] transition-all duration-300"
                    style={{ width: `${axis.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Editable Musical Preferences */}
        <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#152B3A]">
              Musical Preferences
            </h2>
            <span className="text-xs text-[#4B6475]">Click to toggle</span>
          </div>
          <p className="mt-1 text-sm text-[#4B6475]">
            Adjust your preferred genres anytime to steer future Discover cards.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MUSIC_GENRES.map((genre) => {
              const active = preferences.preferredGenres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#55CBEA] bg-[#A5E8F5]/30 text-[#152B3A]'
                      : 'border-[#EAF1F4] bg-[#F7FBFD] text-[#4B6475] hover:border-[#C5DCE6] hover:text-[#152B3A]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Music2 className={`h-3.5 w-3.5 ${active ? 'text-[#0E8FA8]' : 'text-[#8DA4B2]'}`} />
                    <span>{genre}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-[#0E8FA8]" />}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Followed Artists & Saved Concerts Quick Lists */}
      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
        <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#152B3A]">
              Followed Artists
            </h2>
            <span className="font-mono text-xs text-[#4B6475] tabular-nums">
              {followedArtists.length}
            </span>
          </div>

          {followedArtists.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[#F7FBFD] p-4 text-xs text-[#4B6475]">
              <Compass className="h-4 w-4 shrink-0 text-[#0E8FA8]" />
              <span>Follow artists in Discover to see them listed here.</span>
            </div>
          ) : (
            <div className="divide-y divide-[#EAF1F4]">
              {followedArtists.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => onSelectArtist(artist)}
                  className="flex min-h-[52px] w-full min-w-0 items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[#F7FBFD]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                      <ArtistVisual
                        artist={artist}
                        imageUrl={artistTracksMap[artist.id]?.artistImageUrl}
                        aspectClass="h-full w-full"
                        compact
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-[#152B3A]">
                        {artist.name}
                      </p>
                      <p className="truncate text-xs text-[#4B6475]">{artist.primaryGenre}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#0E8FA8]">View</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#152B3A]">
              Saved Concerts
            </h2>
            <button
              type="button"
              onClick={onGoToConcerts}
              className="text-xs font-medium text-[#0E8FA8] hover:underline"
            >
              Browse all
            </button>
          </div>

          {savedConcerts.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[#F7FBFD] p-4 text-xs text-[#4B6475]">
              <Calendar className="h-4 w-4 text-[#0E8FA8]" />
              <span>Save upcoming concerts in the Concerts tab to track them here.</span>
            </div>
          ) : (
            <div className="divide-y divide-[#EAF1F4]">
              {savedConcerts.map((concert) => (
                <div
                  key={concert.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#152B3A]">
                      {concert.artistName} — {concert.city}
                    </p>
                    <p className="truncate text-xs text-[#4B6475]">
                      {concert.venue} · <span className="font-mono tabular-nums">{concert.date}</span>
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-[#0E8FA8] tabular-nums">
                    {concert.priceLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
