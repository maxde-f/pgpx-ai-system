#!/bin/bash

# PGPX AI System - Setup Script
# Helps set up the environment and dependencies

set -e

echo "🚀 PGPX AI System - Setup"
echo "========================"
echo ""

# Check Node.js version
echo "📦 Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ is required. You have Node.js $(node -v)"
    exit 1
fi
echo "✅ Node.js $(node -v)"
echo ""

# Install dependencies
echo "📥 Installing dependencies..."
npm install
echo "✅ Dependencies installed"
echo ""

# Check for .env file
if [ ! -f .env ]; then
    echo "⚠️  No .env file found"
    echo "📄 Creating .env from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your API keys:"
    echo "   - ANTHROPIC_API_KEY (required)"
    echo "   - PINECONE_API_KEY (required)"
    echo "   - TELEGRAM_BOT_TOKEN (required)"
    echo "   - DATABASE_URL (required)"
    echo ""
else
    echo "✅ .env file exists"
    echo ""
fi

# Check PostgreSQL
echo "🐘 Checking PostgreSQL..."
if command -v psql &> /dev/null; then
    echo "✅ PostgreSQL is installed"

    # Try to connect
    if [ -f .env ]; then
        source .env
        if psql "$DATABASE_URL" -c "SELECT 1" &> /dev/null; then
            echo "✅ Database connection successful"
        else
            echo "⚠️  Cannot connect to database"
            echo "   Make sure PostgreSQL is running and DATABASE_URL is correct"
        fi
    fi
else
    echo "⚠️  PostgreSQL not found"
    echo "   Install PostgreSQL:"
    echo "   - macOS: brew install postgresql@15"
    echo "   - Ubuntu: sudo apt install postgresql-15"
    echo "   - Docker: docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:15"
fi
echo ""

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build
echo "✅ Build complete"
echo ""

echo "✅ Setup complete!"
echo ""
echo "📖 Next steps:"
echo "   1. Edit .env file with your API keys"
echo "   2. Make sure PostgreSQL is running"
echo "   3. Run: npm run dev"
echo ""
echo "💡 For production:"
echo "   npm run build && npm start"
echo ""
