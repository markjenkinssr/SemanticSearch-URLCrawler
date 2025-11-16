import React, { useState, useEffect } from 'react';
import { apiService, SearchResponse } from '../services/api';

interface SearchHistoryItem {
  query: string;
  timestamp: Date;
  resultCount: number;
}

interface SearchBarProps {
  onSearchResults: (results: SearchResponse) => void;
  searchHistory?: SearchHistoryItem[];
  onSearchFromHistory?: (query: string) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ 
  onSearchResults, 
  searchHistory = [],
  onSearchFromHistory 
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Listen for search from history events
  useEffect(() => {
    const handleSearchFromHistory = (event: CustomEvent) => {
      const queryToSearch = event.detail.query;
      setQuery(queryToSearch);
      // Small delay to ensure state is updated, then trigger search
      setTimeout(() => {
        const form = document.querySelector('form[aria-label="Search form"]') as HTMLFormElement;
        if (form) {
          form.requestSubmit();
        }
      }, 100);
    };

    window.addEventListener('searchFromHistory', handleSearchFromHistory as EventListener);
    return () => {
      window.removeEventListener('searchFromHistory', handleSearchFromHistory as EventListener);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError(null);
    setShowHistory(false);

    try {
      console.log('Searching for:', query);
      const results = await apiService.search(query, 10);
      console.log('Search results:', results);
      onSearchResults(results);
    } catch (err: any) {
      console.error('Search error:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Search failed';
      setError(errorMessage);
      // Still call onSearchResults with empty results to clear previous results
      onSearchResults({
        success: false,
        query,
        results: [],
        count: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" role="search" aria-labelledby="search-heading">
      <h2 id="search-heading">Semantic Search</h2>
      <form onSubmit={handleSubmit} aria-label="Search form">
        <label htmlFor="search-input">
          Search Query
          <input
            id="search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter your search query..."
            disabled={loading}
            aria-required="true"
            aria-describedby="search-help"
          />
        </label>
        <p id="search-help" className="info" style={{ fontSize: '0.9rem', marginTop: '-0.5rem' }}>
          Search across all processed URLs using semantic similarity. Results are ranked by relevance.
        </p>
        
        {error && (
          <div className="error" role="alert" aria-live="polite">
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <button type="submit" disabled={loading} aria-busy={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
          {searchHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              style={{ backgroundColor: '#95a5a6' }}
              aria-expanded={showHistory}
            >
              {showHistory ? 'Hide' : 'Show'} History ({searchHistory.length})
            </button>
          )}
        </div>

        {showHistory && searchHistory.length > 0 && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f9f9f9', borderRadius: '4px' }}>
            <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>Search History</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {searchHistory.map((item, index) => (
                <li
                  key={index}
                  style={{
                    padding: '0.5rem',
                    borderBottom: '1px solid #eee',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                  onClick={() => {
                    setQuery(item.query);
                    setShowHistory(false);
                    handleSubmit(new Event('submit') as any);
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#ecf0f1';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <span>
                    <strong>{item.query}</strong>
                    <br />
                    <small style={{ color: '#7f8c8d' }}>
                      {item.timestamp.toLocaleString()} • {item.resultCount} result{item.resultCount !== 1 ? 's' : ''}
                    </small>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuery(item.query);
                      setShowHistory(false);
                    }}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.875rem',
                      backgroundColor: '#3498db',
                    }}
                  >
                    Use
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </div>
  );
};

