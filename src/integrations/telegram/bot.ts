/**
 * Telegram Bot Integration
 *
 * Handles all Telegram interactions for PGPX AI System
 */

import TelegramBotAPI from 'node-telegram-bot-api';
import { ClaudeClient } from '../../core/claude';
import { MemoryService } from '../../services/memory.service';
import { AgentCoordinator } from '../../agents/agent.coordinator';
import { createLogger } from '../../utils/logger';
import { handleMessage, handleCommand } from './handlers';
import { handleAgentCommand } from './agent-handlers';

const logger = createLogger('telegram-bot');

export interface TelegramBotConfig {
  token: string;
  claude: ClaudeClient;
  memoryService: MemoryService;
  agentCoordinator?: AgentCoordinator;
}

export class TelegramBot {
  private bot: TelegramBotAPI;
  private claude: ClaudeClient;
  private memoryService: MemoryService;
  private agentCoordinator?: AgentCoordinator;
  private isRunning: boolean = false;

  constructor(config: TelegramBotConfig) {
    this.bot = new TelegramBotAPI(config.token, { polling: false });
    this.claude = config.claude;
    this.memoryService = config.memoryService;
    this.agentCoordinator = config.agentCoordinator;

    logger.info('Telegram bot initialized', {
      agentsEnabled: !!this.agentCoordinator
    });
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Bot is already running');
      return;
    }

    // Register command handlers
    this.bot.onText(/\/start/, (msg) => this.handleStart(msg));
    this.bot.onText(/\/help/, (msg) => this.handleHelp(msg));
    this.bot.onText(/\/decision (.+)/, (msg, match) =>
      handleCommand(msg, match, this.bot, this.claude, this.memoryService, 'decision')
    );
    this.bot.onText(/\/task (.+)/, (msg, match) =>
      handleCommand(msg, match, this.bot, this.claude, this.memoryService, 'task')
    );
    this.bot.onText(/\/remember (.+)/, (msg, match) =>
      handleCommand(msg, match, this.bot, this.claude, this.memoryService, 'remember')
    );
    this.bot.onText(/\/search (.+)/, (msg, match) =>
      handleCommand(msg, match, this.bot, this.claude, this.memoryService, 'search')
    );

    // Agent commands (if coordinator is available)
    if (this.agentCoordinator) {
      this.bot.onText(/\/agent (.+)/, (msg, match) =>
        handleAgentCommand(msg, match, this.bot, this.agentCoordinator!, 'delegate')
      );
      this.bot.onText(/\/agents/, (msg) =>
        handleAgentCommand(msg, null, this.bot, this.agentCoordinator!, 'list')
      );
      this.bot.onText(/\/tasks/, (msg) =>
        handleAgentCommand(msg, null, this.bot, this.agentCoordinator!, 'tasks')
      );
    }

    // Handle regular messages
    this.bot.on('message', async (msg) => {
      // Skip if it's a command (already handled above)
      if (msg.text?.startsWith('/')) {
        return;
      }

      await handleMessage(msg, this.bot, this.claude, this.memoryService);
    });

    // Start polling
    await this.bot.startPolling();
    this.isRunning = true;

    logger.info('Telegram bot started and listening for messages');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    await this.bot.stopPolling();
    this.isRunning = false;

    logger.info('Telegram bot stopped');
  }

  private async handleStart(msg: TelegramBotAPI.Message): Promise<void> {
    const chatId = msg.chat.id;
    const welcomeMessage = `
👋 Привет! Я Claude, постоянный член команды PGPX.

Я помогу с:
• 💬 Ответами на вопросы о проекте
• 📝 Фиксацией решений и задач
• 🔍 Поиском по истории разговоров
• 🧠 Хранением контекста проекта

**Команды:**
/help - Показать помощь
/decision <текст> - Зафиксировать решение
/task <текст> - Создать задачу
/remember <текст> - Запомнить важную информацию
/search <запрос> - Найти в памяти

Просто напишите мне сообщение, и я постараюсь помочь! 🚀
    `.trim();

    await this.bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });

    logger.info('Sent welcome message', { chatId, userId: msg.from?.id });
  }

  private async handleHelp(msg: TelegramBotAPI.Message): Promise<void> {
    const chatId = msg.chat.id;
    const agentSection = this.agentCoordinator ? `
**🤖 Работа с AI агентами:**

/agent <запрос> - Делегировать задачу команде агентов
Пример: \`/agent Создай функцию для валидации email на TypeScript\`

/agents - Показать список доступных агентов

/tasks - Показать текущие задачи агентов

**Доступные агенты:**
• 👨‍💻 Coder - Разработка кода, отладка, рефакторинг
• 📊 Project Manager - Планирование, roadmap, координация
• 🧪 QA - Тестирование, написание тестов, багрепорты
• 🚀 DevOps - Инфраструктура, CI/CD, deployment

` : '';

    const helpMessage = `
📖 **Справка по командам PGPX AI**

**Основные команды:**

/start - Начать работу с ботом
/help - Показать эту справку

**Работа с памятью:**

/decision <текст> - Зафиксировать решение
Пример: \`/decision Используем Polygon для основного смарт-контракта\`

/task <текст> - Создать задачу
Пример: \`/task Написать тесты для адаптивного контракта\`

/remember <текст> - Запомнить важную информацию
Пример: \`/remember Встреча с донорами каждый понедельник в 15:00\`

/search <запрос> - Найти в памяти проекта
Пример: \`/search quadratic funding\`
${agentSection}
**Обычные сообщения:**

Просто напишите сообщение, и я отвечу используя контекст проекта и историю наших разговоров.

Примеры:
• "Какую модель Claude мы используем?"
• "Расскажи про архитектуру адаптивных контрактов"
• "Что решили про интеграцию с Asana?"

---
💡 Я помню весь контекст проекта, автоматически детектирую решения и координирую команду AI агентов.
    `.trim();

    await this.bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });

    logger.info('Sent help message', { chatId, userId: msg.from?.id });
  }
}
