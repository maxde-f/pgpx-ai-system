/**
 * PGPX AI Project Manager & Developer System
 *
 * Main entry point for the AI system that "lives" in the project.
 *
 * Architecture: See ../ai-project-system-architecture.html
 */

import dotenv from 'dotenv';
import { createLogger } from './utils/logger';
import { initializeDatabase } from './database/connection';
import { TelegramBot } from './integrations/telegram/bot';
import { ClaudeClient } from './core/claude';
import { MemoryService } from './services/memory.service';
import { AgentCoordinator } from './agents/agent.coordinator';
import { CoderAgent, ProjectManagerAgent, QAAgent, DevOpsAgent } from './agents';

// Load environment variables
dotenv.config();

const logger = createLogger('main');

async function main() {
  logger.info('🚀 Starting PGPX AI System...');

  try {
    // Initialize database connection (optional for now)
    logger.info('📊 Connecting to database...');
    try {
      await initializeDatabase();
      logger.info('✅ Database connected');
    } catch (dbError) {
      logger.warn('⚠️  Database connection failed - continuing without persistence');
      logger.warn('Messages will not be saved to database');
    }

    // Initialize Claude AI client
    logger.info('🤖 Initializing Claude AI...');
    const claude = new ClaudeClient({
      apiKey: process.env.ANTHROPIC_API_KEY!,
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5-20250929'
    });
    logger.info('✅ Claude AI initialized');

    // Initialize memory service
    logger.info('🧠 Initializing memory system...');
    const memoryService = new MemoryService();
    await memoryService.initialize();
    logger.info('✅ Memory system initialized');

    // Initialize Agent Team
    logger.info('👥 Initializing AI Agent Team...');
    const agentCoordinator = new AgentCoordinator();

    // Create and register specialized agents
    const coderAgent = new CoderAgent(claude, memoryService);
    const projectManagerAgent = new ProjectManagerAgent(claude, memoryService);
    const qaAgent = new QAAgent(claude, memoryService);
    const devopsAgent = new DevOpsAgent(claude, memoryService);

    agentCoordinator.registerAgent('coder', coderAgent);
    agentCoordinator.registerAgent('project-manager', projectManagerAgent);
    agentCoordinator.registerAgent('qa', qaAgent);
    agentCoordinator.registerAgent('devops', devopsAgent);

    logger.info('✅ AI Agent Team initialized', {
      agents: agentCoordinator.getRegisteredAgents()
    });

    // Initialize Telegram bot
    logger.info('💬 Starting Telegram bot...');
    const telegramBot = new TelegramBot({
      token: process.env.TELEGRAM_BOT_TOKEN!,
      claude,
      memoryService,
      agentCoordinator
    });
    await telegramBot.start();
    logger.info('✅ Telegram bot started');

    logger.info('');
    logger.info('🎉 PGPX AI System is running!');
    logger.info('');
    logger.info('💡 I\'m ready to:');
    logger.info('   - Answer questions from project memory');
    logger.info('   - Auto-detect and store decisions');
    logger.info('   - Generate technical specifications');
    logger.info('   - Delegate tasks to specialized AI agents');
    logger.info('   - Coordinate development team');
    logger.info('   - Remember everything about PGPX');
    logger.info('');
    logger.info('👥 AI Agent Team:');
    logger.info('   - Coder Agent: Code development, debugging, refactoring');
    logger.info('   - Project Manager Agent: Planning, roadmaps, coordination');
    logger.info('   - QA Agent: Testing, quality assurance, bug reporting');
    logger.info('   - DevOps Agent: Infrastructure, CI/CD, deployment');
    logger.info('');
    logger.info('📱 Telegram: Send me a message in your team chat');
    logger.info('🧠 Memory: I\'ll remember and learn from every conversation');
    logger.info('🤖 Agents: Use /agent command to delegate tasks');
    logger.info('');

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('⚠️  SIGTERM received, shutting down gracefully...');
      await telegramBot.stop();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('⚠️  SIGINT received, shutting down gracefully...');
      await telegramBot.stop();
      process.exit(0);
    });

  } catch (error) {
    logger.error('❌ Failed to start PGPX AI System:', error);
    process.exit(1);
  }
}

// Start the application
main().catch(error => {
  logger.error('💥 Unhandled error:', error);
  process.exit(1);
});
