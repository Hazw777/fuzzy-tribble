import './App.css';
import { useState, useEffect } from 'react';

// Simple hash function for passwords
const simpleHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
};

function App() {
  // Authentication states
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isSignup, setIsSignup] = useState(false);
  
  // Auth form inputs
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  
  // Users database (loaded from localStorage)
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('pokemonUsers');
    return saved ? JSON.parse(saved) : [];
  });

  // Search/Pokemon states
  const [currentPage, setCurrentPage] = useState('home');
  const [searchInput, setSearchInput] = useState('');
  const [pokemon, setPokemon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [searchHistory, setSearchHistory] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pokemonSearchHistory');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  // Load favorites from localStorage on mount (per user)
  useEffect(() => {
    if (currentUser) {
      const userFavorites = localStorage.getItem(`pokemonFavorites_${currentUser.id}`);
      if (userFavorites) {
        setFavorites(JSON.parse(userFavorites));
      } else {
        setFavorites([]);
      }
    }
  }, [currentUser]);

  // Save favorites to localStorage whenever they change
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(`pokemonFavorites_${currentUser.id}`, JSON.stringify(favorites));
    }
  }, [favorites, currentUser]);

  // Check for existing session on mount
  useEffect(() => {
    const sessionUser = sessionStorage.getItem('pokemonSessionUser');
    if (sessionUser) {
      const user = JSON.parse(sessionUser);
      setCurrentUser(user);
      setIsLoggedIn(true);
    }
  }, []);

  const handleSignup = () => {
    setAuthError('');
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError('Username and password required');
      return;
    }
    if (users.some(u => u.username === authUsername)) {
      setAuthError('Username already exists');
      return;
    }

    const newUser = {
      id: Date.now(),
      username: authUsername,
      passwordHash: simpleHash(authPassword),
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    localStorage.setItem('pokemonUsers', JSON.stringify(updatedUsers));

    // Auto-login after signup
    setCurrentUser(newUser);
    setIsLoggedIn(true);
    sessionStorage.setItem('pokemonSessionUser', JSON.stringify(newUser));
    setAuthUsername('');
    setAuthPassword('');
    setIsSignup(false);
  };

  const handleLogin = () => {
    setAuthError('');
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError('Username and password required');
      return;
    }

    const user = users.find(
      u => u.username === authUsername && u.passwordHash === simpleHash(authPassword)
    );

    if (!user) {
      setAuthError('Invalid username or password');
      return;
    }

    setCurrentUser(user);
    setIsLoggedIn(true);
    sessionStorage.setItem('pokemonSessionUser', JSON.stringify(user));
    setAuthUsername('');
    setAuthPassword('');
    setIsSignup(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsLoggedIn(false);
    setFavorites([]);
    setCurrentPage('home');
    sessionStorage.removeItem('pokemonSessionUser');
    setAuthUsername('');
    setAuthPassword('');
  };

  const searchPokemon = async (e) => {
    e.preventDefault();
    if (!searchInput.trim()) {
      setError('Please enter a Pokémon name');
      return;
    }

    setLoading(true);
    setError('');
    setPokemon(null);

    try {
      const response = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${searchInput.toLowerCase()}`
      );

      if (!response.ok) {
        throw new Error('Pokémon not found!');
      }

      const data = await response.json();
      setPokemon(data);
      
      // Add to search history (keep last 5, no duplicates)
      const newHistory = [
        data,
        ...searchHistory.filter(p => p.id !== data.id)
      ].slice(0, 5);
      setSearchHistory(newHistory);
      localStorage.setItem('pokemonSearchHistory', JSON.stringify(newHistory));
      
      setSearchInput('');
    } catch (err) {
      setError(err.message);
      setPokemon(null);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = (poke) => {
    const isFavorited = favorites.some(fav => fav.id === poke.id);
    if (isFavorited) {
      setFavorites(favorites.filter(fav => fav.id !== poke.id));
    } else {
      setFavorites([
        ...favorites,
        {
          id: poke.id,
          name: poke.name,
          image: poke.sprites.front_default,
          types: poke.types,
        }
      ]);
    }
  };

  const isFavorited = pokemon && favorites.some(fav => fav.id === pokemon.id);

  return (
    <div className="App">
      {!isLoggedIn ? (
        // LOGIN / SIGNUP PAGE
        <div className="container">
          <div className="auth-container">
            <h1 className="auth-title">⚡ Pokédex</h1>
            <p className="auth-subtitle">Gotta catch 'em all!</p>

            {isSignup ? (
              <div className="auth-form">
                <h2>Create Account</h2>
                <input
                  type="text"
                  placeholder="Username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  className="auth-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleSignup()}
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="auth-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleSignup()}
                />
                {authError && <div className="auth-error">{authError}</div>}
                <button className="auth-btn" onClick={handleSignup}>Sign Up</button>
                <p className="auth-toggle">
                  Already have an account?{' '}
                  <button className="toggle-btn" onClick={() => {
                    setIsSignup(false);
                    setAuthError('');
                  }}>
                    Login
                  </button>
                </p>
              </div>
            ) : (
              <div className="auth-form">
                <h2>Login</h2>
                <input
                  type="text"
                  placeholder="Username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  className="auth-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="auth-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
                {authError && <div className="auth-error">{authError}</div>}
                <button className="auth-btn" onClick={handleLogin}>Login</button>
                <p className="auth-toggle">
                  Don't have an account?{' '}
                  <button className="toggle-btn" onClick={() => {
                    setIsSignup(true);
                    setAuthError('');
                  }}>
                    Sign Up
                  </button>
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        // MAIN APP (LOGGED IN)
        <div className="container">
          <header className="header">
            <div className="header-content">
              <h1>⚡ Pokédex</h1>
              <p>Search and save your favorite Pokémon</p>
            </div>
            <div className="user-bar">
              <span className="welcome-text">Welcome, <strong>{currentUser.username}</strong>! 👋</span>
              <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </div>
          </header>

          <nav className="nav-tabs">
            <button
              className={`nav-tab ${currentPage === 'home' ? 'active' : ''}`}
              onClick={() => setCurrentPage('home')}
            >
              🏠 Home
            </button>
            <button
              className={`nav-tab ${currentPage === 'favorites' ? 'active' : ''}`}
              onClick={() => setCurrentPage('favorites')}
            >
              ❤️ Favorites ({favorites.length})
            </button>
            <button
              className={`nav-tab ${currentPage === 'about' ? 'active' : ''}`}
              onClick={() => setCurrentPage('about')}
            >
              ℹ️ About
            </button>
          </nav>

          {currentPage === 'home' && (
            <div className="page-content">
              <form onSubmit={searchPokemon} className="search-form">
                <input
                  type="text"
                  placeholder="Enter Pokémon name (e.g., pikachu)"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="search-input"
                  onKeyPress={(e) => e.key === 'Enter' && searchPokemon(e)}
                />
                <button type="submit" className="search-btn">
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </form>

              {searchHistory.length > 0 && (
                <div className="search-history">
                  <p className="history-label">🕐 Recent Searches:</p>
                  <div className="history-chips">
                    {searchHistory.map((poke) => (
                      <button
                        key={poke.id}
                        className="history-chip"
                        onClick={() => {
                          setPokemon(poke);
                          setError('');
                        }}
                      >
                        {poke.name.charAt(0).toUpperCase() + poke.name.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && <div className="error-message">{error}</div>}

              {loading && <div className="loading">🔄 Loading Pokémon data...</div>}

              {pokemon && (
                <div className="pokemon-card">
                  <div className="pokemon-image-container">
                    <img
                      src={pokemon.sprites.front_default}
                      alt={pokemon.name}
                      className="pokemon-image"
                    />
                  </div>
                  <div className="pokemon-info">
                    <h2 className="pokemon-name">
                      {pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}
                    </h2>
                    <div className="pokemon-id">#{pokemon.id.toString().padStart(3, '0')}</div>

                    <div className="types">
                      {pokemon.types.map((type, idx) => (
                        <span key={idx} className={`type-badge type-${type.type.name}`}>
                          {type.type.name}
                        </span>
                      ))}
                    </div>

                    <div className="stats">
                      <h3>Stats</h3>
                      {pokemon.stats.map((stat, idx) => (
                        <div key={idx} className="stat">
                          <span className="stat-name">{stat.stat.name}:</span>
                          <div className="stat-bar">
                            <div
                              className="stat-fill"
                              style={{ width: `${(stat.base_stat / 150) * 100}%` }}
                            ></div>
                          </div>
                          <span className="stat-value">{stat.base_stat}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      className={`favorite-btn ${isFavorited ? 'favorited' : ''}`}
                      onClick={() => toggleFavorite(pokemon)}
                    >
                      {isFavorited ? '❤️ Remove from Favorites' : '🤍 Add to Favorites'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentPage === 'favorites' && (
            <div className="page-content">
              {favorites.length === 0 ? (
                <div className="empty-state">
                  <p>No favorites yet! Search for Pokémon and add them to your collection.</p>
                </div>
              ) : (
                <div className="favorites-grid">
                  {favorites.map((fav) => (
                    <div key={fav.id} className="favorite-card">
                      <img src={fav.image} alt={fav.name} className="favorite-image" />
                      <h3>{fav.name.charAt(0).toUpperCase() + fav.name.slice(1)}</h3>
                      <div className="favorite-types">
                        {fav.types.map((type, idx) => (
                          <span key={idx} className={`type-badge type-${type.type.name}`}>
                            {type.type.name}
                          </span>
                        ))}
                      </div>
                      <button
                        className="remove-btn"
                        onClick={() => setFavorites(favorites.filter(f => f.id !== fav.id))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentPage === 'about' && (
            <div className="page-content">
              <div className="about-section">
                <h2>About Pokédex</h2>
                <div className="about-content">
                  <p>Welcome to <strong>Pokédex</strong>, your interactive guide to exploring Pokémon from around the world!</p>
                  
                  <h3>Features</h3>
                  <ul>
                    <li>🔍 <strong>Search</strong> - Search for any Pokémon by name to view detailed stats</li>
                    <li>❤️ <strong>Favorites</strong> - Save your favorite Pokémon to your personal collection</li>
                    <li>👤 <strong>User Accounts</strong> - Create an account to keep your favorites safe across sessions</li>
                    <li>📊 <strong>Detailed Stats</strong> - View HP, Attack, Defense, and more for each Pokémon</li>
                    <li>🎨 <strong>Type Badges</strong> - Easily identify Pokémon types with color-coded badges</li>
                  </ul>

                  <h3>About This Project</h3>
                  <p>This Pokédex app demonstrates modern web development concepts including:</p>
                  <ul>
                    <li>Client-side routing (Single Page Application)</li>
                    <li>User authentication and session management</li>
                    <li>Local storage for persistent data</li>
                    <li>API integration with real-time data</li>
                    <li>Responsive and interactive UI design</li>
                  </ul>

                  <h3>Data Source</h3>
                  <p>All Pokémon data is provided by the <strong>Pokémon API (PokéAPI)</strong> - a free, RESTful API dedicated to Pokémon.</p>
                  <p>
                    Visit <a href="https://pokeapi.co" target="_blank" rel="noopener noreferrer" className="about-link">pokeapi.co</a> to learn more about the API and contribute to the project.
                  </p>

                  <h3>Credits</h3>
                  <p>Built with ❤️ using React and powered by PokéAPI. Created for Pokémon fans and web developers everywhere!</p>
                  <p className="footer-text">© 2026 Pokédex. Pokémon is a trademark of The Pokémon Company International.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
