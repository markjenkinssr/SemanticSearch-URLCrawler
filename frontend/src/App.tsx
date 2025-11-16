import React, { useState, useEffect } from 'react';
import { UrlInput } from './components/UrlInput';
import { UrlList } from './components/UrlList';
import { SearchBar } from './components/SearchBar';
import { SearchResults } from './components/SearchResults';
import { ProcessUrlResponse, SearchResponse } from './services/api';

interface SearchHistoryItem {
  query: string;
  timestamp: Date;
  resultCount: number;
}

function App() {
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);

  // Load search history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('searchHistory');
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        setSearchHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        })));
      } catch (e) {
        console.error('Error loading search history:', e);
      }
    }
  }, []);

  const handleUrlProcessed = (result: ProcessUrlResponse) => {
    console.log('URL processed:', result);
    // Could trigger a refresh of the URL list here
  };

  const handleSearchResults = (results: SearchResponse) => {
    setSearchResults(results);
    
    // Add to search history
    if (results.success && results.query) {
      const historyItem: SearchHistoryItem = {
        query: results.query,
        timestamp: new Date(),
        resultCount: results.count,
      };
      
      const updatedHistory = [historyItem, ...searchHistory].slice(0, 20); // Keep last 20 searches
      setSearchHistory(updatedHistory);
      
      // Save to localStorage
      localStorage.setItem('searchHistory', JSON.stringify(updatedHistory));
    }
  };

  const handleClearResults = () => {
    setSearchResults(null);
  };

  const handleSearchFromHistory = (query: string) => {
    // Trigger a search with the historical query
    // This will be handled by the SearchBar component
    const event = new CustomEvent('searchFromHistory', { detail: { query } });
    window.dispatchEvent(event);
  };

  return (
    <div className="container">
      <header>
        <h1>Semantic Search - URL Crawler</h1>
        <p style={{ marginBottom: '2rem', color: '#7f8c8d' }}>
          Add URLs to crawl and generate vector embeddings for semantic search.
        </p>
      </header>

      <main>
        <UrlInput onProcessed={handleUrlProcessed} />
        <UrlList />
        <SearchBar 
          onSearchResults={handleSearchResults}
          searchHistory={searchHistory}
          onSearchFromHistory={handleSearchFromHistory}
        />
        <SearchResults 
          results={searchResults}
          onClear={handleClearResults}
        />
      </main>
    </div>
  );
}

export default App;

