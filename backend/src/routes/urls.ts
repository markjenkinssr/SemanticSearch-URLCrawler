import { Router, Request, Response } from 'express';
import { UrlCrawlerService } from '../services/UrlCrawlerService';
import { pool } from '../config/database';

const router = Router();
const crawlerService = new UrlCrawlerService();

// Get all URL sources
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT id, root_url, last_crawled, created_at, updated_at
       FROM url_sources
       ORDER BY updated_at DESC`
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('❌ Error fetching URL sources:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Add and process a new URL
router.post('/', async (req: Request, res: Response) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'URL is required',
      });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format',
      });
    }

    console.log(`📡 Processing URL: ${url}`);

    // Process the URL
    const result = await crawlerService.processUrl(url);

    res.json({
      success: true,
      url,
      result,
      message: `Processed ${result.processed} chunks: ${result.new} new, ${result.updated} updated, ${result.skipped} skipped`,
    });
  } catch (error) {
    console.error('❌ Error processing URL:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get changes for a specific URL
router.get('/:urlId/changes', async (req: Request, res: Response) => {
  try {
    const { urlId } = req.params;

    // Get the root_url from url_sources
    const urlResult = await pool.query(
      'SELECT root_url FROM url_sources WHERE id = $1',
      [urlId]
    );

    if (urlResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'URL source not found',
      });
    }

    const rootUrl = urlResult.rows[0].root_url;
    const changes = await crawlerService.getChanges(rootUrl);

    res.json({
      success: true,
      url: rootUrl,
      changes: changes.map((post) => ({
        id: post.id,
        title: post.title,
        content: post.content.substring(0, 200) + '...',
        url: post.url,
        createdAt: post.createdAt,
      })),
      count: changes.length,
    });
  } catch (error) {
    console.error('❌ Error getting changes:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Re-process a URL (get changes only)
router.post('/:urlId/process', async (req: Request, res: Response) => {
  try {
    const { urlId } = req.params;

    // Get the root_url from url_sources
    const urlResult = await pool.query(
      'SELECT root_url FROM url_sources WHERE id = $1',
      [urlId]
    );

    if (urlResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'URL source not found',
      });
    }

    const rootUrl = urlResult.rows[0].root_url;

    // Process the URL (will detect changes automatically)
    const result = await crawlerService.processUrl(rootUrl);

    // Get only new/updated content
    const allChanges = await crawlerService.getChanges(rootUrl);
    const newAndUpdated = allChanges.filter((post) => {
      // This is simplified - in production, you'd track which chunks are new/updated
      return true;
    });

    res.json({
      success: true,
      url: rootUrl,
      processing: result,
      changes: newAndUpdated.slice(0, 50).map((post) => ({
        id: post.id,
        title: post.title,
        content: post.content.substring(0, 200) + '...',
        url: post.url,
        createdAt: post.createdAt,
      })),
      message: `Found ${result.new} new and ${result.updated} updated chunks`,
    });
  } catch (error) {
    console.error('❌ Error re-processing URL:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

