-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create blog_posts table
CREATE TABLE IF NOT EXISTS blog_posts (
  id VARCHAR(255) PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  url TEXT NOT NULL,
  categories TEXT[],
  vector vector(768),
  combined_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on vector column for similarity search
CREATE INDEX IF NOT EXISTS blog_posts_vector_idx 
ON blog_posts 
USING ivfflat (vector vector_cosine_ops)
WITH (lists = 100);

-- Create index on created_at for sorting
CREATE INDEX IF NOT EXISTS blog_posts_created_at_idx 
ON blog_posts (created_at DESC);

