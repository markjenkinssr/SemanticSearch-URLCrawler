import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface UrlSource {
  id: string;
  root_url: string;
  last_crawled: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProcessUrlResponse {
  success: boolean;
  url: string;
  result: {
    processed: number;
    new: number;
    updated: number;
    skipped: number;
  };
  message: string;
}

export interface SearchResponse {
  success: boolean;
  query: string;
  results: Array<{
    id: string;
    title: string;
    url: string;
    content: string;
    categories?: string[];
  }>;
  count: number;
}

export interface ChangesResponse {
  success: boolean;
  url: string;
  changes: Array<{
    id: string;
    title: string;
    content: string;
    url: string;
    createdAt: string;
  }>;
  count: number;
}

export const apiService = {
  // Get all URL sources
  getUrlSources: async (): Promise<UrlSource[]> => {
    const response = await api.get<{ success: boolean; data: UrlSource[] }>('/urls');
    return response.data.data;
  },

  // Process a URL
  processUrl: async (url: string): Promise<ProcessUrlResponse> => {
    const response = await api.post<ProcessUrlResponse>('/urls', { url });
    return response.data;
  },

  // Get changes for a URL
  getChanges: async (urlId: string): Promise<ChangesResponse> => {
    const response = await api.get<ChangesResponse>(`/urls/${urlId}/changes`);
    return response.data;
  },

  // Re-process a URL
  reprocessUrl: async (urlId: string): Promise<ProcessUrlResponse & { changes: any[] }> => {
    const response = await api.post<ProcessUrlResponse & { changes: any[] }>(
      `/urls/${urlId}/process`
    );
    return response.data;
  },

  // Search
  search: async (query: string, maxResults: number = 5): Promise<SearchResponse> => {
    try {
      console.log('API: Searching with query:', query);
      const response = await api.post<SearchResponse>('/search', { query, maxResults });
      console.log('API: Search response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('API: Search error:', error);
      throw error;
    }
  },
};

