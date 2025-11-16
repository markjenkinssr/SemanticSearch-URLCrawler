import { Router, Request, Response } from 'express';
import { VectorService } from '../services/VectorService';
import { OllamaService } from '../services/OllamaService';
import { Constants } from '../utils/constants';

const router = Router();
const vectorService = new VectorService();
const ollamaService = new OllamaService();

// Semantic search endpoint
router.post('/', async (req: Request, res: Response) => {
  try {
    const { query, maxResults } = req.body;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required and cannot be empty',
      });
    }

    const limit = maxResults || Constants.DEFAULT_MAX_RESULTS;

    console.log(`🔍 Searching for: '${query}'...`);

    // Generate embedding for the query
    const queryEmbedding = await ollamaService.generateEmbedding(query);

    // Search for similar blog posts
    const results = await vectorService.searchSimilarBlogPosts(queryEmbedding, limit);

    res.json({
      success: true,
      query,
      results: results.map((post) => ({
        id: post.id,
        title: post.title,
        url: post.url,
        content: post.content.substring(0, 200) + '...', // Preview
        categories: post.categories,
      })),
      count: results.length,
    });
  } catch (error) {
    console.error('❌ Error in search:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

