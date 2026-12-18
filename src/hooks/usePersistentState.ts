import { useState, useEffect, useCallback, useRef } from 'react';
import { DistributionConfig, UserPreferences } from '../types';

const STORAGE_KEY = 'aura_user_preferences_v1';

export const DEFAULT_DISTRIBUTION_CONFIG: DistributionConfig = {
  similar: 0.4,
  related: 0.3,
  favouriteGenre: 0.2,
  unexpected: 0.1,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  username: '',
  city: '',
  country: '',
  preferredGenres: [],
  followedArtistIds: [],
  dislikedArtistIds: [],
  discoveredArtistIds: [],
  savedConcertIds: [],
  interactionHistory: [],
  distributionConfig: DEFAULT_DISTRIBUTION_CONFIG,
  onboardingCompleted: false,
  autoPreview: false,
  reducedMotion: false,
  accentTheme: 'studio',
};

export function useUserPreferences() {
  const skipPersistRef = useRef(false);

  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        skipPersistRef.current = true;
        return DEFAULT_PREFERENCES;
      }
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        ...DEFAULT_PREFERENCES,
        ...parsed,
        preferredGenres: Array.isArray(parsed.preferredGenres)
          ? parsed.preferredGenres
          : [],
        followedArtistIds: Array.isArray(parsed.followedArtistIds)
          ? parsed.followedArtistIds
          : [],
        dislikedArtistIds: Array.isArray(parsed.dislikedArtistIds)
          ? parsed.dislikedArtistIds
          : [],
        discoveredArtistIds: Array.isArray(parsed.discoveredArtistIds)
          ? parsed.discoveredArtistIds
          : [],
        savedConcertIds: Array.isArray(parsed.savedConcertIds)
          ? parsed.savedConcertIds
          : [],
        interactionHistory: Array.isArray(parsed.interactionHistory)
          ? parsed.interactionHistory
          : [],
        distributionConfig: parsed.distributionConfig
          ? { ...DEFAULT_DISTRIBUTION_CONFIG, ...parsed.distributionConfig }
          : DEFAULT_DISTRIBUTION_CONFIG,
      };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  });

  useEffect(() => {
    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore quota errors in restricted storage modes
    }
  }, [preferences]);

  const updatePreferences = useCallback(
    (updater: Partial<UserPreferences> | ((prev: UserPreferences) => UserPreferences)) => {
      skipPersistRef.current = false;
      setPreferences((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
      );
    },
    []
  );

  const resetAllPreferences = useCallback(() => {
    skipPersistRef.current = true;
    try {
      window.localStorage.clear();
    } catch {
      // Ignore storage access errors
    }
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  return { preferences, updatePreferences, resetAllPreferences };
}
