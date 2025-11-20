# PGPX AI Project Manager & Developer System

**AI Teammate that "lives" in the project**

## Architecture

Based on: [ai-project-system-architecture.html](../ai-project-system-architecture.html)

## MVP Features (Phase 1) - IMPLEMENTED ✅

- ✅ **Telegram bot integration** - Full bot with commands and handlers
- ✅ **Memory system** - Pinecone Vector DB + PostgreSQL
- ✅ **Claude API integration** - Sonnet 4.5 with PGPX context
- ✅ **Semantic search** - Find relevant context from history
- ✅ **Conversation history** - Store and retrieve past discussions
- ✅ **Decision tracking** - `/decision` command with memory storage
- ✅ **Task management** - `/task` command (ready for Asana integration)
- ✅ **Context-aware responses** - Claude uses project memory
- ✅ **Docker support** - Full docker-compose setup
- ✅ **TypeScript setup** - Type-safe codebase

## Project Structure

```
pgpx-ai-system/
├── README.md                    # This file
├── QUICKSTART.md                # Quick start guide - read this first!
├── package.json                 # Node.js dependencies
├── tsconfig.json                # TypeScript configuration
├── .env.example                 # Environment variables template
├── .gitignore                   # Git ignore rules
├── Dockerfile                   # Docker image definition
├── docker-compose.yml           # Full stack (PostgreSQL + Redis + App)
├── setup.sh                     # Automated setup script
│
└── src/
    ├── index.ts                 # Main entry point ✅
    │
    ├── core/                    # Core AI system
    │   └── claude.ts            # Claude API client ✅
    │
    ├── integrations/            # External integrations
    │   └── telegram/            # Telegram bot ✅
    │       ├── bot.ts           # Bot main class
    │       └── handlers.ts      # Message & command handlers
    │
    ├── database/                # Database layer ✅
    │   ├── connection.ts        # TypeORM setup
    │   └── models/              # Data models
    │       ├── Conversation.ts  # Chat history
    │       ├── Decision.ts      # Decisions tracker
    │       ├── Task.ts          # Tasks tracker
    │       └── Memory.ts        # General memories
    │
    ├── services/                # Business logic ✅
    │   └── memory.service.ts    # Memory + Vector DB + Search
    │
    └── utils/                   # Utilities ✅
        └── logger.ts            # Pino logger setup
```

**Legend:**
- ✅ = Fully implemented in MVP
- 🚧 = Planned for Phase 2
- 📝 = Placeholder / TODO

## Tech Stack

- **Runtime:** Node.js 20+ with TypeScript
- **Main AI:** Claude Sonnet 4.5 (Anthropic API)
- **Database:** PostgreSQL (structured data)
- **Vector DB:** Pinecone (embeddings & semantic search)
- **Message Queue:** Redis + Bull
- **Telegram:** node-telegram-bot-api
- **ORM:** TypeORM
- **API Framework:** Fastify

## Quick Start

**🚀 Want to get started quickly? See [QUICKSTART.md](./QUICKSTART.md)**

### Option 1: Docker (Recommended)

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env with your API keys (ANTHROPIC_API_KEY, PINECONE_API_KEY, TELEGRAM_BOT_TOKEN)

# 2. Start everything
docker-compose up -d

# 3. Check logs
docker-compose logs -f app
```

### Option 2: Local Development

```bash
# 1. Run setup script
chmod +x setup.sh
./setup.sh

# 2. Edit .env with your API keys
nano .env

# 3. Start development server
npm run dev
```

### Option 3: Manual Setup

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your API keys

# Build TypeScript
npm run build

# Start application
npm start
```

## Environment Variables

```
# Claude API
ANTHROPIC_API_KEY=sk-ant-...

# Pinecone Vector DB
PINECONE_API_KEY=...
PINECONE_ENVIRONMENT=...
PINECONE_INDEX_NAME=pgpx-memory

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/pgpx_ai

# Redis
REDIS_URL=redis://localhost:6379

# Telegram
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...

# Optional (for future phases)
ASANA_ACCESS_TOKEN=...
GITHUB_TOKEN=...
OPENAI_API_KEY=... (for Whisper)
```

## Development Roadmap

### Phase 1: MVP - COMPLETED ✅ (November 2024)
- [x] Project structure and configuration
- [x] Package.json with all dependencies
- [x] Database schema (PostgreSQL + TypeORM)
- [x] TypeScript configuration
- [x] Claude API integration (Sonnet 4.5)
- [x] Pinecone Vector DB setup
- [x] Semantic search implementation
- [x] Telegram bot (commands + handlers)
- [x] Message handling with context
- [x] Context retrieval from memory
- [x] Response generation with memory
- [x] Decision & task tracking
- [x] Docker deployment setup
- [x] Documentation (README + QUICKSTART)

### Phase 2: Enhanced Integrations (Planned)
- [ ] Asana API integration
  - Auto-create tasks from `/task` command
  - Sync task status bidirectionally
  - Link decisions to Asana projects
- [ ] GitHub integration
  - Monitor PR discussions
  - Auto-comment with context
  - Link code to decisions
- [ ] Real embeddings (Voyage AI or OpenAI)
  - Replace placeholder embeddings
  - Improve search quality
- [ ] Advanced memory features
  - Knowledge graph (Neo4j)
  - Entity extraction
  - Relationship mapping

### Phase 3: Meeting Intelligence (Future)
- [ ] Zoom meeting bot
  - Join meetings automatically
  - Real-time transcription (Whisper)
  - Extract decisions & action items
- [ ] Meeting summaries
  - Auto-generate meeting notes
  - Send to Telegram after meeting
  - Store in memory with context
- [ ] Voice commands
  - Telegram voice message support
  - Natural language task creation

### Phase 4: Autonomous Capabilities (Future)
- [ ] Proactive suggestions
  - Detect blockers
  - Suggest solutions from memory
  - Remind about pending tasks
- [ ] Code generation
  - Generate Solidity contracts
  - Create test cases
  - Update documentation
- [ ] Multi-agent system
  - Specialized agents (PM, Architect, Coder)
  - Agent orchestration
  - Parallel task execution

## Usage Examples

### 1. Ask a Question
```
User: @pgpx_ai_bot что мы решили по поводу blockchain network?

Claude: На встрече 20 мая мы решили использовать Polygon.
Причина: Gas fees в 10x дешевле...
[Full context from memory]
```

### 2. Store a Decision
```
User: /decision мы решили использовать Chainlink для AI Oracle

Claude: ✅ Сохранил решение:
- What: Use Chainlink for AI Oracle
- When: May 25, 2024
- Who: Team decision
Буду помнить это для будущих обсуждений.
```

### 3. Search Memory
```
User: @pgpx_ai_bot найди все упоминания о Global Fund

Claude: Нашёл 12 упоминаний Global Fund:
1. Meeting May 20: Partnership discussion
2. Telegram May 22: Harm reduction model design
3. Document: gf-harm-reduction-hiv-model.html
...
```

## Architecture Diagrams

See: [ai-project-system-architecture.html](../ai-project-system-architecture.html)

## Contributing

This is an internal tool for PGPX development team.

## License

MIT
