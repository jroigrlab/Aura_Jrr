import {
  Artist,
  ArtistTier,
  DistributionConfig,
  DynamicTasteProfile,
  RecommendationBucket,
  SonicProfile,
  UserPreferences,
} from '../types';

export interface RankedArtist {
  artist: Artist;
  score: number;
  bucket: RecommendationBucket;
  matchReason: string;
}

export function computeSonicDistance(a: SonicProfile, b: SonicProfile): number {
  const diff =
    Math.pow(a.energy - b.energy, 2) +
    Math.pow(a.atmosphere - b.atmosphere, 2) +
    Math.pow(a.electronic - b.electronic, 2) +
    Math.pow(a.melodic - b.melodic, 2) +
    Math.pow(a.experimental - b.experimental, 2);
  return Math.sqrt(diff / 5);
}

function addWeight(map: Record<string, number>, key: string, delta: number) {
  if (!key) return;
  map[key] = (map[key] ?? 0) + delta;
}

function normalizeDistribution(cfg: DistributionConfig): DistributionConfig {
  const sum = cfg.similar + cfg.related + cfg.favouriteGenre + cfg.unexpected;
  if (sum <= 0) {
    return { similar: 0.4, related: 0.3, favouriteGenre: 0.2, unexpected: 0.1 };
  }
  return {
    similar: cfg.similar / sum,
    related: cfg.related / sum,
    favouriteGenre: cfg.favouriteGenre / sum,
    unexpected: cfg.unexpected / sum,
  };
}

export function buildDynamicTasteProfile(
  catalog: Artist[],
  prefs: UserPreferences
): DynamicTasteProfile {
  const artistMap = new Map<string, Artist>();
  for (const artist of catalog) {
    artistMap.set(artist.id, artist);
  }

  const genreWeights: Record<string, number> = {};
  const subgenreWeights: Record<string, number> = {};
  const styleWeights: Record<string, number> = {};
  const soundWeights: Record<string, number> = {};
  const moodWeights: Record<string, number> = {};
  const vocalWeights: Record<string, number> = {};
  const influenceWeights: Record<string, number> = {};
  const preferredTierBias: Record<ArtistTier, number> = {
    mainstream: 0,
    'mid-tier': 0,
    emerging: 0,
  };

  // Seed baseline weights from onboarding / profile preferred genres
  for (const g of prefs.preferredGenres) {
    addWeight(genreWeights, g, 1.8);
  }

  // Build effective interaction stream (chronological history + seeded followed/disliked)
  const history = prefs.interactionHistory ?? [];
  const recordedIds = new Set(history.map((h) => h.artistId));

  const syntheticEvents: Array<{ artist: Artist; action: 'like' | 'dislike'; weight: number }> = [];

  for (const id of prefs.followedArtistIds) {
    if (!recordedIds.has(id)) {
      const artist = artistMap.get(id);
      if (artist) syntheticEvents.push({ artist, action: 'like', weight: 1.0 });
    }
  }
  for (const id of prefs.dislikedArtistIds) {
    if (!recordedIds.has(id)) {
      const artist = artistMap.get(id);
      if (artist) syntheticEvents.push({ artist, action: 'dislike', weight: 1.0 });
    }
  }

  const totalHistory = history.length;
  history.forEach((evt, idx) => {
    const artist = artistMap.get(evt.artistId);
    if (!artist) return;
    // Recency weighting: latest swipes carry up to 1.6x influence
    const recencyFactor = totalHistory > 1 ? 0.9 + (idx / (totalHistory - 1)) * 0.7 : 1.2;
    syntheticEvents.push({ artist, action: evt.action, weight: recencyFactor });
  });

  const likeSonicSums: SonicProfile = {
    energy: 0,
    atmosphere: 0,
    electronic: 0,
    melodic: 0,
    experimental: 0,
  };
  let likeSonicWeightTotal = 0;

  const dislikeSonicSums: SonicProfile = {
    energy: 0,
    atmosphere: 0,
    electronic: 0,
    melodic: 0,
    experimental: 0,
  };
  let dislikeSonicWeightTotal = 0;

  let totalLikes = 0;
  let totalDislikes = 0;

  for (const { artist, action, weight } of syntheticEvents) {
    const sign = action === 'like' ? 1 : -0.75;
    const w = sign * weight;

    if (action === 'like') {
      totalLikes += 1;
      likeSonicSums.energy += artist.sonicProfile.energy * weight;
      likeSonicSums.atmosphere += artist.sonicProfile.atmosphere * weight;
      likeSonicSums.electronic += artist.sonicProfile.electronic * weight;
      likeSonicSums.melodic += artist.sonicProfile.melodic * weight;
      likeSonicSums.experimental += artist.sonicProfile.experimental * weight;
      likeSonicWeightTotal += weight;
      preferredTierBias[artist.tier] += weight;
    } else {
      totalDislikes += 1;
      dislikeSonicSums.energy += artist.sonicProfile.energy * weight;
      dislikeSonicSums.atmosphere += artist.sonicProfile.atmosphere * weight;
      dislikeSonicSums.electronic += artist.sonicProfile.electronic * weight;
      dislikeSonicSums.melodic += artist.sonicProfile.melodic * weight;
      dislikeSonicSums.experimental += artist.sonicProfile.experimental * weight;
      dislikeSonicWeightTotal += weight;
    }

    addWeight(genreWeights, artist.primaryGenre, 1.4 * w);
    for (const g of artist.genres) {
      if (g !== artist.primaryGenre) addWeight(genreWeights, g, 0.8 * w);
    }
    for (const sg of artist.subgenres) addWeight(subgenreWeights, sg, 1.2 * w);
    for (const st of artist.styles) addWeight(styleWeights, st, 1.0 * w);
    for (const sc of artist.soundCharacteristics) addWeight(soundWeights, sc, 0.9 * w);
    for (const m of artist.moods) addWeight(moodWeights, m, 0.85 * w);
    addWeight(vocalWeights, artist.vocalStyle, 1.1 * w);
    for (const inf of artist.influences) addWeight(influenceWeights, inf, 0.95 * w);
  }

  const sonicTarget: SonicProfile =
    likeSonicWeightTotal > 0
      ? {
          energy: Math.round(likeSonicSums.energy / likeSonicWeightTotal),
          atmosphere: Math.round(likeSonicSums.atmosphere / likeSonicWeightTotal),
          electronic: Math.round(likeSonicSums.electronic / likeSonicWeightTotal),
          melodic: Math.round(likeSonicSums.melodic / likeSonicWeightTotal),
          experimental: Math.round(likeSonicSums.experimental / likeSonicWeightTotal),
        }
      : { energy: 75, atmosphere: 80, electronic: 68, melodic: 82, experimental: 68 };

  const sonicAvoidance: Partial<SonicProfile> =
    dislikeSonicWeightTotal > 0
      ? {
          energy: Math.round(dislikeSonicSums.energy / dislikeSonicWeightTotal),
          atmosphere: Math.round(dislikeSonicSums.atmosphere / dislikeSonicWeightTotal),
          electronic: Math.round(dislikeSonicSums.electronic / dislikeSonicWeightTotal),
          melodic: Math.round(dislikeSonicSums.melodic / dislikeSonicWeightTotal),
          experimental: Math.round(dislikeSonicSums.experimental / dislikeSonicWeightTotal),
        }
      : {};

  const totalInteractions = totalLikes + totalDislikes;
  const learningConfidence = Math.min(1, totalInteractions / 25);
  const adaptiveDistribution = normalizeDistribution(prefs.distributionConfig);

  return {
    genreWeights,
    subgenreWeights,
    styleWeights,
    soundWeights,
    moodWeights,
    vocalWeights,
    influenceWeights,
    sonicTarget,
    sonicAvoidance,
    preferredTierBias,
    totalLikes,
    totalDislikes,
    totalInteractions,
    learningConfidence,
    adaptiveDistribution,
  };
}

function buildQuotaCycle(dist: DistributionConfig): RecommendationBucket[] {
  // Construct a 10-slot interleaved cycle approximating the 40/30/20/10 distribution
  const similarCount = Math.max(1, Math.round(dist.similar * 10));
  const relatedCount = Math.max(1, Math.round(dist.related * 10));
  const favCount = Math.max(1, Math.round(dist.favouriteGenre * 10));
  const unexpCount = Math.max(1, 10 - (similarCount + relatedCount + favCount));

  const remaining: Record<RecommendationBucket, number> = {
    similar: similarCount,
    related: relatedCount,
    favourite_genre: favCount,
    unexpected: Math.max(1, unexpCount),
  };

  const order: RecommendationBucket[] = [
    'similar',
    'related',
    'similar',
    'favourite_genre',
    'related',
    'similar',
    'unexpected',
    'favourite_genre',
    'similar',
    'related',
  ];

  const cycle: RecommendationBucket[] = [];
  let guard = 0;
  while (cycle.length < 10 && guard < 40) {
    const pick = order[guard % order.length];
    if (remaining[pick] > 0) {
      cycle.push(pick);
      remaining[pick] -= 1;
    } else {
      const fallback = (Object.keys(remaining) as RecommendationBucket[]).find(
        (b) => remaining[b] > 0
      );
      if (!fallback) break;
      cycle.push(fallback);
      remaining[fallback] -= 1;
    }
    guard += 1;
  }

  return cycle;
}

export function rankDiscoveryArtists(
  catalog: Artist[],
  prefs: UserPreferences
): RankedArtist[] {
  const followedSet = new Set(prefs.followedArtistIds);
  const dislikedSet = new Set(prefs.dislikedArtistIds);
  const preferredGenreSet = new Set(prefs.preferredGenres);

  const likedArtists = catalog.filter((a) => followedSet.has(a.id));
  const dislikedArtists = catalog.filter((a) => dislikedSet.has(a.id));
  const taste = buildDynamicTasteProfile(catalog, prefs);

  const topWeightedGenres = new Set(
    Object.entries(taste.genreWeights)
      .filter(([, w]) => w > 0.5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([g]) => g)
  );

  const remaining = catalog.filter(
    (artist) => !followedSet.has(artist.id) && !dislikedSet.has(artist.id)
  );

  const buckets: Record<RecommendationBucket, RankedArtist[]> = {
    similar: [],
    related: [],
    favourite_genre: [],
    unexpected: [],
  };

  for (const candidate of remaining) {
    let score = candidate.popularity * 0.16;

    // 1. Dynamic Taste Vector Score (Genres, Subgenres, Styles, Sounds, Moods, Vocals, Influences)
    let attributeAffinity = 0;
    attributeAffinity += (taste.genreWeights[candidate.primaryGenre] ?? 0) * 5.2;
    for (const g of candidate.genres) {
      if (g !== candidate.primaryGenre) {
        attributeAffinity += (taste.genreWeights[g] ?? 0) * 2.8;
      }
    }
    for (const sg of candidate.subgenres) {
      attributeAffinity += (taste.subgenreWeights[sg] ?? 0) * 4.5;
    }
    for (const st of candidate.styles) {
      attributeAffinity += (taste.styleWeights[st] ?? 0) * 3.8;
    }
    for (const sc of candidate.soundCharacteristics) {
      attributeAffinity += (taste.soundWeights[sc] ?? 0) * 3.0;
    }
    for (const m of candidate.moods) {
      attributeAffinity += (taste.moodWeights[m] ?? 0) * 2.5;
    }
    attributeAffinity += (taste.vocalWeights[candidate.vocalStyle] ?? 0) * 3.6;
    for (const inf of candidate.influences) {
      attributeAffinity += (taste.influenceWeights[inf] ?? 0) * 3.2;
    }

    score += attributeAffinity;

    // 2. Sonic Target & Dislike Avoidance
    if (taste.totalLikes > 0) {
      const distToTarget = computeSonicDistance(taste.sonicTarget, candidate.sonicProfile);
      score += Math.max(0, 32 - distToTarget * 0.72);
    }

    if (
      taste.totalDislikes > 0 &&
      taste.sonicAvoidance.energy !== undefined &&
      taste.sonicAvoidance.atmosphere !== undefined
    ) {
      const distToAvoid = computeSonicDistance(
        taste.sonicAvoidance as SonicProfile,
        candidate.sonicProfile
      );
      if (distToAvoid < 18) {
        score -= (18 - distToAvoid) * 1.1;
      }
    }

    // Tier preference nudge
    const tierBoost = taste.preferredTierBias[candidate.tier] ?? 0;
    score += Math.min(8, tierBoost * 1.2);

    // 3. Direct Graph Relationships to Liked & Disliked Artists
    let isDirectSimilar = false;
    let isDirectRelated = false;
    let strongestSimilarScore = 0;
    let strongestSimilarName = '';
    let strongestRelatedScore = 0;
    let strongestRelatedName = '';

    for (const liked of likedArtists) {
      const directSim =
        liked.similarArtistIds.includes(candidate.id) ||
        candidate.similarArtistIds.includes(liked.id);
      const directRel =
        liked.relatedArtistIds.includes(candidate.id) ||
        candidate.relatedArtistIds.includes(liked.id);

      const sonicDist = computeSonicDistance(liked.sonicProfile, candidate.sonicProfile);
      const sharedSubgenres = candidate.subgenres.filter((sg) =>
        liked.subgenres.includes(sg)
      ).length;
      const sharedInfluences = candidate.influences.filter((inf) =>
        liked.influences.includes(inf)
      ).length;

      if (directSim) {
        isDirectSimilar = true;
        const val = 42 + sharedSubgenres * 8 + Math.max(0, 20 - sonicDist * 0.4);
        score += val * 0.85;
        if (val > strongestSimilarScore) {
          strongestSimilarScore = val;
          strongestSimilarName = liked.name;
        }
      } else if (directRel) {
        isDirectRelated = true;
        const val = 28 + sharedInfluences * 6 + Math.max(0, 18 - sonicDist * 0.35);
        score += val * 0.75;
        if (val > strongestRelatedScore) {
          strongestRelatedScore = val;
          strongestRelatedName = liked.name;
        }
      } else if (
        sharedSubgenres > 0 &&
        candidate.primaryGenre === liked.primaryGenre &&
        sonicDist < 20
      ) {
        const val = 22 + sharedSubgenres * 6 + (20 - sonicDist);
        if (val > strongestSimilarScore) {
          strongestSimilarScore = val;
          strongestSimilarName = liked.name;
        }
      } else if (sharedInfluences > 0 || (sonicDist < 24 && candidate.moods.some((m) => liked.moods.includes(m)))) {
        const val = 16 + sharedInfluences * 6;
        if (val > strongestRelatedScore) {
          strongestRelatedScore = val;
          strongestRelatedName = liked.name;
        }
      }
    }

    for (const disliked of dislikedArtists) {
      if (
        disliked.similarArtistIds.includes(candidate.id) ||
        candidate.similarArtistIds.includes(disliked.id)
      ) {
        score -= 28;
      }
      if (disliked.primaryGenre === candidate.primaryGenre) {
        score -= 7;
      }
    }

    // 4. Bucket Assignment (40% similar / 30% related / 20% favourite_genre / 10% unexpected)
    const matchesPreferredGenre = candidate.genres.some((g) => preferredGenreSet.has(g));
    const matchesTopWeightedGenre =
      topWeightedGenres.has(candidate.primaryGenre) ||
      candidate.genres.some((g) => topWeightedGenres.has(g));

    let bucket: RecommendationBucket;
    let matchReason: string;

    if (likedArtists.length > 0 && (isDirectSimilar || strongestSimilarScore >= 32)) {
      bucket = 'similar';
      matchReason = strongestSimilarName
        ? `Similar sound to ${strongestSimilarName}`
        : `${candidate.subgenres[0] ?? candidate.primaryGenre} · Close match`;
    } else if (
      likedArtists.length > 0 &&
      (isDirectRelated || strongestRelatedScore >= 18)
    ) {
      bucket = 'related';
      matchReason = strongestRelatedName
        ? `Connected to ${strongestRelatedName}'s sonic world`
        : `${candidate.styles[0] ?? candidate.primaryGenre} · Related wave`;
    } else if (matchesPreferredGenre || matchesTopWeightedGenre) {
      bucket = 'favourite_genre';
      const matched =
        candidate.genres.find((g) => preferredGenreSet.has(g)) ?? candidate.primaryGenre;
      matchReason = `Matches your ${matched} taste`;
    } else {
      bucket = 'unexpected';
      matchReason = `Unexpected discovery · ${candidate.origin.split(',')[0]} ${candidate.primaryGenre}`;
    }

    // Boost score slightly within unexpected bucket for acclaimed/emerging sonic bridges
    if (bucket === 'unexpected') {
      const dist = computeSonicDistance(taste.sonicTarget, candidate.sonicProfile);
      score += Math.max(0, 24 - dist * 0.5) + (candidate.tier === 'emerging' ? 6 : 3);
    }

    buckets[bucket].push({
      artist: candidate,
      score,
      bucket,
      matchReason,
    });
  }

  // Sort each bucket by score descending
  (Object.keys(buckets) as RecommendationBucket[]).forEach((b) => {
    buckets[b].sort((a, bItem) => bItem.score - a.score);
  });

  // Cold-start adaptation: if no likes yet, convert empty similar/related quotas smoothly
  const cycle = buildQuotaCycle(taste.adaptiveDistribution);
  const result: RankedArtist[] = [];
  const usedIds = new Set<string>();
  const recentGenres: string[] = [];

  const pickFromBucket = (targetBucket: RecommendationBucket): RankedArtist | null => {
    const queue = buckets[targetBucket];
    // Find first unused candidate, preferring genre variety over 3-in-a-row streak
    let fallbackIdx = -1;
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (usedIds.has(item.artist.id)) continue;
      if (fallbackIdx === -1) fallbackIdx = i;

      const lastTwoSame =
        recentGenres.length >= 2 &&
        recentGenres[recentGenres.length - 1] === item.artist.primaryGenre &&
        recentGenres[recentGenres.length - 2] === item.artist.primaryGenre;

      if (!lastTwoSame || i > 6) {
        queue.splice(i, 1);
        return item;
      }
    }

    if (fallbackIdx !== -1) {
      const [picked] = queue.splice(fallbackIdx, 1);
      return picked;
    }
    return null;
  };

  const fallbackOrder: RecommendationBucket[] = [
    'similar',
    'related',
    'favourite_genre',
    'unexpected',
  ];

  const totalRemaining = remaining.length;
  let step = 0;

  while (result.length < totalRemaining) {
    const desiredBucket = cycle[step % cycle.length];
    let picked = pickFromBucket(desiredBucket);

    if (!picked) {
      for (const altBucket of fallbackOrder) {
        if (altBucket === desiredBucket) continue;
        picked = pickFromBucket(altBucket);
        if (picked) break;
      }
    }

    if (!picked) break;

    usedIds.add(picked.artist.id);
    recentGenres.push(picked.artist.primaryGenre);
    if (recentGenres.length > 4) recentGenres.shift();
    result.push(picked);
    step += 1;
  }

  return result;
}

export function computeUserTasteSummary(
  catalog: Artist[],
  prefs: UserPreferences
): {
  profile: SonicProfile;
  headline: string;
  description: string;
  topGenres: Array<{ genre: string; count: number }>;
  topSubgenres: string[];
  topMoods: string[];
  learningConfidence: number;
  totalInteractions: number;
} {
  const dynamic = buildDynamicTasteProfile(catalog, prefs);
  const liked = catalog.filter((a) => prefs.followedArtistIds.includes(a.id));

  if (liked.length === 0) {
    return {
      profile: dynamic.sonicTarget,
      headline: 'Open Sonic Horizon',
      description:
        'Start liking artists in Discover to calibrate your adaptive 40/30/20/10 recommendation engine.',
      topGenres: prefs.preferredGenres.slice(0, 4).map((genre) => ({ genre, count: 1 })),
      topSubgenres: [],
      topMoods: [],
      learningConfidence: dynamic.learningConfidence,
      totalInteractions: dynamic.totalInteractions,
    };
  }

  const genreCounts = new Map<string, number>();
  for (const artist of liked) {
    for (const g of artist.genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    }
  }

  const topGenres = Array.from(genreCounts.entries())
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const topSubgenres = Object.entries(dynamic.subgenreWeights)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => k);

  const topMoods = Object.entries(dynamic.moodWeights)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => k);

  const profile = dynamic.sonicTarget;
  let headline = 'Balanced Contemporary Listener';
  if (profile.atmosphere >= 86 && profile.melodic >= 85) {
    headline = 'Atmospheric & Melodic Curator';
  } else if (profile.energy >= 86 && profile.experimental >= 78) {
    headline = 'High-Energy Sonic Explorer';
  } else if (profile.electronic >= 82) {
    headline = 'Nocturnal Synth & Pulse Enthusiast';
  } else if (profile.energy >= 80) {
    headline = 'Dynamic Rhythm & Bass Seeker';
  }

  const topGenreText = topGenres.slice(0, 2).map((t) => t.genre).join(' and ');
  const description = `Your rotation leans toward ${topGenreText || 'modern crossover soundscapes'}, balancing ${profile.energy}% kinetic drive with ${profile.atmosphere}% atmospheric depth.`;

  return {
    profile,
    headline,
    description,
    topGenres,
    topSubgenres,
    topMoods,
    learningConfidence: dynamic.learningConfidence,
    totalInteractions: dynamic.totalInteractions,
  };
}
