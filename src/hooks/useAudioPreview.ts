import { useState, useRef, useEffect, useCallback } from 'react';
import { LivePreviewResult, ResolvedTrack } from '../types';

export interface ResolvedArtistAudio {
  source: 'itunes' | 'deezer' | 'demo';
  artistImageUrl: string | null;
  featuredTrack: ResolvedTrack | null;
  tracks: ResolvedTrack[];
}

export interface ActiveTrackInfo {
  trackId: string;
  artistName: string;
  title: string;
  album: string;
  artworkUrl?: string | null;
}

const clientCache = new Map<string, ResolvedArtistAudio>();
const inflightRequests = new Map<string, Promise<ResolvedArtistAudio>>();

export function useAudioPreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrackInfo, setActiveTrackInfo] = useState<ActiveTrackInfo | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [artistTracksMap, setArtistTracksMap] = useState<Record<string, ResolvedArtistAudio>>({});
  const [loadingArtists, setLoadingArtists] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 30);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Audio stream unavailable');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const fetchArtistPreviews = useCallback(
    async (artistId: string, artistName: string, songHint?: string): Promise<ResolvedArtistAudio> => {
      if (clientCache.has(artistId)) {
        const cached = clientCache.get(artistId)!;
        setArtistTracksMap((prev) => (prev[artistId] ? prev : { ...prev, [artistId]: cached }));
        return cached;
      }

      if (inflightRequests.has(artistId)) {
        return inflightRequests.get(artistId)!;
      }

      setLoadingArtists((prev) => ({ ...prev, [artistId]: true }));

      const promise = (async () => {
        try {
          const params = new URLSearchParams({ name: artistName });
          if (songHint) params.set('song', songHint);
          const res = await fetch(`/api/music/artist?${params.toString()}`);
          if (!res.ok) throw new Error('Preview fetch failed');
          const data = (await res.json()) as LivePreviewResult;
          const entry: ResolvedArtistAudio = {
            source: data.source,
            artistImageUrl: data.artistImageUrl ?? null,
            featuredTrack: data.featuredTrack ?? null,
            tracks: data.tracks ?? [],
          };
          clientCache.set(artistId, entry);
          setArtistTracksMap((prev) => ({ ...prev, [artistId]: entry }));
          return entry;
        } catch {
          const fallback: ResolvedArtistAudio = {
            source: 'demo',
            artistImageUrl: null,
            featuredTrack: null,
            tracks: [],
          };
          clientCache.set(artistId, fallback);
          setArtistTracksMap((prev) => ({ ...prev, [artistId]: fallback }));
          return fallback;
        } finally {
          inflightRequests.delete(artistId);
          setLoadingArtists((prev) => ({ ...prev, [artistId]: false }));
        }
      })();

      inflightRequests.set(artistId, promise);
      return promise;
    },
    []
  );

  const togglePlay = useCallback(
    async (
      track: ActiveTrackInfo & { previewUrl: string | null | undefined }
    ) => {
      const audio = audioRef.current;
      if (!audio) return;

      setAudioError(null);

      if (!track.previewUrl) {
        setIsPlaying(false);
        setActiveTrackInfo(track);
        setAudioError('No live preview URL available for this track');
        return;
      }

      if (activeTrackInfo?.trackId === track.trackId) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          try {
            await audio.play();
            setIsPlaying(true);
          } catch {
            setIsPlaying(false);
            setAudioError('Playback blocked or unavailable');
          }
        }
        return;
      }

      audio.pause();
      audio.currentTime = 0;
      setCurrentTime(0);
      setDuration(0);
      setActiveTrackInfo({
        trackId: track.trackId,
        artistName: track.artistName,
        title: track.title,
        album: track.album,
        artworkUrl: track.artworkUrl,
      });
      audio.src = track.previewUrl;

      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setAudioError('Preview audio stream could not be loaded');
      }
    },
    [activeTrackInfo?.trackId, isPlaying]
  );

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  return {
    activeTrackId: activeTrackInfo?.trackId ?? null,
    activeTrackInfo,
    isPlaying,
    currentTime,
    duration,
    audioError,
    artistTracksMap,
    loadingArtists,
    fetchArtistPreviews,
    togglePlay,
    stopPlayback,
    seekTo,
  };
}
