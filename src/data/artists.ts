import { Artist, ArtistTier, TrackItem } from '../types';
import afroJazzSoul from './artists/afro_jazz_soul.json';
import hiphopRap from './artists/hiphop_rap.json';
import hiphopTrapGlobal from './artists/hiphop_trap_global.json';
import indieDreamPop from './artists/indie_dream_pop.json';
import popAlt from './artists/pop_alt.json';
import rnbSoul from './artists/rnb_soul.json';
import rockPostpunk from './artists/rock_postpunk.json';
import urbanoLatin1 from './artists/urbano_latin_1.json';
import urbanoLatin2 from './artists/urbano_latin_2.json';

export const MUSIC_GENRES = [
  'Hip-Hop & Trap',
  'Reggaeton & Urbano',
  'R&B & Soul',
  'Alternative Pop',
  'Indie & Dream Pop',
  'Rock & Post-Punk',
  'Afrobeats & Amapiano',
  'Jazz & Acoustic Soul',
  'Synthwave & Electronic',
  'House & Club',
  'Psychedelic & Neo-Soul',
  'Experimental Rap',
  'K-Pop',
] as const;

const GENRE_PALETTES: Record<string, Array<{ base: string; accent: string; secondary: string }>> = {
  'Hip-Hop & Trap': [
    { base: '#152B3A', accent: '#55CBEA', secondary: '#24465C' },
    { base: '#122938', accent: '#75D5EE', secondary: '#2A5872' },
  ],
  'Reggaeton & Urbano': [
    { base: '#122938', accent: '#55CBEA', secondary: '#265874' },
    { base: '#152B3A', accent: '#76D7F0', secondary: '#2E5B75' },
  ],
  'R&B & Soul': [
    { base: '#1A3546', accent: '#A5E8F5', secondary: '#3D6F88' },
    { base: '#183244', accent: '#8AE0F5', secondary: '#497A94' },
  ],
  'Alternative Pop': [
    { base: '#122633', accent: '#7AD7F0', secondary: '#2E566E' },
    { base: '#152B3A', accent: '#55CBEA', secondary: '#3B6E85' },
  ],
  'Indie & Dream Pop': [
    { base: '#1C394B', accent: '#A5E8F5', secondary: '#4C7E96' },
    { base: '#163344', accent: '#8CE0F5', secondary: '#356880' },
  ],
  'Rock & Post-Punk': [
    { base: '#10212C', accent: '#6CD7F3', secondary: '#2A4A5E' },
    { base: '#142634', accent: '#55CBEA', secondary: '#34586E' },
  ],
  'Afrobeats & Amapiano': [
    { base: '#132D3E', accent: '#55CBEA', secondary: '#2A5C75' },
    { base: '#152B3A', accent: '#8AE0F5', secondary: '#2E627A' },
  ],
  'Jazz & Acoustic Soul': [
    { base: '#162D3D', accent: '#A5E8F5', secondary: '#356880' },
    { base: '#183244', accent: '#7AD7F0', secondary: '#45768C' },
  ],
  'Synthwave & Electronic': [
    { base: '#0E212E', accent: '#55CBEA', secondary: '#1D4258' },
    { base: '#112A39', accent: '#75D5EE', secondary: '#26617B' },
  ],
  'House & Club': [
    { base: '#112A39', accent: '#55CBEA', secondary: '#26617B' },
    { base: '#132D3E', accent: '#8AE0F5', secondary: '#2E627A' },
  ],
  'Psychedelic & Neo-Soul': [
    { base: '#152B3A', accent: '#A5E8F5', secondary: '#356880' },
    { base: '#173142', accent: '#7AD7F0', secondary: '#3D6F88' },
  ],
  'Experimental Rap': [
    { base: '#10212C', accent: '#6CD7F3', secondary: '#34586E' },
    { base: '#152B3A', accent: '#55CBEA', secondary: '#2D4F63' },
  ],
  'K-Pop': [
    { base: '#152B3A', accent: '#55CBEA', secondary: '#45768C' },
  ],
};

function pickSleevePalette(id: string, primaryGenre: string) {
  const options = GENRE_PALETTES[primaryGenre] ?? [
    { base: '#152B3A', accent: '#55CBEA', secondary: '#265874' },
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return options[hash % options.length];
}

interface RawArtistRecord {
  id: string;
  name: string;
  primaryGenre: string;
  genres?: string[];
  subgenres?: string[];
  styles?: string[];
  soundCharacteristics?: string[];
  moods?: string[];
  vocalStyle?: string;
  influences?: string[];
  shortDescription: string;
  biography: string;
  popularity: number;
  monthlyListeners: string;
  origin: string;
  region?: string;
  tier?: ArtistTier;
  image?: string;
  sleevePalette?: { base: string; accent: string; secondary: string };
  featuredSong: TrackItem;
  popularSongs?: TrackItem[];
  sonicProfile: Artist['sonicProfile'];
  similarArtistIds?: string[];
  relatedArtistIds?: string[];
}

const CORE_SUPPLEMENTAL_ARTISTS: RawArtistRecord[] = [
  {
    id: 'the-weeknd',
    name: 'The Weeknd',
    primaryGenre: 'Synthwave & Electronic',
    genres: ['Synthwave & Electronic', 'R&B & Soul', 'Alternative Pop'],
    subgenres: ['Dark Synth-Pop', 'Alternative R&B'],
    styles: ['Nocturnal Analog Synthwave', 'Stadium Falsetto R&B'],
    soundCharacteristics: ['analog-synths', 'gated-reverb', 'pulsing-bass', 'falsetto-hooks'],
    moods: ['nocturnal', 'cinematic', 'melancholic'],
    vocalStyle: 'soaring-dramatic-falsetto-tenor',
    influences: ['Michael Jackson', 'Prince', 'Depeche Mode'],
    shortDescription:
      'Nocturnal analog synth anthems paired with soaring falsetto and widescreen nocturnal drama.',
    biography:
      'Toronto icon Abel Tesfaye bridges moody alternative R&B and 1980s-inspired neon synth-pop. His discography balances precision-engineered club pulse with cinematic melancholy.',
    popularity: 99,
    monthlyListeners: '112.5M',
    origin: 'Toronto, Canada',
    region: 'North America',
    tier: 'mainstream',
    sleevePalette: { base: '#0E212E', accent: '#55CBEA', secondary: '#1D4258' },
    featuredSong: {
      id: 'tw-1',
      title: 'Blinding Lights',
      album: 'After Hours',
      durationLabel: '3:20',
      releaseYear: '2020',
      bpm: 171,
    },
    popularSongs: [
      { id: 'tw-1', title: 'Blinding Lights', album: 'After Hours', durationLabel: '3:20', releaseYear: '2020', bpm: 171 },
      { id: 'tw-2', title: 'Starboy', album: 'Starboy', durationLabel: '3:50', releaseYear: '2016', bpm: 186 },
      { id: 'tw-3', title: 'After Hours', album: 'After Hours', durationLabel: '6:01', releaseYear: '2020', bpm: 108 },
      { id: 'tw-4', title: 'Save Your Tears', album: 'After Hours', durationLabel: '3:35', releaseYear: '2020', bpm: 118 },
    ],
    sonicProfile: { energy: 86, atmosphere: 94, electronic: 92, melodic: 94, experimental: 68 },
    similarArtistIds: ['chase-atlantic', 'travis-scott', 'sza', 'frank-ocean', 'rauw-alejandro'],
    relatedArtistIds: ['daft-punk', 'kaytranada', 'billie-eilish', 'brent-faiyaz'],
  },
  {
    id: 'pixy',
    name: 'PIXY',
    primaryGenre: 'K-Pop',
    genres: ['K-Pop', 'Synthwave & Electronic', 'Alternative Pop'],
    subgenres: ['Dark Concept K-Pop', 'Electronic Pop'],
    styles: ['Theatrical Dark-Fantasy Pop', 'Precision Synth Drops'],
    soundCharacteristics: ['razor-synth-drops', 'dark-basslines', 'layered-harmonies', 'orchestral-hits'],
    moods: ['theatrical', 'fierce', 'mystical'],
    vocalStyle: 'sharp-dramatic-girl-group-harmonies',
    influences: ['Dreamcatcher', 'EXO', 'Grimes'],
    shortDescription:
      'Dark-fantasy choreography, razor-sharp synth drops, and theatrical vocal layering.',
    biography:
      'South Korean girl group celebrated for intricate lore-driven concepts, brooding basslines, and high-precision electronic pop production that stands apart from bright mainstream K-Pop.',
    popularity: 76,
    monthlyListeners: '1.8M',
    origin: 'Seoul, South Korea',
    region: 'Asia-Pacific',
    tier: 'mid-tier',
    sleevePalette: { base: '#152B3A', accent: '#55CBEA', secondary: '#45768C' },
    featuredSong: {
      id: 'px-1',
      title: 'Addicted',
      album: 'TEMPTATION',
      durationLabel: '3:09',
      releaseYear: '2021',
      bpm: 128,
    },
    popularSongs: [
      { id: 'px-1', title: 'Addicted', album: 'TEMPTATION', durationLabel: '3:09', releaseYear: '2021', bpm: 128 },
      { id: 'px-2', title: 'KARMA', album: 'CHOSEN KARMA', durationLabel: '3:16', releaseYear: '2023', bpm: 132 },
      { id: 'px-3', title: 'Bewitched', album: 'TEMPTATION', durationLabel: '3:23', releaseYear: '2021', bpm: 118 },
    ],
    sonicProfile: { energy: 91, atmosphere: 84, electronic: 89, melodic: 85, experimental: 79 },
    similarArtistIds: ['chase-atlantic', 'billie-eilish', 'rosalia', 'the-weeknd'],
    relatedArtistIds: ['grimes', 'fka-twigs', 'charli-xcx'],
  },
  {
    id: 'fred-again',
    name: 'Fred again..',
    primaryGenre: 'Synthwave & Electronic',
    genres: ['Synthwave & Electronic', 'House & Club', 'Indie & Dream Pop'],
    subgenres: ['UK Garage', 'Melodic House'],
    styles: ['Actual Life Emotional Club', 'Voice-Memo Piano House'],
    soundCharacteristics: ['uk-garage-shuffle', 'warm-piano-chords', 'found-voice-samples', 'euphoric-drops'],
    moods: ['euphoric', 'intimate', 'cathartic'],
    vocalStyle: 'sampled-intimate-spoken-harmonies',
    influences: ['Brian Eno', 'Four Tet', 'Burial'],
    shortDescription:
      'Euphoric UK garage rhythms built from intimate voice memos and glowing piano chords.',
    biography:
      'British producer Fred Gibson turns real-world conversations and raw piano sketches into emotionally charged club anthems with meticulous hardware precision.',
    popularity: 89,
    monthlyListeners: '24.6M',
    origin: 'London, UK',
    region: 'Europe',
    tier: 'mainstream',
    sleevePalette: { base: '#112A39', accent: '#55CBEA', secondary: '#26617B' },
    featuredSong: {
      id: 'fa-1',
      title: 'Delilah (pull me out of this)',
      album: 'Actual Life 3',
      durationLabel: '4:10',
      releaseYear: '2022',
      bpm: 134,
    },
    popularSongs: [
      { id: 'fa-1', title: 'Delilah (pull me out of this)', album: 'Actual Life 3', durationLabel: '4:10', releaseYear: '2022', bpm: 134 },
      { id: 'fa-2', title: 'Marea (we’ve lost dancing)', album: 'Actual Life', durationLabel: '4:45', releaseYear: '2021', bpm: 123 },
    ],
    sonicProfile: { energy: 89, atmosphere: 86, electronic: 98, melodic: 88, experimental: 78 },
    similarArtistIds: ['kaytranada', 'the-weeknd', 'tame-impala'],
    relatedArtistIds: ['jamie-xx', 'disclosure', 'bicep', 'baby-keem'],
  },
  {
    id: 'kaytranada',
    name: 'KAYTRANADA',
    primaryGenre: 'Synthwave & Electronic',
    genres: ['Synthwave & Electronic', 'House & Club', 'R&B & Soul', 'Psychedelic & Neo-Soul'],
    subgenres: ['Electronic Funk', 'Soulful House'],
    styles: ['99.9% Bounce Groove', 'Neo-Soul Club Architecture'],
    soundCharacteristics: ['elastic-basslines', 'swinging-house-drums', 'warm-synths', 'funk-chops'],
    moods: ['groovy', 'sunlit', 'hypnotic'],
    vocalStyle: 'producer-funk-groove-architect',
    influences: ['J Dilla', 'Madlib', 'The Neptunes'],
    shortDescription: 'Sun-drenched house grooves, elastic basslines, and hypnotic R&B pocket.',
    biography:
      'Grammy-winning Montreal producer renowned for crisp, bouncing synth-funk percussion and seamless collaborations across neo-soul and hip-hop.',
    popularity: 84,
    monthlyListeners: '14.5M',
    origin: 'Montreal, Canada',
    region: 'North America',
    tier: 'mid-tier',
    sleevePalette: { base: '#132D3E', accent: '#8AE0F5', secondary: '#2E627A' },
    featuredSong: {
      id: 'ky-1',
      title: '10%',
      album: 'BUBBA',
      durationLabel: '3:06',
      releaseYear: '2019',
      bpm: 108,
    },
    popularSongs: [
      { id: 'ky-1', title: '10%', album: 'BUBBA', durationLabel: '3:06', releaseYear: '2019', bpm: 108 },
      { id: 'ky-2', title: 'LITE SPOTS', album: '99.9%', durationLabel: '3:50', releaseYear: '2016', bpm: 120 },
    ],
    sonicProfile: { energy: 85, atmosphere: 82, electronic: 95, melodic: 84, experimental: 76 },
    similarArtistIds: ['fred-again', 'sza', 'frank-ocean', 'the-weeknd'],
    relatedArtistIds: ['anderson-paak', 'thundercat', 'channel-tres', 'amaarae'],
  },
];

function normalizeArtist(raw: RawArtistRecord): Artist {
  const genres =
    raw.genres && raw.genres.length > 0 ? raw.genres : [raw.primaryGenre];
  const popularSongs =
    raw.popularSongs && raw.popularSongs.length > 0
      ? raw.popularSongs
      : [raw.featuredSong];

  return {
    id: raw.id,
    name: raw.name,
    primaryGenre: raw.primaryGenre,
    genres,
    subgenres: raw.subgenres ?? [],
    styles: raw.styles ?? [],
    soundCharacteristics: raw.soundCharacteristics ?? [],
    moods: raw.moods ?? [],
    vocalStyle: raw.vocalStyle ?? 'contemporary-vocal',
    influences: raw.influences ?? [],
    shortDescription: raw.shortDescription,
    biography: raw.biography,
    popularity: raw.popularity,
    monthlyListeners: raw.monthlyListeners,
    origin: raw.origin,
    region: raw.region ?? 'Global',
    tier: raw.tier ?? (raw.popularity >= 86 ? 'mainstream' : raw.popularity >= 74 ? 'mid-tier' : 'emerging'),
    image: raw.image,
    sleevePalette: raw.sleevePalette ?? pickSleevePalette(raw.id, raw.primaryGenre),
    featuredSong: raw.featuredSong,
    popularSongs,
    sonicProfile: raw.sonicProfile,
    similarArtistIds: raw.similarArtistIds ?? [],
    relatedArtistIds: raw.relatedArtistIds ?? [],
  };
}

const rawBatches: RawArtistRecord[] = [
  ...(urbanoLatin1 as RawArtistRecord[]),
  ...(urbanoLatin2 as RawArtistRecord[]),
  ...(hiphopRap as RawArtistRecord[]),
  ...(hiphopTrapGlobal as RawArtistRecord[]),
  ...(popAlt as RawArtistRecord[]),
  ...(rnbSoul as RawArtistRecord[]),
  ...(indieDreamPop as RawArtistRecord[]),
  ...(rockPostpunk as RawArtistRecord[]),
  ...(afroJazzSoul as RawArtistRecord[]),
  ...CORE_SUPPLEMENTAL_ARTISTS,
];

const seenIds = new Set<string>();
const dedupedCatalog: Artist[] = [];

for (const raw of rawBatches) {
  if (!raw?.id || seenIds.has(raw.id)) continue;
  seenIds.add(raw.id);
  dedupedCatalog.push(normalizeArtist(raw));
}

export const ARTISTS_CATALOG: Artist[] = dedupedCatalog;
