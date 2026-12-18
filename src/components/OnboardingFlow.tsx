import { useState, useMemo } from 'react';
import { MapPin, Music2, Check, ArrowRight, ArrowLeft, User, Search } from 'lucide-react';
import { ARTISTS_CATALOG, MUSIC_GENRES } from '../data/artists';
import { POPULAR_CITIES } from '../data/concerts';

interface OnboardingFlowProps {
  initialUsername: string;
  initialCity: string;
  initialCountry: string;
  initialGenres: string[];
  initialFollowedIds: string[];
  onComplete: (payload: {
    username: string;
    city: string;
    country: string;
    preferredGenres: string[];
    followedArtistIds: string[];
  }) => void;
}

export function OnboardingFlow({
  initialUsername,
  initialCity,
  initialCountry,
  initialGenres,
  initialFollowedIds,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [username, setUsername] = useState(
    initialUsername && initialUsername !== 'Alex Mercer' ? initialUsername : ''
  );
  const [city, setCity] = useState(initialCity || '');
  const [country, setCountry] = useState(initialCountry || '');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(initialGenres);
  const [selectedArtists, setSelectedArtists] = useState<string[]>(initialFollowedIds);
  const [artistSearch, setArtistSearch] = useState('');

  const seedableArtists = useMemo(() => {
    const q = artistSearch.trim().toLowerCase();
    const list = ARTISTS_CATALOG.filter((artist) => {
      if (q) {
        return (
          artist.name.toLowerCase().includes(q) ||
          artist.primaryGenre.toLowerCase().includes(q) ||
          artist.subgenres.some((sg) => sg.toLowerCase().includes(q))
        );
      }
      if (selectedGenres.length === 0) return artist.popularity >= 82;
      return artist.genres.some((g) => selectedGenres.includes(g));
    });

    return [...list]
      .sort((a, b) => {
        const aSelected = selectedArtists.includes(a.id) ? 1 : 0;
        const bSelected = selectedArtists.includes(b.id) ? 1 : 0;
        if (aSelected !== bSelected) return bSelected - aSelected;
        return b.popularity - a.popularity;
      })
      .slice(0, 42);
  }, [artistSearch, selectedGenres, selectedArtists]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const toggleArtist = (id: string) => {
    setSelectedArtists((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    onComplete({
      username: username.trim() || 'Music Explorer',
      city: city.trim() || 'Barcelona',
      country: country.trim() || 'Spain',
      preferredGenres:
        selectedGenres.length > 0 ? selectedGenres : ['Hip-Hop & Trap', 'Alternative Pop'],
      followedArtistIds: selectedArtists,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#152B3A]/45 p-3 sm:p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-x-hidden overflow-y-auto rounded-3xl border border-[#DCE8EE] bg-white shadow-xl">
        {/* Progress Header */}
        <div className="flex items-center justify-between border-b border-[#EAF1F4] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold tracking-tight text-[#152B3A]">
              AURA
            </span>
            <span className="text-xs text-[#4B6475]">
              Step <span className="font-mono tabular-nums">{step}</span> of 3
            </span>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            className="min-h-[40px] px-3 text-xs font-medium text-[#4B6475] transition-colors hover:text-[#152B3A]"
          >
            Skip setup
          </button>
        </div>

        {/* Step Bar */}
        <div className="grid grid-cols-3 gap-1 bg-[#EAF1F4] px-4 py-1.5 sm:px-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 rounded-full transition-colors ${
                s <= step ? 'bg-[#55CBEA]' : 'bg-[#D3E2E9]'
              }`}
            />
          ))}
        </div>

        <div className="p-5 sm:p-8">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#152B3A]">
                  Create your AURA profile
                </h2>
                <p className="mt-1.5 text-sm text-[#4B6475]">
                  Enter your name and location to personalize recommendations and nearby concerts.
                </p>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#152B3A]">Your Name</span>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4B6475]" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your name (e.g. Joan, Sofia...)"
                    className="h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] pr-3 pl-10 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
                  />
                </div>
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className="text-xs font-medium text-[#152B3A]">City</span>
                  <div className="relative mt-1.5">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4B6475]" />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Barcelona"
                      className="h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] pr-3 pl-10 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
                    />
                  </div>
                </label>

                <label className="block min-w-0">
                  <span className="text-xs font-medium text-[#152B3A]">Country</span>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Spain"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] px-3.5 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-medium text-[#4B6475]">Quick select a city</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((item) => {
                    const active =
                      city.toLowerCase() === item.city.toLowerCase() &&
                      country.toLowerCase() === item.country.toLowerCase();
                    return (
                      <button
                        key={item.city}
                        type="button"
                        onClick={() => {
                          setCity(item.city);
                          setCountry(item.country);
                        }}
                        className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#55CBEA] bg-[#A5E8F5]/35 text-[#152B3A]'
                            : 'border-[#EAF1F4] bg-[#F7FBFD] text-[#4B6475] hover:border-[#C5DCE6] hover:text-[#152B3A]'
                        }`}
                      >
                        {item.city} · {item.country}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#152B3A]">
                  Select your core genres
                </h2>
                <p className="mt-1.5 text-sm text-[#4B6475]">
                  Pick as many styles as you enjoy. AURA adapts as you swipe.
                </p>
              </div>

              <div className="grid max-h-[310px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {MUSIC_GENRES.map((genre) => {
                  const active = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`flex min-h-[48px] min-w-0 items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors sm:px-4 ${
                        active
                          ? 'border-[#55CBEA] bg-[#A5E8F5]/30 text-[#152B3A]'
                          : 'border-[#EAF1F4] bg-[#F7FBFD] text-[#4B6475] hover:border-[#C5DCE6] hover:text-[#152B3A]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Music2 className={`h-4 w-4 shrink-0 ${active ? 'text-[#0E8FA8]' : 'text-[#7A94A5]'}`} />
                        <span className="truncate">{genre}</span>
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-[#0E8FA8]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#152B3A]">
                  Seed your discovery engine
                </h2>
                <p className="mt-1.5 text-sm text-[#4B6475]">
                  Search or pick from {ARTISTS_CATALOG.length} artists so your first recommendations hit close to home.
                </p>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4B6475]" />
                <input
                  type="search"
                  value={artistSearch}
                  onChange={(e) => setArtistSearch(e.target.value)}
                  placeholder="Search any artist, genre, or subgenre..."
                  className="h-11 w-full rounded-xl border border-[#DCE8EE] bg-[#F7FBFD] pr-3 pl-10 text-sm text-[#152B3A] focus:border-[#55CBEA] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid max-h-[280px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 min-[360px]:grid-cols-2 sm:grid-cols-3">
                {seedableArtists.map((artist) => {
                  const active = selectedArtists.includes(artist.id);
                  return (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => toggleArtist(artist.id)}
                      className={`flex min-h-[56px] min-w-0 flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-[#55CBEA] bg-[#A5E8F5]/30 text-[#152B3A]'
                          : 'border-[#EAF1F4] bg-[#F7FBFD] text-[#152B3A] hover:border-[#C5DCE6]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center justify-between gap-2">
                        <span className="truncate font-display text-sm font-semibold">
                          {artist.name}
                        </span>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#0E8FA8]" />}
                      </div>
                      <span className="mt-1 truncate text-[11px] text-[#4B6475]">
                        {artist.primaryGenre}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#EAF1F4] pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE8EE] px-4 py-2 text-sm font-medium text-[#152B3A] transition-colors hover:bg-[#F7FBFD]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#55CBEA] px-5 py-2.5 text-sm font-semibold text-[#152B3A] transition-colors hover:bg-[#41BFE2]"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#152B3A] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3D52]"
              >
                <span>Enter AURA</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
