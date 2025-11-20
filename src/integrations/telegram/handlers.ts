/**
 * Telegram Message and Command Handlers
 */

import TelegramBotAPI from 'node-telegram-bot-api';
import { ClaudeClient, Message } from '../../core/claude';
import { MemoryService } from '../../services/memory.service';
import { DecisionDetectorService } from '../../services/decision-detector.service';
import { SpecificationGeneratorService } from '../../services/specification-generator.service';
import { createLogger } from '../../utils/logger';

const logger = createLogger('telegram-handlers');

/**
 * Handle regular text messages
 */
export async function handleMessage(
  msg: TelegramBotAPI.Message,
  bot: TelegramBotAPI,
  claude: ClaudeClient,
  memoryService: MemoryService
): Promise<void> {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const userName = msg.from?.first_name || 'Unknown';
  const userMessage = msg.text;

  if (!userMessage) {
    return;
  }

  logger.info('Received message', { chatId, userId, userName, messageLength: userMessage.length });

  try {
    // Send "typing..." indicator
    await bot.sendChatAction(chatId, 'typing');

    // Search for relevant context in memory
    const relevantContext = await memoryService.searchSimilar(userMessage, 5);

    // Build context string
    let contextString = '';
    if (relevantContext.length > 0) {
      contextString = '\n\n📚 Relevant context from memory:\n';
      relevantContext.forEach((item, idx) => {
        contextString += `${idx + 1}. ${item.content} (relevance: ${Math.round(item.score * 100)}%)\n`;
      });
    }

    // Get conversation history from memory (last 10 messages)
    const conversationHistory = await memoryService.getConversationHistory(chatId.toString(), 10);

    // Convert to Claude message format
    const claudeHistory: Message[] = conversationHistory.map(conv => ({
      role: conv.role as 'user' | 'assistant',
      content: conv.content
    }));

    // DECISION DETECTION: Analyze message for decisions
    const decisionDetector = new DecisionDetectorService(claude);
    const conversationContextText = conversationHistory.slice(0, 3)
      .map(c => `${c.role}: ${c.content}`)
      .join('\n');

    const detectedDecision = await decisionDetector.detectDecision(userMessage, conversationContextText);

    // Add context to user message if available
    const messageWithContext = relevantContext.length > 0
      ? `${userMessage}\n\n[Context from memory: ${relevantContext.map(c => c.content).join('; ')}]`
      : userMessage;

    // Get response from Claude
    const response = await claude.chat(messageWithContext, claudeHistory);

    // Send response to user
    await bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });

    // If decision detected, handle it
    if (detectedDecision.isDecision && detectedDecision.confidence > 0.6) {
      await handleDetectedDecision(
        detectedDecision,
        chatId,
        userId,
        userName,
        bot,
        claude,
        memoryService
      );
    }

    // Store conversation in memory
    await memoryService.storeConversation({
      chatId: chatId.toString(),
      userId: userId?.toString() || 'unknown',
      userName,
      userMessage,
      assistantMessage: response,
      timestamp: new Date()
    });

    logger.info('Sent response', { chatId, responseLength: response.length });

  } catch (error) {
    logger.error('Error handling message:', error);
    await bot.sendMessage(
      chatId,
      '❌ Произошла ошибка при обработке сообщения. Попробуйте еще раз.'
    );
  }
}

/**
 * Handle automatically detected decision
 */
async function handleDetectedDecision(
  detection: any,
  chatId: number,
  userId: number | undefined,
  userName: string,
  bot: TelegramBotAPI,
  claude: ClaudeClient,
  memoryService: MemoryService
): Promise<void> {
  try {
    logger.info('Decision detected automatically', {
      confidence: detection.confidence,
      category: detection.category,
      action: detection.suggestedAction
    });

    // Store the decision
    await memoryService.storeDecision({
      content: detection.content,
      chatId: chatId.toString(),
      userId: userId?.toString() || 'unknown',
      userName,
      reasoning: detection.reasoning,
      category: detection.category,
      tags: detection.tags,
      timestamp: new Date()
    });

    // Notify user
    let notification = `\n\n🤖 **Автоматически обнаружено решение** (уверенность: ${Math.round(detection.confidence * 100)}%)\n\n`;
    notification += `📝 ${detection.content}\n`;
    if (detection.category) {
      notification += `🏷️ Категория: ${detection.category}\n`;
    }
    notification += `\n✅ Решение сохранено в базу знаний`;

    await bot.sendMessage(chatId, notification, { parse_mode: 'Markdown' });

    // Generate TZ if suggested
    if (detection.suggestedAction === 'generate_tz') {
      await bot.sendMessage(chatId, '📋 Генерирую техническое задание...', { parse_mode: 'Markdown' });

      const specGenerator = new SpecificationGeneratorService(claude);
      const specification = await specGenerator.generateSpecification(
        detection.content,
        detection.reasoning,
        detection.category
      );

      const specMarkdown = specGenerator.formatAsMarkdown(specification);

      // Send TZ to chat
      await bot.sendMessage(chatId, `**Техническое задание:**\n\n${specMarkdown}`, {
        parse_mode: 'Markdown'
      });

      // Store TZ as a task
      await memoryService.storeTask({
        content: `${specification.title}\n\n${specification.summary}\n\nПриоритет: ${specification.timeline.priority}`,
        chatId: chatId.toString(),
        userId: userId?.toString() || 'unknown',
        userName: 'AI System',
        status: 'pending',
        timestamp: new Date()
      });

      logger.info('Technical specification generated and stored', {
        title: specification.title,
        priority: specification.timeline.priority
      });
    }

  } catch (error) {
    logger.error('Error handling detected decision:', error);
    // Don't throw - this is a background enhancement, shouldn't break main flow
  }
}

/**
 * Handle commands (/decision, /task, /remember, /search)
 */
export async function handleCommand(
  msg: TelegramBotAPI.Message,
  match: RegExpExecArray | null,
  bot: TelegramBotAPI,
  _claude: ClaudeClient,
  memoryService: MemoryService,
  commandType: 'decision' | 'task' | 'remember' | 'search'
): Promise<void> {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const userName = msg.from?.first_name || 'Unknown';
  const commandText = match?.[1]?.trim();

  if (!commandText) {
    // Send helpful error message
    const errorMessages = {
      decision: '❌ Пожалуйста, укажите текст решения.\n\nПример: `/decision Используем Polygon для смарт-контрактов`',
      task: '❌ Пожалуйста, укажите описание задачи.\n\nПример: `/task Написать тесты для адаптивного контракта`',
      remember: '❌ Пожалуйста, укажите что запомнить.\n\nПример: `/remember Встреча с донорами каждый понедельник в 15:00`',
      search: '❌ Пожалуйста, укажите поисковый запрос.\n\nПример: `/search quadratic funding`'
    };
    await bot.sendMessage(chatId, errorMessages[commandType], { parse_mode: 'Markdown' });
    logger.warn('Command called without text', { chatId, userId, commandType });
    return;
  }

  logger.info('Received command', { chatId, userId, commandType, textLength: commandText.length });

  try {
    let response: string;

    switch (commandType) {
      case 'decision':
        response = await handleDecisionCommand(commandText, chatId, userId, userName, memoryService);
        break;

      case 'task':
        response = await handleTaskCommand(commandText, chatId, userId, userName, memoryService);
        break;

      case 'remember':
        response = await handleRememberCommand(commandText, chatId, userId, userName, memoryService);
        break;

      case 'search':
        response = await handleSearchCommand(commandText, memoryService);
        break;

      default:
        response = '❌ Unknown command';
    }

    await bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });

    logger.info('Handled command', { chatId, commandType });

  } catch (error) {
    logger.error('Error handling command:', error);
    await bot.sendMessage(chatId, '❌ Произошла ошибка при выполнении команды.');
  }
}

/**
 * Handle /decision command
 */
async function handleDecisionCommand(
  text: string,
  chatId: number,
  userId: number | undefined,
  userName: string,
  memoryService: MemoryService
): Promise<string> {
  await memoryService.storeDecision({
    content: text,
    chatId: chatId.toString(),
    userId: userId?.toString() || 'unknown',
    userName,
    timestamp: new Date()
  });

  return `✅ **Решение зафиксировано**

📝 ${text}

👤 ${userName}
📅 ${new Date().toLocaleString('ru-RU')}

Я запомнил это решение и смогу найти его через /search`;
}

/**
 * Handle /task command
 */
async function handleTaskCommand(
  text: string,
  chatId: number,
  userId: number | undefined,
  userName: string,
  memoryService: MemoryService
): Promise<string> {
  await memoryService.storeTask({
    content: text,
    chatId: chatId.toString(),
    userId: userId?.toString() || 'unknown',
    userName,
    status: 'pending',
    timestamp: new Date()
  });

  return `✅ **Задача создана**

📋 ${text}

👤 ${userName}
📅 ${new Date().toLocaleString('ru-RU')}
🏷️ Статус: Pending

Я запомнил эту задачу. В будущем здесь будет интеграция с Asana для автоматического создания задач.`;
}

/**
 * Handle /remember command
 */
async function handleRememberCommand(
  text: string,
  chatId: number,
  userId: number | undefined,
  userName: string,
  memoryService: MemoryService
): Promise<string> {
  await memoryService.storeMemory({
    content: text,
    type: 'note',
    chatId: chatId.toString(),
    userId: userId?.toString() || 'unknown',
    userName,
    timestamp: new Date()
  });

  return `🧠 **Запомнил**

💭 ${text}

👤 ${userName}
📅 ${new Date().toLocaleString('ru-RU')}

Эта информация сохранена в долговременной памяти и будет использоваться для контекста в будущих разговорах.`;
}

/**
 * Handle /search command
 */
async function handleSearchCommand(
  query: string,
  memoryService: MemoryService
): Promise<string> {
  const results = await memoryService.searchSimilar(query, 10);

  if (results.length === 0) {
    return `🔍 **Поиск:** "${query}"

Ничего не найдено. Попробуйте другой запрос.`;
  }

  let response = `🔍 **Поиск:** "${query}"\n\nНайдено результатов: ${results.length}\n\n`;

  results.forEach((result, idx) => {
    const relevance = Math.round(result.score * 100);
    const date = result.timestamp ? new Date(result.timestamp).toLocaleDateString('ru-RU') : 'Unknown';
    const type = result.type || 'conversation';
    const typeEmoji: Record<string, string> = {
      decision: '✅',
      task: '📋',
      note: '💭',
      conversation: '💬',
      document: '📄',
      fact: '💡'
    };
    const emoji = typeEmoji[type] || '📄';

    response += `${idx + 1}. ${emoji} **${relevance}%** - ${result.content.substring(0, 150)}${result.content.length > 150 ? '...' : ''}\n`;
    response += `   📅 ${date}\n\n`;
  });

  return response;
}
