-- Create url_sources table to track root URLs
CREATE TABLE IF NOT EXISTS url_sources (
  id VARCHAR(255) PRIMARY KEY,
  root_url TEXT NOT NULL UNIQUE,
  last_crawled TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Update blog_posts table to support URL sources and change detection
ALTER TABLE blog_posts 
ADD COLUMN IF NOT EXISTS source_url TEXT,
ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64),
ADD COLUMN IF NOT EXISTS chunk_index INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS page_url TEXT;

-- Create index on source_url for filtering
CREATE INDEX IF NOT EXISTS blog_posts_source_url_idx ON blog_posts(source_url);

-- Create index on content_hash for change detection
CREATE INDEX IF NOT EXISTS blog_posts_content_hash_idx ON blog_posts(content_hash);

-- Create index on root_url for url_sources
CREATE INDEX IF NOT EXISTS url_sources_root_url_idx ON url_sources(root_url);

