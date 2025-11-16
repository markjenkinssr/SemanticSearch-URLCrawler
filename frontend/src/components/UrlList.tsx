import React, { useState, useEffect } from 'react';
import { apiService, UrlSource, ChangesResponse } from '../services/api';

export const UrlList: React.FC = () => {
  const [urls, setUrls] = useState<UrlSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUrlId, setSelectedUrlId] = useState<string | null>(null);
  const [changes, setChanges] = useState<ChangesResponse | null>(null);
  const [loadingChanges, setLoadingChanges] = useState(false);

  useEffect(() => {
    loadUrls();
  }, []);

  const loadUrls = async () => {
    try {
      setLoading(true);
      const data = await apiService.getUrlSources();
      setUrls(data);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to load URLs');
    } finally {
      setLoading(false);
    }
  };

  const handleViewChanges = async (urlId: string) => {
    setSelectedUrlId(urlId);
    setLoadingChanges(true);
    setChanges(null);

    try {
      const data = await apiService.getChanges(urlId);
      setChanges(data);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to load changes');
    } finally {
      setLoadingChanges(false);
    }
  };

  const handleReprocess = async (urlId: string) => {
    setLoadingChanges(true);
    setChanges(null);

    try {
      const result = await apiService.reprocessUrl(urlId);
      setChanges({
        success: true,
        url: result.url,
        changes: result.changes || [],
        count: result.changes?.length || 0,
      });
      await loadUrls(); // Refresh the list
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to reprocess URL');
    } finally {
      setLoadingChanges(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading URLs...</div>;
  }

  return (
    <div className="card" role="region" aria-labelledby="url-list-heading">
      <h2 id="url-list-heading">Processed URLs</h2>
      
      {error && (
        <div className="error" role="alert" aria-live="polite">
          {error}
        </div>
      )}

      {urls.length === 0 ? (
        <p>No URLs processed yet. Add a URL above to get started.</p>
      ) : (
        <ul role="list">
          {urls.map((urlSource) => (
            <li key={urlSource.id} style={{ padding: '1rem', border: '1px solid #eee', marginBottom: '0.5rem', borderRadius: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <strong>{urlSource.root_url}</strong>
                  <br />
                  <small style={{ color: '#7f8c8d' }}>
                    Last crawled: {urlSource.last_crawled 
                      ? new Date(urlSource.last_crawled).toLocaleString()
                      : 'Never'}
                  </small>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => handleViewChanges(urlSource.id)}
                    aria-label={`View changes for ${urlSource.root_url}`}
                  >
                    View Changes
                  </button>
                  <button
                    onClick={() => handleReprocess(urlSource.id)}
                    aria-label={`Reprocess ${urlSource.root_url}`}
                  >
                    Reprocess
                  </button>
                </div>
              </div>

              {selectedUrlId === urlSource.id && (
                <div style={{ marginTop: '1rem', padding: '1rem', background: '#f9f9f9', borderRadius: '4px' }}>
                  {loadingChanges ? (
                    <div className="loading">Loading changes...</div>
                  ) : changes ? (
                    <div>
                      <h3>Changes ({changes.count})</h3>
                      {changes.changes.length === 0 ? (
                        <p>No changes found.</p>
                      ) : (
                        <ul>
                          {changes.changes.slice(0, 10).map((change) => (
                            <li key={change.id} style={{ marginBottom: '0.5rem' }}>
                              <strong>{change.title}</strong>
                              <br />
                              <small>{change.content}</small>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

