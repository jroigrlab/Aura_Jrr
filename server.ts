import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface MusicTrackResponse {
  id: string;
  title: string;
  album: string;
  previewUrl: string | null;
  artworkUrl: string | null;
  durationMs: number;
  releaseYear: string;
  externalUrl: string | null;
}

interface MusicCacheEntry {
  source: 'itunes' | 'deezer' | 'demo';
  artistName: string;
  artistImageUrl: string | null;
  featuredTrack: MusicTrackResponse | null;
  tracks: MusicTrackResponse[];
  cachedAt: number;
}

const musicCache = new Map<string, MusicCacheEntry>();
const artistImageCache = new Map<string, string | null>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const startedAt = Date.now();

function normalizeStr(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'AURA-Music-Discovery/1.0',
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchRealArtistImage(artistName: string): Promise<string | null> {
  const key = artistName.toLowerCase();
  if (artistImageCache.has(key)) {
    return artistImageCache.get(key) ?? null;
  }

  // 1. Try Deezer public artist endpoint (real official artist press photos)
  try {
    const dzUrl = new URL('https://api.deezer.com/search/artist');
    dzUrl.searchParams.set('q', artistName);
    dzUrl.searchParams.set('limit', '5');
    const res = await fetchWithTimeout(dzUrl.toString(), 4000);
    if (res.ok) {
      const data = (await res.json()) as {
        data?: Array<{
          name?: string;
          picture_xl?: string;
          picture_big?: string;
          picture_medium?: string;
        }>;
      };
      const target = normalizeStr(artistName);
      const exact =
        data.data?.find((a) => a.name && normalizeStr(a.name) === target) ??
        data.data?.find((a) => a.name && normalizeStr(a.name).includes(target)) ??
        data.data?.[0];

      const img = exact?.picture_xl || exact?.picture_big || exact?.picture_medium || null;
      if (img && !img.includes('placeholder')) {
        artistImageCache.set(key, img);
        return img;
      }
    }
  } catch {
    // Fall through to Wikipedia
  }

  // 2. Fallback: Wikipedia REST summary image
  try {
    const wikiSlug = encodeURIComponent(artistName.replace(/\s+/g, '_'));
    const res = await fetchWithTimeout(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiSlug}`,
      3500
    );
    if (res.ok) {
      const data = (await res.json()) as {
        originalimage?: { source?: string };
        thumbnail?: { source?: string };
      };
      const img = data.thumbnail?.source || data.originalimage?.source || null;
      if (img) {
        artistImageCache.set(key, img);
        return img;
      }
    }
  } catch {
    // Ignore
  }

  artistImageCache.set(key, null);
  return null;
}

interface ItunesRawItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  releaseDate?: string;
  trackViewUrl?: string;
}

async function queryItunes(term: string, limit = 8): Promise<ItunesRawItem[]> {
  try {
    const url = new URL('https://itunes.apple.com/search');
    url.searchParams.set('term', term);
    url.searchParams.set('entity', 'song');
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('media', 'music');

    const res = await fetchWithTimeout(url.toString(), 4500);
    if (!res.ok) return [];
    const payload = (await res.json()) as { results?: ItunesRawItem[] };
    return payload.results ?? [];
  } catch {
    return [];
  }
}

async function queryDeezerTracks(artistName: string, songHint?: string): Promise<MusicTrackResponse[]> {
  try {
    const q = songHint ? `artist:"${artistName}" track:"${songHint}"` : `artist:"${artistName}"`;
    const url = new URL('https://api.deezer.com/search/track');
    url.searchParams.set('q', q);
    url.searchParams.set('limit', '6');

    const res = await fetchWithTimeout(url.toString(), 4000);
    if (!res.ok) return [];
    const payload = (await res.json()) as {
      data?: Array<{
        id?: number;
        title?: string;
        preview?: string;
        duration?: number;
        link?: string;
        artist?: { name?: string };
        album?: { title?: string; cover_xl?: string; cover_big?: string };
      }>;
    };

    const targetArtist = normalizeStr(artistName);
    const items = (payload.data ?? []).filter((item) => {
      if (!item.artist?.name) return true;
      const itemNorm = normalizeStr(item.artist.name);
      return itemNorm.includes(targetArtist) || targetArtist.includes(itemNorm);
    });

    return items.map((item, idx) => ({
      id: `dz-${item.id ?? idx}`,
      title: item.title ?? 'Unknown Track',
      album: item.album?.title ?? 'Single',
      previewUrl: item.preview || null,
      artworkUrl: item.album?.cover_xl || item.album?.cover_big || null,
      durationMs: (item.duration ?? 30) * 1000,
      releaseYear: '',
      externalUrl: item.link ?? null,
    }));
  } catch {
    return [];
  }
}

function mapItunesItem(item: ItunesRawItem, fallbackId: string): MusicTrackResponse {
  return {
    id: String(item.trackId ?? fallbackId),
    title: item.trackName ?? 'Unknown Track',
    album: item.collectionName ?? 'Single',
    previewUrl: item.previewUrl ?? null,
    artworkUrl: item.artworkUrl100
      ? item.artworkUrl100.replace('100x100bb', '600x600bb')
      : null,
    durationMs: item.trackTimeMillis ?? 30000,
    releaseYear: item.releaseDate ? item.releaseDate.slice(0, 4) : '2024',
    externalUrl: item.trackViewUrl ?? null,
  };
}

async function fetchArtistMusicData(
  artistName: string,
  songHint?: string
): Promise<MusicCacheEntry> {
  const cacheKey = `${artistName.toLowerCase()}::${(songHint || '').toLowerCase()}`;
  const existing = musicCache.get(cacheKey);
  if (existing && Date.now() - existing.cachedAt < CACHE_TTL_MS) {
    return existing;
  }

  const normalizedArtist = normalizeStr(artistName);
  const normalizedSong = songHint ? normalizeStr(songHint) : '';

  const [artistImageUrl, songResults, artistResults] = await Promise.all([
    fetchRealArtistImage(artistName),
    songHint ? queryItunes(`${artistName} ${songHint}`, 6) : Promise.resolve([]),
    queryItunes(artistName, 10),
  ]);

  const filterByArtist = (items: ItunesRawItem[]) =>
    items.filter((item) => {
      if (!item.artistName || !item.trackName) return false;
      const itemNorm = normalizeStr(item.artistName);
      return itemNorm.includes(normalizedArtist) || normalizedArtist.includes(itemNorm);
    });

  const matchedSongItems = filterByArtist(songResults);
  const matchedArtistItems = filterByArtist(artistResults);

  // Pick the exact featured song match first
  let featuredTrack: MusicTrackResponse | null = null;
  if (normalizedSong) {
    const exactPool = [...matchedSongItems, ...matchedArtistItems];
    const exactMatch =
      exactPool.find(
        (t) => t.trackName && normalizeStr(t.trackName) === normalizedSong && t.previewUrl
      ) ??
      exactPool.find(
        (t) =>
          t.trackName &&
          (normalizeStr(t.trackName).includes(normalizedSong) ||
            normalizedSong.includes(normalizeStr(t.trackName))) &&
          t.previewUrl
      ) ??
      matchedSongItems.find((t) => Boolean(t.previewUrl)) ??
      matchedSongItems[0];

    if (exactMatch) {
      featuredTrack = mapItunesItem(exactMatch, `${artistName}-feat`);
    }
  }

  // Build deduplicated top tracks list
  const seenTitles = new Set<string>();
  const tracks: MusicTrackResponse[] = [];

  if (featuredTrack) {
    seenTitles.add(normalizeStr(featuredTrack.title));
    tracks.push(featuredTrack);
  }

  for (const [idx, item] of matchedArtistItems.entries()) {
    if (!item.trackName) continue;
    const key = normalizeStr(item.trackName);
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    tracks.push(mapItunesItem(item, `${artistName}-${idx}`));
    if (tracks.length >= 6) break;
  }

  // Fallback to Deezer track previews if iTunes had no playable preview for featuredTrack
  let source: 'itunes' | 'deezer' | 'demo' = tracks.some((t) => Boolean(t.previewUrl))
    ? 'itunes'
    : 'demo';

  if (!featuredTrack?.previewUrl) {
    const dzTracks = await queryDeezerTracks(artistName, songHint);
    if (dzTracks.length > 0) {
      const dzMatch = normalizedSong
        ? dzTracks.find((t) => normalizeStr(t.title).includes(normalizedSong)) ?? dzTracks[0]
        : dzTracks[0];

      if (dzMatch?.previewUrl) {
        featuredTrack = dzMatch;
        source = tracks.some((t) => Boolean(t.previewUrl)) ? 'itunes' : 'deezer';
        if (!tracks.some((t) => normalizeStr(t.title) === normalizeStr(dzMatch.title))) {
          tracks.unshift(dzMatch);
        }
      }
    }
  }

  if (!featuredTrack && tracks.length > 0) {
    featuredTrack = tracks[0];
  }

  const entry: MusicCacheEntry = {
    source,
    artistName,
    artistImageUrl,
    featuredTrack,
    tracks: tracks.slice(0, 6),
    cachedAt: Date.now(),
  };

  musicCache.set(cacheKey, entry);
  return entry;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      musicProvider: 'iTunes Search + Deezer Public API',
      concertsProvider: process.env.TICKETMASTER_API_KEY
        ? 'Ticketmaster Discovery API v2'
        : 'Sample Concert Schedule (Demo)',
      cachedArtists: musicCache.size,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/music/artist', async (req, res) => {
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    const song = typeof req.query.song === 'string' ? req.query.song.trim() : undefined;

    if (!name) {
      res.status(400).json({ error: 'Query parameter "name" is required.' });
      return;
    }

    const result = await fetchArtistMusicData(name, song);
    res.json(result);
  });

  app.get('/api/concerts', async (req, res) => {
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const countryCode = typeof req.query.countryCode === 'string' ? req.query.countryCode.trim() : '';
    const apiKey = process.env.TICKETMASTER_API_KEY;

    if (!apiKey) {
      res.json({
        source: 'demo',
        notice: 'Sample demonstration concert data. Set TICKETMASTER_API_KEY to fetch live Ticketmaster events.',
        events: [],
      });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const url = new URL('https://app.ticketmaster.com/discovery/v2/events.json');
      url.searchParams.set('apikey', apiKey);
      url.searchParams.set('classificationName', 'music');
      url.searchParams.set('size', '20');
      if (city) url.searchParams.set('city', city);
      if (countryCode) url.searchParams.set('countryCode', countryCode);

      const response = await fetch(url.toString(), { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Ticketmaster HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        _embedded?: {
          events?: Array<{
            id: string;
            name: string;
            url?: string;
            dates?: { start?: { localDate?: string } };
            priceRanges?: Array<{ min?: number; max?: number; currency?: string }>;
            classifications?: Array<{ genre?: { name?: string } }>;
            images?: Array<{ url: string; width?: number }>;
            _embedded?: {
              venues?: Array<{
                name?: string;
                city?: { name?: string };
                country?: { name?: string; countryCode?: string };
              }>;
              attractions?: Array<{ name?: string }>;
            };
          }>;
        };
      };

      const rawEvents = data._embedded?.events ?? [];
      const events = rawEvents.map((ev) => {
        const venue = ev._embedded?.venues?.[0];
        const attraction = ev._embedded?.attractions?.[0];
        const price = ev.priceRanges?.[0];
        return {
          id: `tm-${ev.id}`,
          artistId: '',
          artistName: attraction?.name ?? ev.name,
          title: ev.name,
          date: ev.dates?.start?.localDate ?? '2026-09-15',
          venue: venue?.name ?? 'Main Arena',
          city: venue?.city?.name ?? (city || 'International'),
          country: venue?.country?.name ?? 'Global',
          countryCode: venue?.country?.countryCode ?? '',
          region: 'Live Feed',
          genre: ev.classifications?.[0]?.genre?.name ?? 'Live Music',
          priceLabel: price?.min ? `${price.currency ?? 'USD'} ${Math.round(price.min)}+` : 'Check availability',
          ticketUrl: ev.url ?? 'https://www.ticketmaster.com',
          isSampleData: false,
        };
      });

      res.json({
        source: 'ticketmaster',
        notice: 'Live events via Ticketmaster Discovery API.',
        events,
      });
    } catch {
      res.json({
        source: 'demo',
        notice: 'Live concert feed unavailable. Showing clearly labelled sample schedule.',
        events: [],
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AURA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
