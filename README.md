# Semantic Search - PERN Stack

A semantic search application built with the PERN stack (PostgreSQL, Express.js, React, Node.js) that provides AI-powered search capabilities using vector embeddings.

## Features

- 🌐 **URL Crawling**: Add any URL to crawl and generate vector embeddings
- 📚 **Blog Post Processing**: Retrieves blog posts from RSS feeds and generates embeddings
- 🔍 **Semantic Search**: Search through all processed content using natural language queries
- 🔄 **Change Detection**: Re-process URLs and see only new or changed content
- 🎯 **Vector Similarity**: Uses AI embeddings to find semantically similar content
- 🐳 **Dockerized**: PostgreSQL and backend services run in Docker containers
- 🗄️ **PostgreSQL + pgvector**: Unified database solution with native vector support

## Technology Stack

- **Backend**: Node.js, Express.js, TypeScript
- **Database**: PostgreSQL with pgvector extension
- **AI Embeddings**: Ollama with `nomic-embed-text` model
- **Frontend**: React with TypeScript and Vite
- **Containerization**: Docker & Docker Compose

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed and running
- [Node.js](https://nodejs.org/) (LTS version) - for local development
- [Ollama](https://ollama.com/) installed locally with `nomic-embed-text` model

### Install Ollama

**Windows:**
1. Download from [https://ollama.com/download](https://ollama.com/download)
2. Run the installer
3. Pull the model: `ollama pull nomic-embed-text`

**macOS:**
```bash
brew install ollama
brew services start ollama
ollama pull nomic-embed-text
```

**Linux:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
sudo systemctl start ollama
ollama pull nomic-embed-text
```

## Quick Start

### 1. Clone the Repository

```bash
cd C:\Users\markj\OneDrive-Developer\SemanticSearch
```

### 2. Start Docker Containers

```bash
docker-compose up -d
```

This will start:
- PostgreSQL database with pgvector extension (port 5432)
- Backend API server (port 3000)

### 3. Install Backend Dependencies (if running locally)

```bash
cd backend
npm install
```

### 4. Verify Services

- **PostgreSQL**: `docker ps` should show `semantic-search-postgres` running
- **Backend**: Check http://localhost:3000/health
- **Ollama**: Should be running locally on port 11434

### 5. Start Frontend (Optional - can run locally)

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:5173

### 6. Process a URL

**Using the Frontend:**
1. Open http://localhost:5173
2. Enter a URL in the "Add URL to Process" form
3. Click "Process URL"
4. The system will crawl the URL, extract text, and generate vector embeddings

**Using the API:**
```bash
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

### 7. Search Content

**Using the Frontend:**
1. Enter a search query in the "Semantic Search" form
2. Click "Search"
3. Results are ranked by semantic similarity

**Using the API:**
```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "your search query", "maxResults": 10}'
```

### 8. View Changes

**Using the Frontend:**
1. Click "View Changes" on any processed URL
2. Or click "Reprocess" to re-crawl and see only new/changed content

**Using the API:**
```bash
# Get changes for a URL
curl http://localhost:3000/api/urls/{urlId}/changes

# Re-process a URL
curl -X POST http://localhost:3000/api/urls/{urlId}/process
```

## API Endpoints

### Health Check
- `GET /health` - Check server status

### URLs
- `GET /api/urls` - Get all processed URL sources
- `POST /api/urls` - Process a new URL
  - Body: `{ "url": "https://example.com" }`
- `GET /api/urls/:urlId/changes` - Get changes for a URL
- `POST /api/urls/:urlId/process` - Re-process a URL and get changes

### Blog Posts
- `POST /api/blog-posts/process` - Process blog posts from RSS feed
  - Body: `{ "clearExisting": boolean }`
- `GET /api/blog-posts` - Get all blog posts

### Search
- `POST /api/search` - Semantic search across all processed content
  - Body: `{ "query": "search text", "maxResults": 10 }`

## Project Structure

```
/
├── .cursorrules          # Project rules and guidelines
├── docker-compose.yml    # Docker services configuration
├── backend/              # Express.js backend
│   ├── src/
│   │   ├── config/       # Database configuration
│   │   ├── models/       # Data models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   └── utils/        # Utilities
│   ├── migrations/       # Database migrations
│   └── Dockerfile
└── frontend/             # React frontend (to be implemented)
```

## Environment Variables

Create `backend/.env` file:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://semanticsearch:semanticsearch123@postgres:5432/semanticsearch
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=nomic-embed-text
VECTOR_DIMENSIONS=768
```

## Development

### Running Backend Locally

```bash
cd backend
npm install
npm run dev
```

### Running with Docker

```bash
docker-compose up
```

### Database Migrations

Migrations are automatically run when the PostgreSQL container starts (via `/docker-entrypoint-initdb.d`).

## Troubleshooting

### PostgreSQL Connection Issues

```bash
# Check if container is running
docker ps

# View logs
docker-compose logs postgres

# Restart services
docker-compose restart
```

### Ollama Connection Issues

- Ensure Ollama is running: `ollama list`
- Check if model is available: `ollama list | grep nomic-embed-text`
- For Docker, use `host.docker.internal:11434` (already configured)

### Backend Issues

```bash
# View backend logs
docker-compose logs backend

# Rebuild container
docker-compose up -d --build backend
```

## Next Steps

- [ ] Implement React frontend
- [ ] Add authentication
- [ ] Add pagination for search results
- [ ] Implement caching
- [ ] Add unit tests
- [ ] Add E2E tests

## License

MIT

