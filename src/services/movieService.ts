import { collection, getDocs, getDocsFromCache, query, where, doc, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove, getCountFromServer } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Movie, Episode } from '../types';
import { MOCK_MOVIES } from '../mockData';
import { useAppStore } from '../store';

const COLLECTION_NAME = 'movies';
const MOVIES_CACHE_KEY = 'dramareel_movies_cache_v1';
const MOVIES_CACHE_TS_KEY = 'dramareel_movies_cache_ts_v1';
const MOVIES_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes TTL to save Firestore daily read quota

let inFlightMoviesFetch: Promise<Movie[]> | null = null;
let memoryMoviesCache: Movie[] | null = null;
let memoryMoviesCacheTs = 0;

function readCachedMoviesFromStorage(): Movie[] {
  if (memoryMoviesCache && memoryMoviesCache.length > 0) {
    return memoryMoviesCache;
  }
  try {
    const raw = localStorage.getItem(MOVIES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryMoviesCache = parsed;
        return parsed;
      }
    }
  } catch (e) {
    // Ignore storage parse error
  }
  const storeMovies = useAppStore.getState().movies;
  if (Array.isArray(storeMovies) && storeMovies.length > 0) {
    return storeMovies;
  }
  return [];
}

function saveCachedMoviesToStorage(movies: Movie[]) {
  if (!Array.isArray(movies) || movies.length === 0) return;
  memoryMoviesCache = movies;
  memoryMoviesCacheTs = Date.now();
  try {
    localStorage.setItem(MOVIES_CACHE_KEY, JSON.stringify(movies));
    localStorage.setItem(MOVIES_CACHE_TS_KEY, String(memoryMoviesCacheTs));
  } catch (e) {
    // Ignore storage quota error
  }
}

export const fetchMoviesFromDB = async (forceRefresh = false): Promise<Movie[]> => {
  const now = Date.now();
  if (!forceRefresh) {
    const cached = readCachedMoviesFromStorage();
    const lastTs = memoryMoviesCacheTs || Number(localStorage.getItem(MOVIES_CACHE_TS_KEY) || 0);
    if (cached.length > 0 && now - lastTs < MOVIES_CACHE_TTL_MS) {
      return cached;
    }
  }

  if (inFlightMoviesFetch) {
    return inFlightMoviesFetch;
  }

  inFlightMoviesFetch = (async () => {
    try {
      const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
      const fetched = querySnapshot.docs.map(d => d.data() as Movie);
      if (fetched.length > 0) {
        saveCachedMoviesToStorage(fetched);
        return fetched;
      }
      const existingCached = readCachedMoviesFromStorage();
      return existingCached.length > 0 ? existingCached : MOCK_MOVIES;
    } catch (err) {
      console.warn('Firestore getDocs failed (quota or offline), falling back to cache:', err);
      // 1. Try Firestore IndexedDB local cache
      try {
        const cacheSnap = await getDocsFromCache(collection(db, COLLECTION_NAME));
        const cacheDocs = cacheSnap.docs.map(d => d.data() as Movie);
        if (cacheDocs.length > 0) {
          saveCachedMoviesToStorage(cacheDocs);
          return cacheDocs;
        }
      } catch (cacheErr) {
        // Ignore IndexedDB cache miss
      }
      // 2. Try localStorage / Zustand persisted movies
      const stored = readCachedMoviesFromStorage();
      if (stored.length > 0) {
        return stored;
      }
      // 3. Final fallback to default catalog so screen is never empty during quota reset
      return MOCK_MOVIES;
    } finally {
      inFlightMoviesFetch = null;
    }
  })();

  return inFlightMoviesFetch;
};

export const addMovieToDB = async (movie: Movie) => {
  const current = readCachedMoviesFromStorage();
  const updated = [movie, ...current.filter(m => m.id !== movie.id)];
  saveCachedMoviesToStorage(updated);
  useAppStore.getState().setMovies(updated);
  await setDoc(doc(db, COLLECTION_NAME, movie.id), movie);
};

export const updateMovieInDB = async (movie: Movie) => {
  const current = readCachedMoviesFromStorage();
  const updated = current.map(m => (m.id === movie.id ? { ...m, ...movie } : m));
  saveCachedMoviesToStorage(updated);
  useAppStore.getState().setMovies(updated);
  await setDoc(doc(db, COLLECTION_NAME, movie.id), movie, { merge: true });
};

export const deleteMovieFromDB = async (movieId: string) => {
  const current = readCachedMoviesFromStorage();
  const updated = current.filter(m => m.id !== movieId);
  memoryMoviesCache = updated;
  try {
    localStorage.setItem(MOVIES_CACHE_KEY, JSON.stringify(updated));
  } catch (e) {}
  useAppStore.getState().setMovies(updated);
  await deleteDoc(doc(db, COLLECTION_NAME, movieId));
};

export const addEpisodeToMovieDB = async (movieId: string, episode: Episode) => {
  const current = readCachedMoviesFromStorage();
  const updated = current.map(m => {
    if (m.id !== movieId) return m;
    const episodes = [...(m.episodes || []).filter(e => e.id !== episode.id), episode];
    return { ...m, episodes };
  });
  saveCachedMoviesToStorage(updated);
  useAppStore.getState().setMovies(updated);
  const movieRef = doc(db, COLLECTION_NAME, movieId);
  await updateDoc(movieRef, {
    episodes: arrayUnion(episode)
  });
};

export const deleteEpisodeFromMovieDB = async (movieId: string, episode: Episode) => {
  const current = readCachedMoviesFromStorage();
  const updated = current.map(m => {
    if (m.id !== movieId) return m;
    const episodes = (m.episodes || []).filter(e => e.id !== episode.id);
    return { ...m, episodes };
  });
  saveCachedMoviesToStorage(updated);
  useAppStore.getState().setMovies(updated);
  const movieRef = doc(db, COLLECTION_NAME, movieId);
  await updateDoc(movieRef, {
    episodes: arrayRemove(episode)
  });
};

export const getNotificationStats = async (movieId: string) => {
  try {
    const notifsRef = collection(db, 'notifications');
    const [sentSnap, failedSnap, blockedSnap] = await Promise.all([
      getCountFromServer(query(notifsRef, where('movieId', '==', movieId), where('status', '==', 'sent'))),
      getCountFromServer(query(notifsRef, where('movieId', '==', movieId), where('status', '==', 'failed'))),
      getCountFromServer(query(notifsRef, where('movieId', '==', movieId), where('status', '==', 'blocked')))
    ]);
    
    return {
      sent: sentSnap.data().count,
      failed: failedSnap.data().count,
      blocked: blockedSnap.data().count
    };
  } catch (error) {
    console.error('Error fetching notification stats:', error);
    return { sent: 0, failed: 0, blocked: 0 };
  }
};

export const triggerMovieNotification = async (movie: Movie) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.error('No admin user found to trigger notification');
      return false;
    }
    
    const token = await user.getIdToken();
    const baseUrl = window.location.origin.includes('workers.dev') 
      ? window.location.origin 
      : 'https://dramareel.sekanedrmessaif.workers.dev';
    const workerUrl = (import.meta as any).env.VITE_WORKER_URL || `${baseUrl}/notify`;
    
    const res = await fetch(workerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        movieId: movie.id,
        movieTitle: movie.title,
        movieDescription: movie.description,
        movieImage: movie.coverImage,
        adminToken: token
      })
    });
    
    return res.ok;
  } catch (error) {
    console.error('Error triggering notification:', error);
    return false;
  }
};
