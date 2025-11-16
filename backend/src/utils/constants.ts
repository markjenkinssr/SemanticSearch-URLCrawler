export const Constants = {
  OLLAMA_KEY: 'Ollama',
  OPENAI_KEY: 'OpenAI',
  AZURE_OPENAI_KEY: 'Azure OpenAI',
  
  TEXT_EMBEDDING_3_LARGE_MODEL: 'text-embedding-3-large',
  TEXT_EMBEDDING_3_SMALL_MODEL: 'text-embedding-3-small',
  TEXT_EMBEDDING_ADA_MODEL: 'text-embedding-ada-002',
  
  DEFAULT_VECTOR_DIMENSIONS: 768,
  DEFAULT_COLLECTION_NAME: 'blog_posts',
  DEFAULT_MAX_RESULTS: 5,
} as const;

