import { useState, useEffect } from 'react';
import {
  MapPin,
  Sliders,
  RotateCcw,
  Terminal,
  ChevronDown,
  ChevronUp,
  Check,
  Trash2,
} from 'lucide-react';
import { AccentThemeMode, UserPreferences } from '../types';
import { MUSIC_GENRES } from '../data/artists';

interface SettingsPageProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onReopenOnboarding: () => void;
  onResetAll: () => void;
}

interface HealthResponse {
  status: string;
  uptimeSeconds: number;
  musicProvider: string;
  concertsProvider: string;
  cachedArtists: number;
  timestamp: string;
}

const ACCENT_MODES: Array<{
  id: AccentThemeMode;
  label: string;
  hint: string;
  swatch: string;
}> = [
  {
    id: 'studio',
    label: 'Studio Pure',
    hint: 'Signature aqua acoustic finish',
    swatch: '#55CBEA',
  },
  {
    id: 'horizon',
    label: 'Horizon Aero',
    hint: 'Precision motorsport gauge trim',
    swatch: '#36B9DF',
  },
  {
    id: 'vice',
    label: 'Vice Dusk',
    hint: 'Coastal twilight gradient cue',
    swatch: '#48BFE3',
  },
  {
    id: 'voxel',
    label: 'Voxel Grid',
    hint: 'Stepped block audio meter',
    swatch: '#2BB3D9',
  },
];

export function SettingsPage({
  preferences,
  onUpdatePreferences,
  onReopenOnboarding,
  onResetAll,
}: SettingsPageProps) {
  const [city, setCity] = useState(preferences.city);
  const [country, setCountry] = useState(preferences.country);
  const [username, setUsername] = useState(preferences.username);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Discreet Developer / Backend Inspector state
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [healthData, setHealthData] = useState<HealthResponse | null>(null);

  useEffect(() => {
    if (!inspectorOpen) return;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: HealthResponse) => setHealthData(data))
      .catch(() => setHealthData(null));
  }, [inspectorOpen]);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePreferences({
      username: username.trim() || 'Alex Mercer',
      city: city.trim() || 'Barcelona',
      country: country.trim() || 'Spain',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const toggleGenre = (genre: string) => {
    const exists = preferences.preferredGenres.includes(genre);
    onUpdatePreferences({
      preferredGenres: exists
        ? preferences.preferredGenres.filter((g) => g !== genre)
        : [...preferences.preferredGenres, genre],
    });
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-6 2xl:max-w-5xl">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#152B3A] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#4B6475]">
          Manage your location, music preferences, playback behaviour, and stored profile data.
        </p>
      </div>

      {/* Account & Location Form */}
      <form
        onSubmit={handleSaveDetails}
        className="min-w-0 space-y-5 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#0E8FA8]" />
            <h2 className="font-display text-base font-bold text-[#152B3A]">
              Profile &amp; Concert Location
            </h2>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0E8FA8]">
              <Check className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block min-w-0">
            <span className="text-xs font-medium text-[#4B6475]">Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3.5 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block min-w-0">
            <span className="text-xs font-medium text-[#4B6475]">City</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3.5 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block min-w-0">
            <span className="text-xs font-medium text-[#4B6475]">Country</span>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3.5 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-[#152B3A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E3D52] sm:w-auto sm:min-h-[42px]"
          >
            Update Location &amp; Name
          </button>
        </div>
      </form>

      {/* Preferred Genres */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-[#152B3A]">
          Discovery Genre Weights
        </h2>
        <p className="mt-1 text-xs text-[#4B6475]">
          Selected genres receive higher priority in your Discover stack.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {MUSIC_GENRES.map((genre) => {
            const active = preferences.preferredGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-[40px] ${
                  active
                    ? 'border-[#55CBEA] bg-[#A5E8F5]/35 text-[#152B3A]'
                    : 'border-[#EAF1F4] bg-[#F7FBFD] text-[#4B6475] hover:border-[#C5DCE6]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Interface & Playback */}
      <section className="min-w-0 space-y-5 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Sliders className="h-4 w-4 text-[#0E8FA8]" />
          <h2 className="font-display text-base font-bold text-[#152B3A]">
            Playback &amp; Interface Calibration
          </h2>
        </div>

        <div className="divide-y divide-[#EAF1F4]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[#152B3A]">Reduced Card Motion</p>
              <p className="text-xs text-[#4B6475]">
                Minimize swipe transition animations for instant card switching.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.reducedMotion}
              onClick={() =>
                onUpdatePreferences({ reducedMotion: !preferences.reducedMotion })
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                preferences.reducedMotion ? 'bg-[#55CBEA]' : 'bg-[#DCE8EE]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  preferences.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="py-4">
            <p className="text-sm font-medium text-[#152B3A]">Player Surface Finish</p>
            <p className="mt-0.5 text-xs text-[#4B6475]">
              Choose a subtle micro-detail style for audio progress indicators.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-4">
              {ACCENT_MODES.map((mode) => {
                const active = preferences.accentTheme === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ accentTheme: mode.id })}
                    className={`min-w-0 rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#55CBEA] bg-[#A5E8F5]/25'
                        : 'border-[#EAF1F4] bg-[#F7FBFD] hover:border-[#C5DCE6]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-semibold text-[#152B3A]">
                        {mode.label}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: mode.swatch }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-[#4B6475]">{mode.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Data & Onboarding Controls */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-[#152B3A]">
          Session &amp; Storage
        </h2>
        <p className="mt-1 text-xs text-[#4B6475]">
          Your followed artists, swipes, saved concerts, and profile settings are saved locally in your browser.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReopenOnboarding}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-4 py-2 text-xs font-semibold text-[#152B3A] transition-colors hover:border-[#55CBEA] sm:w-auto sm:min-h-[42px]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0E8FA8]" />
            <span>Re-run Onboarding Wizard</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F2D0D0] bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] sm:w-auto sm:min-h-[42px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset app / Start from beginning</span>
            </button>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F2D0D0] bg-[#FEF2F2] px-3 py-2 sm:w-auto">
              <span className="text-xs font-medium text-[#991B1B]">
                Clear all data &amp; restart onboarding?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="min-h-[36px] rounded-lg bg-[#991B1B] px-3 py-1 text-xs font-semibold text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium text-[#4B6475] hover:text-[#152B3A]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Subtle Backend & API Inspector Easter Egg */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-[#EAF1F4] bg-white">
        <button
          type="button"
          onClick={() => setInspectorOpen((o) => !o)}
          className="flex w-full min-w-0 items-center justify-between gap-2 px-5 py-4 text-left sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-[#4B6475]">
            <Terminal className="h-4 w-4 shrink-0 text-[#0E8FA8]" />
            <span className="truncate">API &amp; Runtime Diagnostics</span>
          </div>
          {inspectorOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-[#4B6475]" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-[#4B6475]" />
          )}
        </button>

        {inspectorOpen && (
          <div className="border-t border-[#EAF1F4] bg-[#F7FBFD] px-5 py-4 font-mono text-xs text-[#152B3A] sm:px-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#4B6475]">Music Preview Endpoint</p>
                <p className="mt-0.5 break-all">{healthData?.musicProvider ?? '/api/music/artist'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#4B6475]">Concerts Provider</p>
                <p className="mt-0.5 break-words">{healthData?.concertsProvider ?? 'Sample Concert Schedule'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#4B6475]">Server Uptime / Cache</p>
                <p className="mt-0.5 break-words tabular-nums">
                  {healthData
                    ? `${healthData.uptimeSeconds}s uptime · ${healthData.cachedArtists} cached artists`
                    : 'Fetching /api/health...'}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#4B6475]">Local Preferences Schema</p>
                <p className="mt-0.5 break-words tabular-nums">
                  followed={preferences.followedArtistIds.length} · discovered={preferences.discoveredArtistIds.length}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
