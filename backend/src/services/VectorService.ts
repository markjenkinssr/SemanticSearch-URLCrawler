import { pool } from '../config/database';
import { BlogPost, BlogPostModel } from '../models/BlogPost';
import { Constants } from '../utils/constants';

export class VectorService {
  private collectionName: string;
  private dimensions: number;

  constructor(collectionName?: string, dimensions?: number) {
    this.collectionName = collectionName || Constants.DEFAULT_COLLECTION_NAME;
    this.dimensions = dimensions || parseInt(process.env.VECTOR_DIMENSIONS || '768', 10);
  }

  async initialize(): Promise<void> {
    try {
      // Create blog_posts table with pgvector support
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ${this.collectionName} (
          id VARCHAR(255) PRIMARY KEY,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          url TEXT NOT NULL,
          categories TEXT[],
          vector vector(${this.dimensions}),
          combined_text TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create index on vector column for similarity search
      await pool.query(`
        CREATE INDEX IF NOT EXISTS ${this.collectionName}_vector_idx 
        ON ${this.collectionName} 
        USING ivfflat (vector vector_cosine_ops)
        WITH (lists = 100)
      `);

      console.log(`✅ Vector service initialized for collection: ${this.collectionName}`);
    } catch (error) {
      console.error('❌ Error initializing vector service:', error);
      throw error;
    }
  }

  async clearAllData(): Promise<void> {
    try {
      await pool.query(`TRUNCATE TABLE ${this.collectionName}`);
      console.log('✅ All data cleared');
    } catch (error) {
      console.error('❌ Error clearing data:', error);
      throw error;
    }
  }

  async saveBlogPost(blogPost: BlogPost): Promise<BlogPost> {
    try {
      const query = `
        INSERT INTO ${this.collectionName} 
        (id, title, content, url, categories, vector, combined_text, created_at)
        VALUES ($1, $2, $3, $4, $5, $6::vector, $7, $8)
        ON CONFLICT (id) 
        DO UPDATE SET
          title = EXCLUDED.title,
          content = EXCLUDED.content,
          url = EXCLUDED.url,
          categories = EXCLUDED.categories,
          vector = EXCLUDED.vector,
          combined_text = EXCLUDED.combined_text
      `;

      // Format vector as PostgreSQL array string: '[1,2,3]'
      const vectorString = blogPost.vector 
        ? `[${blogPost.vector.join(',')}]` 
        : null;

      await pool.query(query, [
        blogPost.id,
        blogPost.title,
        blogPost.content,
        blogPost.url,
        blogPost.categories,
        vectorString,
        blogPost.combinedText,
        blogPost.createdAt,
      ]);

      return blogPost;
    } catch (error) {
      console.error('❌ Error saving blog post:', error);
      throw error;
    }
  }

  async searchSimilarBlogPosts(
    queryVector: number[],
    maxResults: number = Constants.DEFAULT_MAX_RESULTS
  ): Promise<BlogPost[]> {
    try {
      // Format vector as PostgreSQL array string: '[1,2,3]'
      const vectorString = `[${queryVector.join(',')}]`;
      
      const query = `
        SELECT 
          id,
          title,
          content,
          url,
          categories,
          combined_text,
          created_at,
          1 - (vector <=> $1::vector) as similarity
        FROM ${this.collectionName}
        WHERE vector IS NOT NULL
        ORDER BY vector <=> $1::vector
        LIMIT $2
      `;

      const result = await pool.query(query, [vectorString, maxResults]);

      return result.rows.map((row) => {
        const blogPost = new BlogPostModel({
          id: row.id,
          title: row.title,
          content: row.content,
          url: row.url,
          categories: row.categories || [],
          combinedText: row.combined_text,
          createdAt: new Date(row.created_at),
        });
        return blogPost;
      });
    } catch (error) {
      console.error('❌ Error searching blog posts:', error);
      throw error;
    }
  }
}

