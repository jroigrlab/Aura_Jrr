export type AppSection = 'discover' | 'following' | 'concerts' | 'profile' | 'settings';

export type AccentThemeMode = 'studio' | 'horizon' | 'vice' | 'voxel';

export interface SonicProfile {
  energy: number;
  atmosphere: number;
  electronic: number;
  melodic: number;
  experimental: number;
}

export interface TrackItem {
  id: string;
  title: string;
  album: string;
  durationLabel: string;
  releaseYear: string;
  bpm: number;
  previewUrl?: string | null;
  artworkUrl?: string | null;
}

export type ArtistTier = 'mainstream' | 'mid-tier' | 'emerging';

export interface Artist {
  id: string;
  name: string;
  primaryGenre: string;
  genres: string[];
  subgenres: string[];
  styles: string[];
  soundCharacteristics: string[];
  moods: string[];
  vocalStyle: string;
  influences: string[];
  shortDescription: string;
  biography: string;
  popularity: number;
  monthlyListeners: string;
  origin: string;
  region: string;
  tier: ArtistTier;
  image?: string;
  sleevePalette: {
    base: string;
    accent: string;
    secondary: string;
  };
  featuredSong: TrackItem;
  popularSongs: TrackItem[];
  sonicProfile: SonicProfile;
  similarArtistIds: string[];
  relatedArtistIds: string[];
}

export interface Concert {
  id: string;
  artistId: string;
  artistName: string;
  title: string;
  date: string;
  venue: string;
  city: string;
  country: string;
  region: string;
  genre: string;
  priceLabel: string;
  ticketUrl: string;
  image?: string;
  isSampleData: boolean;
}

export interface ResolvedTrack {
  id: string;
  title: string;
  album: string;
  previewUrl: string | null;
  artworkUrl: string | null;
  durationMs: number;
  releaseYear: string;
  externalUrl: string | null;
}

export interface LivePreviewResult {
  source: 'itunes' | 'deezer' | 'demo';
  artistName: string;
  artistImageUrl: string | null;
  featuredTrack: ResolvedTrack | null;
  tracks: ResolvedTrack[];
}

export type RecommendationBucket =
  | 'similar'
  | 'related'
  | 'favourite_genre'
  | 'unexpected';

export interface DistributionConfig {
  similar: number; // default 0.40
  related: number; // default 0.30
  favouriteGenre: number; // default 0.20
  unexpected: number; // default 0.10
}

export interface InteractionEvent {
  artistId: string;
  action: 'like' | 'dislike';
  timestamp: number;
  bucket?: RecommendationBucket;
}

export interface DynamicTasteProfile {
  genreWeights: Record<string, number>;
  subgenreWeights: Record<string, number>;
  styleWeights: Record<string, number>;
  soundWeights: Record<string, number>;
  moodWeights: Record<string, number>;
  vocalWeights: Record<string, number>;
  influenceWeights: Record<string, number>;
  sonicTarget: SonicProfile;
  sonicAvoidance: Partial<SonicProfile>;
  preferredTierBias: Record<ArtistTier, number>;
  totalLikes: number;
  totalDislikes: number;
  totalInteractions: number;
  learningConfidence: number; // 0 to 1, matures around 20-30 interactions
  adaptiveDistribution: DistributionConfig;
}

export interface UserPreferences {
  username: string;
  city: string;
  country: string;
  preferredGenres: string[];
  followedArtistIds: string[];
  dislikedArtistIds: string[];
  discoveredArtistIds: string[];
  savedConcertIds: string[];
  interactionHistory: InteractionEvent[];
  distributionConfig: DistributionConfig;
  onboardingCompleted: boolean;
  autoPreview: boolean;
  reducedMotion: boolean;
  accentTheme: AccentThemeMode;
}
