import axios from 'axios';
import * as crypto from 'crypto';
import { JSDOM } from 'jsdom';
import { v4 as uuidv4 } from 'uuid';
import { OllamaService } from './OllamaService';
import { VectorService } from './VectorService';
import { pool } from '../config/database';
import { BlogPostModel } from '../models/BlogPost';

export interface CrawlResult {
  url: string;
  title: string;
  content: string;
  chunks: string[];
  hash: string;
}

export class UrlCrawlerService {
  private ollamaService: OllamaService;
  private vectorService: VectorService;
  private readonly CHUNK_SIZE = 1000; // Characters per chunk
  private readonly CHUNK_OVERLAP = 200; // Overlap between chunks

  constructor() {
    this.ollamaService = new OllamaService();
    this.vectorService = new VectorService();
  }

  /**
   * Crawl a single URL and extract text content
   */
  async crawlUrl(url: string): Promise<CrawlResult> {
    try {
      console.log(`📡 Crawling URL: ${url}`);
      
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        validateStatus: (status) => status < 500,
      });

      if (response.status !== 200) {
        throw new Error(`HTTP ${response.status}: Failed to fetch URL`);
      }

      // Parse HTML and extract text
      const dom = new JSDOM(response.data);
      const document = dom.window.document;

      // Remove script and style elements
      const scripts = document.querySelectorAll('script, style, noscript');
      scripts.forEach((el) => el.remove());

      // Extract title
      const title = document.querySelector('title')?.textContent?.trim() || url;

      // Extract main content (try common content selectors)
      const contentSelectors = [
        'main',
        'article',
        '[role="main"]',
        '.content',
        '#content',
        'body',
      ];

      let contentElement = null;
      for (const selector of contentSelectors) {
        contentElement = document.querySelector(selector);
        if (contentElement) break;
      }

      const textContent = contentElement
        ? contentElement.textContent || ''
        : document.body.textContent || '';

      // Clean and normalize text
      const cleanedContent = this.cleanText(textContent);

      // Split into chunks
      const chunks = this.splitIntoChunks(cleanedContent);

      // Calculate content hash
      const hash = this.calculateHash(cleanedContent);

      return {
        url,
        title,
        content: cleanedContent,
        chunks,
        hash,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to crawl URL: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Process a URL: crawl, generate embeddings, and store in database
   */
  async processUrl(rootUrl: string): Promise<{
    processed: number;
    new: number;
    updated: number;
    skipped: number;
  }> {
    try {
      // Register or get URL source
      const urlSourceId = await this.registerUrlSource(rootUrl);

      // Crawl the URL
      const crawlResult = await this.crawlUrl(rootUrl);

      let newCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;

      // Process each chunk
      for (let i = 0; i < crawlResult.chunks.length; i++) {
        const chunk = crawlResult.chunks[i];
        const chunkHash = this.calculateHash(chunk);

        // Check if this chunk already exists
        const existing = await this.findExistingChunk(rootUrl, chunkHash);

        if (existing) {
          // Update if content changed
          if (existing.content_hash !== chunkHash) {
            const embedding = await this.ollamaService.generateEmbedding(chunk);
            await this.updateChunk(existing.id, chunk, embedding, chunkHash);
            updatedCount++;
          } else {
            skippedCount++;
          }
        } else {
          // New chunk - create embedding and store
          const embedding = await this.ollamaService.generateEmbedding(chunk);
          await this.saveChunk(
            rootUrl,
            crawlResult.title,
            chunk,
            embedding,
            chunkHash,
            i
          );
          newCount++;
        }

        // Progress update every 5 chunks
        if ((i + 1) % 5 === 0) {
          console.log(`⚡ Processed ${i + 1}/${crawlResult.chunks.length} chunks`);
        }
      }

      // Update last_crawled timestamp
      await this.updateLastCrawled(urlSourceId);

      return {
        processed: crawlResult.chunks.length,
        new: newCount,
        updated: updatedCount,
        skipped: skippedCount,
      };
    } catch (error) {
      console.error('❌ Error processing URL:', error);
      throw error;
    }
  }

  /**
   * Get changes since last crawl
   */
  async getChanges(rootUrl: string): Promise<BlogPost[]> {
    try {
      const result = await pool.query(
        `SELECT id, title, content, url, source_url, content_hash, chunk_index, created_at
         FROM blog_posts
         WHERE source_url = $1
         ORDER BY chunk_index ASC`,
        [rootUrl]
      );

      return result.rows.map((row) => {
        const blogPost = new BlogPostModel({
          id: row.id,
          title: row.title,
          content: row.content,
          url: row.url || rootUrl,
          createdAt: new Date(row.created_at),
        });
        return blogPost;
      });
    } catch (error) {
      console.error('❌ Error getting changes:', error);
      throw error;
    }
  }

  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
      .replace(/\n\s*\n/g, '\n') // Remove empty lines
      .trim();
  }

  private splitIntoChunks(text: string): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + this.CHUNK_SIZE, text.length);
      let chunk = text.substring(start, end);

      // Try to break at sentence boundary
      if (end < text.length) {
        const lastPeriod = chunk.lastIndexOf('.');
        const lastNewline = chunk.lastIndexOf('\n');
        const breakPoint = Math.max(lastPeriod, lastNewline);

        if (breakPoint > this.CHUNK_SIZE * 0.5) {
          chunk = text.substring(start, start + breakPoint + 1);
          start += breakPoint + 1 - this.CHUNK_OVERLAP;
        } else {
          start = end - this.CHUNK_OVERLAP;
        }
      } else {
        start = end;
      }

      if (chunk.trim().length > 0) {
        chunks.push(chunk.trim());
      }
    }

    return chunks;
  }

  private calculateHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  private async registerUrlSource(rootUrl: string): Promise<string> {
    const id = uuidv4();

    await pool.query(
      `INSERT INTO url_sources (id, root_url, created_at, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (root_url) 
       DO UPDATE SET updated_at = CURRENT_TIMESTAMP
       RETURNING id`,
      [id, rootUrl]
    );

    const result = await pool.query(
      'SELECT id FROM url_sources WHERE root_url = $1',
      [rootUrl]
    );

    return result.rows[0].id;
  }

  private async findExistingChunk(
    sourceUrl: string,
    hash: string
  ): Promise<any> {
    const result = await pool.query(
      `SELECT id, content_hash FROM blog_posts 
       WHERE source_url = $1 AND content_hash = $2 
       LIMIT 1`,
      [sourceUrl, hash]
    );

    return result.rows[0] || null;
  }

  private async saveChunk(
    sourceUrl: string,
    title: string,
    content: string,
    embedding: number[],
    hash: string,
    chunkIndex: number
  ): Promise<void> {
    const id = uuidv4();

    const vectorString = `[${embedding.join(',')}]`;

    await pool.query(
      `INSERT INTO blog_posts 
       (id, title, content, url, source_url, vector, combined_text, content_hash, chunk_index, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::vector, $7, $8, $9, CURRENT_TIMESTAMP)`,
      [
        id,
        `${title} (Chunk ${chunkIndex + 1})`,
        content,
        sourceUrl,
        sourceUrl,
        vectorString,
        content,
        hash,
        chunkIndex,
      ]
    );
  }

  private async updateChunk(
    id: string,
    content: string,
    embedding: number[],
    hash: string
  ): Promise<void> {
    const vectorString = `[${embedding.join(',')}]`;

    await pool.query(
      `UPDATE blog_posts 
       SET content = $1, vector = $2::vector, combined_text = $3, content_hash = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5`,
      [content, vectorString, content, hash, id]
    );
  }

  private async updateLastCrawled(urlSourceId: string): Promise<void> {
    await pool.query(
      'UPDATE url_sources SET last_crawled = CURRENT_TIMESTAMP WHERE id = $1',
      [urlSourceId]
    );
  }
}

