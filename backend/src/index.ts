import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';
import { VectorService } from './services/VectorService';
import { OllamaService } from './services/OllamaService';
import blogPostsRouter from './routes/blogPosts';
import searchRouter from './routes/search';
import urlsRouter from './routes/urls';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/blog-posts', blogPostsRouter);
app.use('/api/search', searchRouter);
app.use('/api/urls', urlsRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize services
async function startServer() {
  try {
    // Initialize database
    await initializeDatabase();

    // Initialize vector service
    const vectorService = new VectorService();
    await vectorService.initialize();

    // Test Ollama connection
    const ollamaService = new OllamaService();
    const ollamaConnected = await ollamaService.testConnection();
    if (ollamaConnected) {
      console.log('✅ Connected to Ollama');
    } else {
      console.warn('⚠️  Warning: Could not connect to Ollama. Make sure it is running.');
    }

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 API available at http://localhost:${PORT}/api`);
      console.log(`🔍 Search endpoint: POST http://localhost:${PORT}/api/search`);
      console.log(`📚 Blog posts endpoint: POST http://localhost:${PORT}/api/blog-posts/process`);
      console.log(`🌐 URLs endpoint: POST http://localhost:${PORT}/api/urls`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

