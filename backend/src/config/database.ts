import { Pool, PoolConfig } from 'pg';

const poolConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

export const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export async function initializeDatabase(): Promise<void> {
  try {
    // Test connection
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    client.release();

    // Ensure pgvector extension is enabled
    await pool.query('CREATE EXTENSION IF NOT EXISTS vector');
    console.log('✅ pgvector extension enabled');

    // Run URL sources migration
    await pool.query(`
      CREATE TABLE IF NOT EXISTS url_sources (
        id VARCHAR(255) PRIMARY KEY,
        root_url TEXT NOT NULL UNIQUE,
        last_crawled TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Update blog_posts table if needed
    await pool.query(`
      DO $$ 
      BEGIN
        ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS source_url TEXT;
        ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64);
        ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS chunk_index INTEGER DEFAULT 0;
        ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS page_url TEXT;
      EXCEPTION
        WHEN duplicate_column THEN NULL;
      END $$;
    `);

    // Create indexes if they don't exist
    await pool.query(`
      CREATE INDEX IF NOT EXISTS blog_posts_source_url_idx ON blog_posts(source_url);
      CREATE INDEX IF NOT EXISTS blog_posts_content_hash_idx ON blog_posts(content_hash);
      CREATE INDEX IF NOT EXISTS url_sources_root_url_idx ON url_sources(root_url);
    `);

    console.log('✅ Database schema initialized');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
}

