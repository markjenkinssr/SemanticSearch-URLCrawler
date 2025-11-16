import React from 'react';
import { SearchResponse } from '../services/api';

interface SearchResultsProps {
  results: SearchResponse | null;
  onClear?: () => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({ results, onClear }) => {
  if (!results) {
    return null;
  }

  return (
    <div className="card" role="region" aria-labelledby="results-heading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 id="results-heading" style={{ margin: 0 }}>
          Search Results ({results.count})
        </h2>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            style={{
              backgroundColor: '#e74c3c',
              padding: '0.5rem 1rem',
              fontSize: '0.875rem',
            }}
            aria-label="Clear search results"
          >
            Clear Results
          </button>
        )}
      </div>
      <p style={{ marginBottom: '1rem', color: '#7f8c8d' }}>
        Query: &quot;{results.query}&quot;
      </p>

      {results.results.length === 0 ? (
        <p>No results found.</p>
      ) : (
        <ul role="list">
          {results.results.map((result) => (
            <li key={result.id} style={{ padding: '1rem', border: '1px solid #eee', marginBottom: '0.5rem', borderRadius: '4px' }}>
              <h3 style={{ marginBottom: '0.5rem', color: '#2c3e50' }}>
                {result.title}
              </h3>
              <p style={{ marginBottom: '0.5rem', color: '#555' }}>
                {result.content}
              </p>
              <a 
                href={result.url} 
                target="_blank" 
                rel="noopener noreferrer"
                aria-label={`Open ${result.title} in new tab`}
              >
                {result.url}
              </a>
              {result.categories && result.categories.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <small style={{ color: '#7f8c8d' }}>
                    Categories: {result.categories.join(', ')}
                  </small>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

