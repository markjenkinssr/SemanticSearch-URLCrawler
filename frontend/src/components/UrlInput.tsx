import React, { useState } from 'react';
import { apiService, ProcessUrlResponse } from '../services/api';

interface UrlInputProps {
  onProcessed: (result: ProcessUrlResponse) => void;
}

export const UrlInput: React.FC<UrlInputProps> = ({ onProcessed }) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      setError('Please enter a valid URL (e.g., https://example.com)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await apiService.processUrl(url);
      setSuccess(result.message);
      setUrl('');
      onProcessed(result);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to process URL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" role="region" aria-labelledby="url-input-heading">
      <h2 id="url-input-heading">Add URL to Process</h2>
      <form onSubmit={handleSubmit} aria-label="URL input form">
        <label htmlFor="url-input">
          Root URL
          <input
            id="url-input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            disabled={loading}
            aria-required="true"
            aria-describedby="url-help"
          />
        </label>
        <p id="url-help" className="info" style={{ fontSize: '0.9rem', marginTop: '-0.5rem' }}>
          Enter a URL to crawl and generate vector embeddings. The system will extract text content and create searchable vectors.
        </p>
        
        {error && (
          <div className="error" role="alert" aria-live="polite">
            {error}
          </div>
        )}
        
        {success && (
          <div className="success" role="alert" aria-live="polite">
            {success}
          </div>
        )}

        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? 'Processing...' : 'Process URL'}
        </button>
      </form>
    </div>
  );
};

