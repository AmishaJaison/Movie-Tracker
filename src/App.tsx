import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Sentiment = 'Loved' | 'Liked' | 'Watched' | 'Disliked'
type Priority = 'Low' | 'Medium' | 'High'
type Mood = 'Any' | 'Light' | 'Epic' | 'Cozy'

type Profile = {
  id: string
  name: string
  avatar: string
  color: string
  kidSafe: boolean
}

type MovieEntry = {
  id: string
  title: string
  genre: string
  year: number
  runtime: number
  rating: number
  sentiment: Sentiment
  watchedOn: string
  notes: string
  viewers: string[]
}

type WatchItem = {
  id: string
  title: string
  genre: string
  year: number
  priority: Priority
  kidSafe: boolean
}

type CatalogMovie = {
  title: string
  genre: string
  year: number
  runtime: number
  kidSafe: boolean
  mood: Exclude<Mood, 'Any'>
}

type QueueableMovie = Pick<CatalogMovie, 'title' | 'genre' | 'year' | 'kidSafe'>

const recommendationArtwork: Record<string, string> = {
  'Paddington 2': 'https://dummyimage.com/340x500/2a2a2a/fff&text=Paddington+2',
  'The Martian': 'https://dummyimage.com/340x500/232f3e/fff&text=The+Martian',
  'Spider-Man: Into the Spider-Verse': 'https://dummyimage.com/340x500/121212/fff&text=Spider-Man',
  'Knives Out': 'https://dummyimage.com/340x500/3f2a1a/fff&text=Knives+Out',
  'Coco': 'https://dummyimage.com/340x500/562a76/fff&text=Coco',
  'Everything Everywhere All at Once': 'https://dummyimage.com/340x500/121212/fff&text=Everything+Everywhere',
  'Little Women': 'https://dummyimage.com/340x500/5b4937/fff&text=Little+Women',
  'School of Rock': 'https://dummyimage.com/340x500/2f3a4a/fff&text=School+of+Rock',
  'The Grand Budapest Hotel': 'https://dummyimage.com/340x500/4e3358/fff&text=Budapest+Hotel',
  'How to Train Your Dragon': 'https://dummyimage.com/340x500/243b5d/fff&text=How+to+Train+Your+Dragon',
  'Spider-Man: Across the Spider-Verse': 'https://dummyimage.com/340x500/1c2234/fff&text=Spider-Man+Across',
  'Barbie': 'https://dummyimage.com/340x500/d45da5/fff&text=Barbie',
  'Oppenheimer': 'https://dummyimage.com/340x500/1e1b24/fff&text=Oppenheimer',
  'Dune: Part Two': 'https://dummyimage.com/340x500/2a3a4a/fff&text=Dune+2',
}

const getRecommendationPoster = (title: string) =>
  recommendationArtwork[title] ??
  `https://dummyimage.com/340x500/202020/fff.png&text=${encodeURIComponent(title)}`

const STORAGE_KEY = 'familyflix.v1'

const profilesSeed: Profile[] = [
  { id: 'maya', name: 'Maya', avatar: 'M', color: '#c74634', kidSafe: false },
  { id: 'leo', name: 'Leo', avatar: 'L', color: '#0f7f6e', kidSafe: false },
  { id: 'ivy', name: 'Ivy', avatar: 'I', color: '#db8a14', kidSafe: true },
]

const catalog: CatalogMovie[] = [
  { title: 'Paddington 2', genre: 'Family', year: 2017, runtime: 103, kidSafe: true, mood: 'Light' },
  { title: 'The Martian', genre: 'Sci-Fi', year: 2015, runtime: 144, kidSafe: true, mood: 'Epic' },
  { title: 'Spider-Man: Into the Spider-Verse', genre: 'Animation', year: 2018, runtime: 117, kidSafe: true, mood: 'Epic' },
  { title: 'Knives Out', genre: 'Mystery', year: 2019, runtime: 130, kidSafe: true, mood: 'Cozy' },
  { title: 'Coco', genre: 'Animation', year: 2017, runtime: 105, kidSafe: true, mood: 'Cozy' },
  { title: 'Everything Everywhere All at Once', genre: 'Sci-Fi', year: 2022, runtime: 139, kidSafe: false, mood: 'Epic' },
  { title: 'Little Women', genre: 'Drama', year: 2019, runtime: 135, kidSafe: true, mood: 'Cozy' },
  { title: 'School of Rock', genre: 'Comedy', year: 2003, runtime: 108, kidSafe: true, mood: 'Light' },
  { title: 'The Grand Budapest Hotel', genre: 'Comedy', year: 2014, runtime: 99, kidSafe: false, mood: 'Light' },
  { title: 'How to Train Your Dragon', genre: 'Animation', year: 2010, runtime: 98, kidSafe: true, mood: 'Epic' },
  { title: 'Barbie', genre: 'Comedy', year: 2023, runtime: 114, kidSafe: true, mood: 'Light' },
  { title: 'Spider-Man: Across the Spider-Verse', genre: 'Animation', year: 2023, runtime: 140, kidSafe: true, mood: 'Epic' },
  { title: 'Oppenheimer', genre: 'Drama', year: 2023, runtime: 180, kidSafe: false, mood: 'Epic' },
  { title: 'Dune: Part Two', genre: 'Sci-Fi', year: 2024, runtime: 155, kidSafe: false, mood: 'Epic' },
  { title: 'Inside Out 2', genre: 'Animation', year: 2024, runtime: 128, kidSafe: true, mood: 'Cozy' },
  { title: 'Gladiator II', genre: 'Drama', year: 2025, runtime: 165, kidSafe: false, mood: 'Epic' },
  { title: 'The Creator', genre: 'Sci-Fi', year: 2024, runtime: 122, kidSafe: false, mood: 'Epic' },
]

const sentimentWeight: Record<Sentiment, number> = {
  Loved: 1.25,
  Liked: 1,
  Watched: 0.6,
  Disliked: 0.15,
}

const priorityRank: Record<Priority, number> = { High: 3, Medium: 2, Low: 1 }

const normalizeSearch = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const getRefreshJitter = (title: string, seed: number) => {
  let hash = seed
  for (const char of title) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 2654435761)
  }
  return ((hash >>> 0) % 1000) / 1000
}

function App() {
  const [isStorageLoaded, setIsStorageLoaded] = useState(false)
  const [profiles, setProfiles] = useState<Profile[]>(profilesSeed)
  const [activeProfileId, setActiveProfileId] = useState<string>(profilesSeed[0].id)
  const [movies, setMovies] = useState<MovieEntry[]>([])
  const [watchlist, setWatchlist] = useState<WatchItem[]>([])
  const [selectedNext, setSelectedNext] = useState<QueueableMovie[]>([])

  const [movieForm, setMovieForm] = useState({
    title: '',
    genre: 'Animation',
    year: new Date().getFullYear(),
    runtime: 100,
    rating: 4,
    sentiment: 'Liked' as Sentiment,
    watchedOn: new Date().toISOString().slice(0, 10),
    notes: '',
  })

  const [watchForm, setWatchForm] = useState({
    title: '',
    genre: 'Family',
    year: new Date().getFullYear(),
    priority: 'Medium' as Priority,
    kidSafe: true,
  })

  const [newProfileName, setNewProfileName] = useState('')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [view, setView] = useState<'home' | 'dashboard'>('home')
  const [recommendationRefreshSeed] = useState(() => Date.now())

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      setIsStorageLoaded(true)
      return
    }
    try {
      const parsed = JSON.parse(raw) as {
        profiles?: Profile[]
        activeProfileId?: string
        movies?: MovieEntry[]
        watchlist?: WatchItem[]
        selectedNext?: QueueableMovie[]
      }
      const savedProfiles = parsed.profiles?.length ? parsed.profiles : profilesSeed
      setProfiles(savedProfiles)
      if (parsed.activeProfileId && savedProfiles.some((profile) => profile.id === parsed.activeProfileId)) {
        setActiveProfileId(parsed.activeProfileId)
      }
      setMovies(parsed.movies ?? [])
      setWatchlist(parsed.watchlist ?? [])
      setSelectedNext(parsed.selectedNext ?? [])
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
    setIsStorageLoaded(true)
  }, [])

  useEffect(() => {
    if (!isStorageLoaded) return

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ profiles, activeProfileId, movies, watchlist, selectedNext }),
    )
  }, [activeProfileId, isStorageLoaded, movies, profiles, watchlist, selectedNext])

  const activeProfile = profiles.find((profile) => profile.id === activeProfileId) ?? profiles[0]

  const genreCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const movie of movies) {
      counts.set(movie.genre, (counts.get(movie.genre) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [movies])

  const memberActivity = useMemo(() => {
    const counts = new Map<string, number>(profiles.map((p) => [p.id, 0]))
    for (const movie of movies) {
      for (const viewer of movie.viewers) {
        counts.set(viewer, (counts.get(viewer) ?? 0) + 1)
      }
    }
    return profiles
      .map((profile) => ({ profile, count: counts.get(profile.id) ?? 0 }))
      .sort((a, b) => b.count - a.count)
  }, [movies, profiles])

  const averageRating = useMemo(() => {
    if (!movies.length) return 0
    const total = movies.reduce((sum, movie) => sum + movie.rating, 0)
    return Number((total / movies.length).toFixed(1))
  }, [movies])

  const monthlyTrend = useMemo(() => {
    const bucket = new Map<string, number>()
    for (const movie of movies) {
      const date = new Date(movie.watchedOn)
      const key = date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
      bucket.set(key, (bucket.get(key) ?? 0) + 1)
    }
    return [...bucket.entries()].slice(-6)
  }, [movies])

  const recommendations = useMemo(() => {
    const watchedTitles = new Set(movies.map((movie) => movie.title.trim().toLowerCase()))
    const profileGenreScore = new Map<string, number>()

    for (const movie of movies) {
      if (!movie.viewers.includes(activeProfile.id)) continue
      const score = sentimentWeight[movie.sentiment]
      profileGenreScore.set(movie.genre, (profileGenreScore.get(movie.genre) ?? 0) + score)
    }

    if (!profileGenreScore.size && genreCounts[0]) {
      profileGenreScore.set(genreCounts[0][0], 1)
    }

    return catalog
      .filter((item) => !watchedTitles.has(item.title.toLowerCase()))
      .filter((item) => !activeProfile.kidSafe || item.kidSafe)
      .map((item) => ({
        ...item,
        score:
          (profileGenreScore.get(item.genre) ?? 0.25) +
          (item.kidSafe ? 0.1 : 0) +
          getRefreshJitter(item.title, recommendationRefreshSeed) * 0.7,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
  }, [activeProfile, genreCounts, movies, recommendationRefreshSeed])

  const currentYear = new Date().getFullYear()
  const recentThreshold = currentYear - 3

  const newReleases = useMemo(
    () =>
      catalog
        .filter((item) => item.year >= recentThreshold)
        .filter((item) => !movies.some((movie) => movie.title.trim().toLowerCase() === item.title.trim().toLowerCase()))
        .slice(0, 6),
    [recentThreshold, movies],
  )

  const sortedWatchlist = useMemo(
    () => [...watchlist].sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]),
    [watchlist],
  )

  const activeProfileMovies = useMemo(
    () => movies.filter((movie) => movie.viewers.includes(activeProfile.id)),
    [activeProfile.id, movies],
  )

  const watchedMovieTitles = useMemo(
    () => new Set(movies.map((item) => item.title.trim().toLowerCase())),
    [movies],
  )

  const queuedMovieTitles = useMemo(
    () => new Set(watchlist.map((item) => item.title.trim().toLowerCase())),
    [watchlist],
  )

  const selectedMovieTitles = useMemo(
    () => new Set(selectedNext.map((item) => item.title.trim().toLowerCase())),
    [selectedNext],
  )

  const searchedCatalog = useMemo(() => {
    const query = normalizeSearch(searchQuery)
    if (!query) return []
    const tokens = query.split(' ').filter(Boolean)

    return catalog
      .filter((item) => !activeProfile.kidSafe || item.kidSafe)
      .map((item) => {
        const haystack = normalizeSearch(
          [
            item.title,
            item.genre,
            item.year,
            item.runtime,
            `${item.runtime} min`,
            item.mood,
            item.kidSafe ? 'kid safe family friendly' : 'mature adult',
          ].join(' '),
        )
        const normalizedTitle = normalizeSearch(item.title)
        const score =
          (normalizedTitle.startsWith(query) ? 4 : 0) +
          (normalizedTitle.includes(query) ? 2 : 0) +
          tokens.filter((token) => haystack.includes(token)).length

        return { ...item, score }
      })
      .filter((item) => item.score >= tokens.length)
      .sort((a, b) => b.score - a.score || b.year - a.year || a.title.localeCompare(b.title))
      .slice(0, 8)
  }, [activeProfile.kidSafe, searchQuery])

  const queueMovie = (movie: QueueableMovie) => {
    setWatchlist((prev) => {
      const alreadyQueued = prev.some(
        (item) => item.title.trim().toLowerCase() === movie.title.trim().toLowerCase(),
      )
      if (alreadyQueued) return prev

      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          title: movie.title,
          genre: movie.genre,
          year: movie.year,
          priority: 'Medium',
          kidSafe: movie.kidSafe,
        },
      ]
    })
  }

  const selectMovie = (movie: QueueableMovie) => {
    setSelectedNext((prev) => {
      const alreadySelected = prev.some(
        (item) => item.title.trim().toLowerCase() === movie.title.trim().toLowerCase(),
      )
      if (alreadySelected) {
        return prev.filter((item) => item.title.trim().toLowerCase() !== movie.title.trim().toLowerCase())
      }
      return [...prev, movie]
    })
  }

  const addWatchItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!watchForm.title.trim()) return

    const item: WatchItem = {
      id: crypto.randomUUID(),
      title: watchForm.title.trim(),
      genre: watchForm.genre,
      year: watchForm.year,
      priority: watchForm.priority,
      kidSafe: watchForm.kidSafe,
    }

    setWatchlist((prev) => [...prev, item])
    setWatchForm((prev) => ({ ...prev, title: '' }))
  }

  const generateProfileColor = (index: number) => {
    const palette = ['#c74634', '#0f7f6e', '#db8a14', '#204d6a', '#6c2d8d', '#bf4d31']
    return palette[index % palette.length]
  }

  const addProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = newProfileName.trim()
    if (!name) return

    const newProfile: Profile = {
      id: `${name.toLowerCase().replace(/\s+/g, '-')}-${crypto.randomUUID().slice(0, 5)}`,
      name,
      avatar: name[0].toUpperCase(),
      color: generateProfileColor(profiles.length),
      kidSafe: false,
    }

    setProfiles((prev) => [...prev, newProfile])
    setActiveProfileId(newProfile.id)
    setNewProfileName('')
  }

  const deleteProfile = (profileId: string) => {
    setProfiles((prev) => prev.filter((profile) => profile.id !== profileId))
    setMovies((prev) =>
      prev.map((movie) => ({ ...movie, viewers: movie.viewers.filter((viewer) => viewer !== profileId) })),
    )
    if (activeProfileId === profileId) {
      const nextProfile = profiles.find((profile) => profile.id !== profileId)
      if (nextProfile) setActiveProfileId(nextProfile.id)
    }
  }

  const addMovie = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!movieForm.title.trim()) return

    const movie: MovieEntry = {
      id: crypto.randomUUID(),
      title: movieForm.title.trim(),
      genre: movieForm.genre,
      year: Number(movieForm.year),
      runtime: Number(movieForm.runtime),
      rating: Number(movieForm.rating),
      sentiment: movieForm.sentiment,
      watchedOn: movieForm.watchedOn,
      notes: movieForm.notes.trim(),
      viewers: [activeProfile.id],
    }

    setMovies((prev) => [...prev, movie])
    setWatchlist((prev) =>
      prev.filter((item) => item.title.trim().toLowerCase() !== movie.title.trim().toLowerCase()),
    )
    setMovieForm((prev) => ({ ...prev, title: '' }))
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <header className="hero">
        <p className="kicker">FamilyFlix Analytics</p>
        <h1>Track memories. Skip decision fatigue.</h1>
        <p className="hero-subtitle">
          Shared movie history, profile-level taste maps, and a 2-minute decision mode for family nights.
        </p>
      </header>

      <div className="page-nav">
        <button
          className={`nav-chip ${view === 'home' ? 'active' : ''}`}
          onClick={() => setView('home')}
        >
          Home
        </button>
        <button
          className={`nav-chip ${view === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
        >
          Dashboard
        </button>
      </div>

      <section className="profile-row">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className={`profile-chip ${activeProfileId === profile.id ? 'active' : ''}`}
            onClick={() => setActiveProfileId(profile.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setActiveProfileId(profile.id)
            }}
            role="button"
            tabIndex={0}
            style={{ ['--chip-color' as string]: profile.color }}
          >
            <span>{profile.avatar}</span>
            <small>{profile.name}</small>
            {profiles.length > 1 ? (
              <button
                type="button"
                className="profile-remove"
                onClick={(event) => {
                  event.stopPropagation()
                  deleteProfile(profile.id)
                }}
                title={`Remove ${profile.name}`}
              >
                x
              </button>
            ) : null}
          </div>
        ))}

        <form className="profile-add" onSubmit={addProfile}>
          <input
            value={newProfileName}
            onChange={(event) => setNewProfileName(event.target.value)}
            placeholder="New person name"
          />
          <button className="secondary" type="submit">
            Add Person
          </button>
        </form>
      </section>

      {view === 'home' ? (
        <main className="layout">
          <section className="panel watch-panel">
            <h2>Family Watchlist</h2>
            <p className="muted">This is the shared queue for the whole family.</p>
            <form onSubmit={addWatchItem} className="watch-form">
              <input
                value={watchForm.title}
                onChange={(event) => setWatchForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Add movie to watchlist"
                required
              />
              <select
                value={watchForm.genre}
                onChange={(event) => setWatchForm((prev) => ({ ...prev, genre: event.target.value }))}
              >
                <option>Family</option>
                <option>Animation</option>
                <option>Comedy</option>
                <option>Sci-Fi</option>
                <option>Drama</option>
                <option>Mystery</option>
              </select>
              <select
                value={watchForm.priority}
                onChange={(event) => setWatchForm((prev) => ({ ...prev, priority: event.target.value as Priority }))}
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
              <button className="cta" type="submit">
                Add
              </button>
            </form>

            <div className="watch-items">
              {sortedWatchlist.map((item) => (
                <article key={item.id}>
                  <strong>{item.title}</strong>
                  <span>
                    {item.genre} - {item.priority}
                  </span>
                  <button onClick={() => setWatchlist((prev) => prev.filter((entry) => entry.id !== item.id))}>
                    Remove
                  </button>
                </article>
              ))}
              {!sortedWatchlist.length && <p className="muted">Your watchlist is empty.</p>}
            </div>
          </section>

          <section className="panel history-panel">
            <h2>All Watched Movies</h2>
            <p className="muted">Every movie logged by the household is available here.</p>
            {movies.length === 0 && <p className="muted">No movies logged yet.</p>}
            <div className="movie-list">
              {movies.map((movie) => (
                <article key={movie.id} className="movie-card">
                  <div>
                    <h3>{movie.title}</h3>
                    <p>
                      {movie.genre} - {movie.year} - {movie.runtime}m
                    </p>
                    <small>
                      Watched by{' '}
                      {movie.viewers
                        .map((id) => profiles.find((profile) => profile.id === id)?.name)
                        .filter(Boolean)
                        .join(', ')}{' '}
                      - {movie.rating}/5
                    </small>
                  </div>
                  <button onClick={() => setMovies((prev) => prev.filter((entry) => entry.id !== movie.id))}>
                    Remove
                  </button>
                </article>
              ))}
            </div>
          </section>
          <section className="panel release-panel">
            <h2>Recent Releases</h2>
            <p className="muted">Fresh catalog picks for the latest family movie nights.</p>
            <div className="recommend-grid release-grid">
              {newReleases.map((item) => {
                const isSelected = selectedMovieTitles.has(item.title.trim().toLowerCase())

                return (
                  <article key={item.title} className={`recommend-card ${isSelected ? 'selected' : ''}`}>
                    <div
                      className="recommend-thumb"
                      style={{
                        backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.12), rgba(0,0,0,0.66)), url(${getRecommendationPoster(
                          item.title,
                        )})`,
                      }}
                    >
                      <div className="recommend-labels">
                        <strong>{item.genre}</strong>
                        <small>{item.year}</small>
                      </div>
                    </div>
                    <div className="recommend-body">
                      <h3>{item.title}</h3>
                      <p>{item.runtime} min - {item.kidSafe ? 'Kid-Safe' : 'Mature'}</p>
                      <div className="recommend-foot">
                        <small>{isSelected ? 'Selected to watch' : `${item.mood} mood`}</small>
                        <button
                          className="select-button"
                          type="button"
                          onClick={() => selectMovie(item)}
                          aria-pressed={isSelected}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
              {!newReleases.length && <p className="muted">No new releases available.</p>}
            </div>
          </section>
        </main>
      ) : (
        <main className="layout">
          <section className="panel form-panel">
            <h2>{`Dashboard for ${activeProfile.name}`}</h2>
            <p className="muted">Log watched movies, view profile insights, and get recommendations for this user.</p>
            <form onSubmit={addMovie} className="grid-form">
              <label>
                Title
                <input
                  value={movieForm.title}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="Movie title"
                  required
                />
              </label>

              <label>
                Genre
                <select
                  value={movieForm.genre}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, genre: event.target.value }))}
                >
                  <option>Animation</option>
                  <option>Family</option>
                  <option>Comedy</option>
                  <option>Sci-Fi</option>
                  <option>Drama</option>
                  <option>Mystery</option>
                </select>
              </label>

              <label>
                Year
                <input
                  type="number"
                  min={1950}
                  max={2030}
                  value={movieForm.year}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, year: Number(event.target.value) }))}
                />
              </label>

              <label>
                Runtime (min)
                <input
                  type="number"
                  min={60}
                  max={240}
                  value={movieForm.runtime}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, runtime: Number(event.target.value) }))}
                />
              </label>

              <label>
                Rating
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={movieForm.rating}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, rating: Number(event.target.value) }))}
                />
              </label>

              <label>
                Sentiment
                <select
                  value={movieForm.sentiment}
                  onChange={(event) =>
                    setMovieForm((prev) => ({ ...prev, sentiment: event.target.value as Sentiment }))
                  }
                >
                  <option>Loved</option>
                  <option>Liked</option>
                  <option>Watched</option>
                  <option>Disliked</option>
                </select>
              </label>

              <label>
                Viewed On
                <input
                  type="date"
                  value={movieForm.watchedOn}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, watchedOn: event.target.value }))}
                />
              </label>

              <label className="full">
                Notes
                <input
                  value={movieForm.notes}
                  onChange={(event) => setMovieForm((prev) => ({ ...prev, notes: event.target.value }))}
                  placeholder="What stood out"
                />
              </label>


              <button type="submit" className="cta">
                Add to History
              </button>
            </form>
          </section>

          <section className="panel analytics-panel">
            <h2>Analytics Dashboard</h2>
            <div className="stats">
              <article>
                <span>{movies.length}</span>
                <small>Movies Logged</small>
              </article>
              <article>
                <span>{averageRating || '--'}</span>
                <small>Avg Rating</small>
              </article>
              <article>
                <span>{genreCounts[0]?.[0] ?? '--'}</span>
                <small>Top Genre</small>
              </article>
              <article>
                <span>{memberActivity[0]?.profile.name ?? '--'}</span>
                <small>Most Active</small>
              </article>
            </div>

            <div className="chart-row">
              <div>
                <h3>Genre Split</h3>
                {genreCounts.slice(0, 4).map(([genre, count]) => (
                  <div className="bar" key={genre}>
                    <label>{genre}</label>
                    <div style={{ width: `${(count / Math.max(1, movies.length)) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div>
                <h3>Recent Trend</h3>
                {monthlyTrend.length ? (
                  monthlyTrend.map(([month, count]) => (
                    <div className="bar trend" key={month}>
                      <label>{month}</label>
                      <div style={{ width: `${count * 24}%` }} />
                    </div>
                  ))
                ) : (
                  <p className="muted">Add movies to render trends.</p>
                )}
              </div>
            </div>
          </section>

          <section className="panel list-panel">
            <h2>{`${activeProfile.name}'s Watched Movies`}</h2>
            {activeProfileMovies.length === 0 && <p className="muted">No movies logged for this profile yet.</p>}
            <div className="movie-list">
              {activeProfileMovies.map((movie) => (
                <article key={movie.id} className="movie-card">
                  <div>
                    <h3>{movie.title}</h3>
                    <p>
                      {movie.genre} - {movie.year} - {movie.runtime}m
                    </p>
                    <small>
                      {movie.sentiment} - {movie.rating}/5 -{' '}
                      {movie.viewers
                        .map((id) => profiles.find((profile) => profile.id === id)?.name)
                        .filter(Boolean)
                        .join(', ')}
                    </small>
                  </div>
                  <button onClick={() => setMovies((prev) => prev.filter((entry) => entry.id !== movie.id))}>Remove</button>
                </article>
              ))}
            </div>
          </section>

          <section className="panel rec-panel">
            <h2>AI Recommendations for {activeProfile.name}</h2>
            <div className="search-block">
              <label htmlFor="movie-search">Search movies</label>
              <input
                id="movie-search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Type a title like coco, martian, dragon..."
              />
              {searchQuery.trim() ? (
                <div className="search-results">
                  {searchedCatalog.length ? (
                    searchedCatalog.map((item) => {
                      const isSelected = selectedMovieTitles.has(item.title.trim().toLowerCase())
                      const isQueued = queuedMovieTitles.has(item.title.trim().toLowerCase())
                      const isWatched = watchedMovieTitles.has(item.title.trim().toLowerCase())

                      return (
                        <article key={item.title} className={`search-item ${isSelected ? 'selected' : ''}`}>
                          <div>
                            <strong>{item.title}</strong>
                            <span>
                              {item.year} - {item.genre} - {item.runtime} min - {item.mood}
                            </span>
                            <small>
                              {[
                                item.kidSafe ? 'Kid-Safe' : 'Mature',
                                isWatched ? 'Watched' : '',
                                isQueued ? 'Queued' : '',
                                isSelected ? 'Selected' : '',
                              ]
                                .filter(Boolean)
                                .join(' - ')}
                            </small>
                          </div>
                          <div className="search-actions">
                            <button type="button" onClick={() => queueMovie(item)} disabled={isQueued}>
                              {isQueued ? 'Queued' : 'Queue'}
                            </button>
                            <button
                              type="button"
                              className="select-button"
                              onClick={() => selectMovie(item)}
                              aria-pressed={isSelected}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </button>
                          </div>
                        </article>
                      )
                    })
                  ) : (
                    <p className="muted">No matches. Try a title, genre, year, mood, or kid-safe.</p>
                  )}
                </div>
              ) : null}
            </div>
            <div className="recommend-grid">
              {recommendations.map((rec) => {
                const isSelected = selectedMovieTitles.has(rec.title.trim().toLowerCase())

                return (
                  <article key={rec.title} className={`recommend-card ${isSelected ? 'selected' : ''}`}>
                    <div
                      className="recommend-thumb"
                      style={{
                        backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.1), rgba(0,0,0,0.7)), url(${getRecommendationPoster(
                          rec.title,
                        )})`,
                      }}
                    >
                      <div className="recommend-labels">
                        <strong>{rec.genre}</strong>
                        <small>{rec.year}</small>
                      </div>
                    </div>
                    <div className="recommend-body">
                      <h3>{rec.title}</h3>
                      <p>{rec.runtime} min - {rec.kidSafe ? 'Kid-Safe' : 'Not Kid-Safe'}</p>
                      <div className="recommend-foot">
                        <small>{isSelected ? 'Selected to watch' : rec.kidSafe ? 'Family-friendly choice' : 'Great late-night pick'}</small>
                        <button className="select-button" onClick={() => selectMovie(rec)} aria-pressed={isSelected}>
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </main>
      )}
    </div>
  )
}

export default App

