import { Router, Request, Response } from 'express';
import { BlogRetrievalService } from '../services/BlogRetrievalService';
import { VectorService } from '../services/VectorService';
import { OllamaService } from '../services/OllamaService';

const router = Router();
const vectorService = new VectorService();
const ollamaService = new OllamaService();

// Process blog posts from RSS feed
router.post('/process', async (req: Request, res: Response) => {
  try {
    const { clearExisting } = req.body;

    if (clearExisting) {
      console.log('🧹 Clearing existing blog posts...');
      await vectorService.clearAllData();
    }

    console.log('📡 Retrieving blog posts from RSS...');
    const blogPosts = await BlogRetrievalService.getAllBlogPosts();
    console.log(`📰 Retrieved ${blogPosts.length} blog posts`);

    let processedCount = 0;
    const errors: string[] = [];

    for (const blogPost of blogPosts) {
      try {
        const embedding = await ollamaService.generateEmbedding(
          blogPost.combinedText || blogPost.content
        );
        blogPost.vector = embedding;
        await vectorService.saveBlogPost(blogPost);
        processedCount++;

        if (processedCount % 10 === 0 || processedCount === blogPosts.length) {
          console.log(`⚡ Processed ${processedCount}/${blogPosts.length} blog posts`);
        }
      } catch (error) {
        const errorMsg = `Error processing blog post '${blogPost.title}': ${
          error instanceof Error ? error.message : 'Unknown error'
        }`;
        console.error(`❌ ${errorMsg}`);
        errors.push(errorMsg);
      }
    }

    res.json({
      success: true,
      processed: processedCount,
      total: blogPosts.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('❌ Error in process blog posts:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get all blog posts (without vectors)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { pool } = require('../config/database');
    const result = await pool.query(
      'SELECT id, title, content, url, categories, created_at FROM blog_posts ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('❌ Error fetching blog posts:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

