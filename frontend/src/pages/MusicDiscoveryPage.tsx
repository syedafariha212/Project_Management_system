import { useState } from "react";
import { AudioLines, Headphones, LockKeyhole, Music2, Search, Sparkles } from "lucide-react";

const genres = [
  "English", "Hindi", "French", "Funk", "Pop", "R&B", "Hip-hop", "Rap",
  "Indie", "Rock", "Electronic", "Jazz", "Classical", "Lo-fi", "K-pop",
  "Afrobeat", "Instrumental", "Bollywood", "Punjabi", "International",
];

const moods = [
  "Chill", "Focus", "Night Drive", "Happy", "Romantic", "Energetic",
  "Workout", "Sad", "Party", "Relax", "Late Night",
];

export default function MusicDiscoveryPage() {
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);

  function toggle(value: string, values: string[], setValues: (next: string[]) => void) {
    setValues(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }

  return (
    <section className="music-discovery" aria-labelledby="vyora-music-title">
      <header className="music-hero">
        <div className="music-hero-copy">
          <span className="music-kicker"><Headphones size={14} /> VYORA MUSIC</span>
          <h2 id="vyora-music-title">A soundtrack from around the world.</h2>
          <p>Explore by language, genre, and mood. Playback will appear when a licensed catalog is connected.</p>
        </div>
        <div className="music-hero-art" aria-hidden="true">
          <span className="music-disc"><i /><i /><i /><b /></span>
          <span className="music-art-spark"><AudioLines size={17} /></span>
        </div>
      </header>

      <section className="music-provider-panel" aria-labelledby="music-provider-title">
        <span className="music-provider-icon"><LockKeyhole size={19} /></span>
        <div className="music-provider-copy">
          <span className="music-kicker">CATALOG STATUS</span>
          <h3 id="music-provider-title">No licensed music provider is configured.</h3>
          <p>
            No songs or playback controls are shown until VYORA has an approved catalog and its required credentials.
            Jamendo offers Creative Commons music, but its API terms require a separate commercial license for
            commercial use and attribution to each artist and track. Apple Music requires developer credentials,
            user authorization, and an eligible subscription for playback.
          </p>
          <div className="music-provider-links">
            <a href="https://developer.jamendo.com/v3.0/docs" target="_blank" rel="noreferrer">Jamendo API terms and docs</a>
            <a href="https://developer.apple.com/documentation/applemusicapi" target="_blank" rel="noreferrer">Apple Music API docs</a>
          </div>
        </div>
        <span className="music-provider-badge"><span /> NOT CONNECTED</span>
      </section>

      <section className="music-section music-catalog-section" aria-labelledby="music-search-title">
        <div className="music-section-heading">
          <div><span className="music-kicker">DISCOVER</span><h3 id="music-search-title">Search the catalog</h3></div>
        </div>
        <label className="music-search-box">
          <Search size={17} />
          <input
            type="search"
            disabled
            placeholder="Search songs, artists, albums, and playlists"
            aria-describedby="music-search-note"
          />
        </label>
        <p className="music-caption" id="music-search-note">
          Search is unavailable until a provider is configured; this field does not send or store your query.
        </p>
      </section>

      <section className="music-section" aria-labelledby="music-genres-title">
        <div className="music-section-heading">
          <div><span className="music-kicker">FIND YOUR FREQUENCY</span><h3 id="music-genres-title">Browse genres</h3></div>
          <span className="music-section-aside">{selectedGenres.length} selected</span>
        </div>
        <div className="music-tag-grid">
          {genres.map((genre, index) => (
            <button
              type="button"
              key={genre}
              className={`music-tag-card music-tag-tone-${index % 5} ${selectedGenres.includes(genre) ? "selected" : ""}`}
              aria-pressed={selectedGenres.includes(genre)}
              onClick={() => toggle(genre, selectedGenres, setSelectedGenres)}
            >
              <span>{genreMark(index)}</span>{genre}
            </button>
          ))}
        </div>
      </section>

      <section className="music-section" aria-labelledby="music-moods-title">
        <div className="music-section-heading">
          <div><span className="music-kicker">SET THE TONE</span><h3 id="music-moods-title">Discover by mood</h3></div>
          <span className="music-section-aside">{selectedMoods.length} selected</span>
        </div>
        <div className="music-mood-grid">
          {moods.map((mood, index) => (
            <button
              type="button"
              key={mood}
              className={`music-mood-card music-mood-tone-${index % 5} ${selectedMoods.includes(mood) ? "selected" : ""}`}
              aria-pressed={selectedMoods.includes(mood)}
              onClick={() => toggle(mood, selectedMoods, setSelectedMoods)}
            >
              <Sparkles size={14} />{mood}
            </button>
          ))}
        </div>
        <p className="music-caption">Selections currently apply to this view only; personalized catalog recommendations need provider integration.</p>
      </section>

      <section className="music-playback-placeholder" aria-label="Music player status">
        <span className="music-playback-icon"><Music2 size={20} /></span>
        <div>
          <span className="music-kicker">YOUR PLAYER</span>
          <strong>Playback is waiting for a licensed catalog.</strong>
          <p>There are no playable tracks yet. VYORA will only enable playback for catalog items with verified provider and license details.</p>
        </div>
      </section>
    </section>
  );
}

function genreMark(index: number): string {
  return ["◌", "≈", "✦", "∿", "◍"][index % 5];
}
