# PGPX AI System - Quick Start Guide

Get Claude AI running in your PGPX project in 15 minutes! 🚀

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 15+ installed (or use Docker)
- Accounts for:
  - [Anthropic](https://console.anthropic.com/) (Claude API)
  - [Pinecone](https://www.pinecone.io/) (Vector DB)
  - Telegram (@BotFather for bot token)

## Option 1: Quick Setup (Docker)

**Easiest way to get started!**

```bash
# 1. Clone/navigate to project
cd pgpx-ai-system

# 2. Copy environment file
cp .env.example .env

# 3. Edit .env and add your API keys
nano .env  # or use your favorite editor

# Required keys:
# - ANTHROPIC_API_KEY
# - PINECONE_API_KEY
# - TELEGRAM_BOT_TOKEN

# 4. Start everything with Docker
docker-compose up -d

# 5. Check logs
docker-compose logs -f app
```

✅ **Done!** Your AI system is running.

## Option 2: Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy and configure .env
cp .env.example .env
# Edit .env with your API keys

# 3. Start PostgreSQL (if not using Docker)
# macOS:
brew services start postgresql@15

# Ubuntu:
sudo systemctl start postgresql

# Or use Docker:
docker run -d -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=pgpx_ai \
  --name pgpx-postgres \
  postgres:15-alpine

# 4. Build TypeScript
npm run build

# 5. Start development server
npm run dev
```

✅ **Done!** AI system is running in development mode.

## Getting API Keys

### 1. Anthropic (Claude) API Key

1. Go to https://console.anthropic.com/
2. Sign up / Log in
3. Navigate to "API Keys"
4. Create new key
5. Copy to `.env` as `ANTHROPIC_API_KEY=sk-ant-api03-...`

### 2. Pinecone API Key

1. Go to https://www.pinecone.io/
2. Sign up (free tier available)
3. Create new project
4. Go to "API Keys"
5. Copy API key to `.env` as `PINECONE_API_KEY=...`
6. Note your environment (e.g., `us-west1-gcp`)

### 3. Telegram Bot Token

1. Open Telegram and search for `@BotFather`
2. Send `/newbot`
3. Follow instructions to create bot
4. Copy token to `.env` as `TELEGRAM_BOT_TOKEN=123456:ABC-DEF...`
5. To get chat ID:
   - Add bot to your group
   - Send a message
   - Visit: `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates`
   - Find `chat.id` (negative number for groups)
   - Add to `.env` as `TELEGRAM_CHAT_ID=-1001234567890`

## Testing the Bot

1. Open Telegram
2. Find your bot (search by name)
3. Send `/start`
4. Try commands:
   - `/help` - Show help
   - `/decision We're using Polygon for smart contracts`
   - `/task Write tests for adaptive contracts`
   - `/search quadratic funding`
   - Or just chat normally!

## Project Structure

```
pgpx-ai-system/
├── src/
│   ├── index.ts              # Main entry point
│   ├── core/
│   │   └── claude.ts         # Claude API client
│   ├── integrations/
│   │   └── telegram/         # Telegram bot
│   ├── services/
│   │   └── memory.service.ts # Memory & search
│   ├── database/
│   │   ├── connection.ts     # Database setup
│   │   └── models/           # Data models
│   └── utils/
│       └── logger.ts         # Logging
├── .env                      # Your config (create from .env.example)
├── package.json              # Dependencies
└── tsconfig.json            # TypeScript config
```

## Common Commands

```bash
# Development
npm run dev          # Start with auto-reload
npm run build        # Build TypeScript
npm run lint         # Check code

# Production
npm start            # Start production server

# Docker
docker-compose up -d              # Start all services
docker-compose logs -f app        # View logs
docker-compose down               # Stop all services
docker-compose restart app        # Restart app only
```

## Troubleshooting

### "Cannot connect to database"
- Make sure PostgreSQL is running: `pg_isready`
- Check DATABASE_URL in .env
- If using Docker: `docker-compose ps`

### "Pinecone initialization failed"
- Verify PINECONE_API_KEY in .env
- Check Pinecone dashboard for correct environment
- Free tier has limits - check your usage

### "Telegram bot not responding"
- Verify TELEGRAM_BOT_TOKEN is correct
- Make sure bot is added to your group (for group chats)
- Check bot logs: `docker-compose logs -f app`

### "Claude API error"
- Verify ANTHROPIC_API_KEY is correct
- Check your API quota at console.anthropic.com
- Ensure you have sufficient credits

## Next Steps

### Phase 2: Add More Integrations

```bash
# Asana integration
npm install asana

# GitHub integration
npm install @octokit/rest

# Zoom meeting bot
npm install jsdom node-fetch
```

See [README.md](./README.md) for detailed implementation roadmap.

### Customize System Prompt

Edit `src/core/claude.ts` → `getDefaultSystemPrompt()` to customize Claude's behavior for your project.

### Add New Commands

Edit `src/integrations/telegram/bot.ts` to add custom Telegram commands for your team's workflow.

## Support

- 📖 Full docs: [README.md](./README.md)
- 🏗️ Architecture: [ai-project-system-architecture.html](../ai-project-system-architecture.html)
- 🐛 Issues: Create an issue in your project repo

---

**Built with:**
- 🤖 Claude Sonnet 4.5 (Anthropic)
- 💬 Telegram Bot API
- 🧠 Pinecone Vector Database
- 🐘 PostgreSQL
- 🔵 TypeScript + Node.js

**For PGPX Project** - Public Goods Protocol X
