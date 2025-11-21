/**
 * Agent Command Handlers
 */

import TelegramBotAPI from 'node-telegram-bot-api';
import { AgentCoordinator } from '../../agents/agent.coordinator';
import { createLogger } from '../../utils/logger';

const logger = createLogger('agent-handlers');

/**
 * Handle agent commands (/agent, /agents, /tasks)
 */
export async function handleAgentCommand(
  msg: TelegramBotAPI.Message,
  match: RegExpExecArray | null,
  bot: TelegramBotAPI,
  agentCoordinator: AgentCoordinator,
  commandType: 'delegate' | 'list' | 'tasks'
): Promise<void> {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const userName = msg.from?.first_name || 'Unknown';

  logger.info('Received agent command', { chatId, userId, commandType });

  try {
    let response: string;

    switch (commandType) {
      case 'delegate':
        response = await handleDelegateTask(match, chatId, userId, userName, bot, agentCoordinator);
        break;

      case 'list':
        response = handleListAgents(agentCoordinator);
        break;

      case 'tasks':
        response = handleListTasks(chatId, agentCoordinator);
        break;

      default:
        response = '❌ Unknown agent command';
    }

    await bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });

    logger.info('Agent command handled', { chatId, commandType });

  } catch (error) {
    logger.error('Error handling agent command:', error);
    await bot.sendMessage(chatId, '❌ Произошла ошибка при выполнении команды агента.');
  }
}

/**
 * Delegate task to agents
 */
async function handleDelegateTask(
  match: RegExpExecArray | null,
  chatId: number,
  userId: number | undefined,
  _userName: string,
  bot: TelegramBotAPI,
  agentCoordinator: AgentCoordinator
): Promise<string> {
  const query = match?.[1]?.trim();

  if (!query) {
    return '❌ Пожалуйста, укажите задачу для агента.\\n\\nПример: `/agent Создай функцию для валидации email`';
  }

  // Send "thinking" message
  await bot.sendMessage(chatId, '🤔 Анализирую задачу и выбираю подходящего агента...', {
    parse_mode: 'Markdown'
  });

  try {
    // Route task to appropriate agent
    const routing = await agentCoordinator.routeTask(
      query,
      {},
      chatId.toString(),
      userId?.toString() || 'unknown'
    );

    // Send routing confirmation
    await bot.sendMessage(
      chatId,
      `✅ **Задача делегирована: ${routing.agentName}**\\n\\n📝 ${routing.reasoning}\\n\\n⏳ Агент работает над задачей...`,
      { parse_mode: 'Markdown' }
    );

    // Wait for task completion (with timeout)
    const result = await agentCoordinator.waitForTask(routing.taskId, 120000); // 2 minutes

    const confidence = Math.round(result.confidence * 100);
    return `🎉 **Задача выполнена агентом: ${routing.agentName}**\\n\\n${result.answer}\\n\\n---\\nID задачи: \`${routing.taskId}\`\\nУверенность: ${confidence}%`;

  } catch (error) {
    logger.error('Error delegating task:', error);
    return `❌ Ошибка при выполнении задачи: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

/**
 * List available agents
 */
function handleListAgents(agentCoordinator: AgentCoordinator): string {
  const agents = agentCoordinator.getRegisteredAgents();
  const stats = agentCoordinator.getStatistics();

  let response = '🤖 **Команда AI Агентов**\\n\\n';
  response += `**Зарегистрировано агентов:** ${stats.totalAgents}\\n`;
  response += `**Выполнено задач:** ${stats.completedTasks}\\n`;
  response += `**В работе:** ${stats.pendingTasks}\\n\\n`;

  response += '**Доступные агенты:**\\n\\n';

  const agentDescriptions: Record<string, string> = {
    'coder': '👨‍💻 **Coder Agent**\\nРазработка кода, отладка, рефакторинг, code review',
    'project-manager': '📊 **Project Manager Agent**\\nПланирование, roadmap, оценка задач, координация',
    'qa': '🧪 **QA Agent**\\nТестирование, написание тестов, багрепорты, тест-планы',
    'devops': '🚀 **DevOps Agent**\\nИнфраструктура, CI/CD, deployment, мониторинг'
  };

  agents.forEach(agent => {
    response += `${agentDescriptions[agent] || agent}\\n\\n`;
  });

  response += '---\\n💡 Используйте `/agent <запрос>` для делегирования задач';

  return response;
}

/**
 * List tasks for current chat
 */
function handleListTasks(chatId: number, agentCoordinator: AgentCoordinator): string {
  const tasks = agentCoordinator.getTasksForChat(chatId.toString());

  if (tasks.length === 0) {
    return '📋 **Задачи**\\n\\nНет задач для этого чата.\\n\\nИспользуйте `/agent <запрос>` для создания задачи.';
  }

  let response = `📋 **Задачи (всего: ${tasks.length})**\\n\\n`;

  tasks.slice(0, 10).forEach((task, idx) => {
    const statusEmoji: Record<string, string> = {
      'pending': '⏳',
      'in_progress': '🔄',
      'completed': '✅',
      'failed': '❌'
    };

    const emoji = statusEmoji[task.status] || '❓';
    let duration = '';
    if (task.completedAt) {
      const durationSeconds = Math.round((task.completedAt.getTime() - task.createdAt.getTime()) / 1000);
      duration = ` (${durationSeconds}s)`;
    }

    response += `${idx + 1}. ${emoji} **${task.agentName}** - ${task.status}${duration}\\n`;
    response += `   \`${task.taskId}\`\\n`;
    const truncatedQuery = task.request.query.substring(0, 80);
    const ellipsis = task.request.query.length > 80 ? '...' : '';
    response += `   ${truncatedQuery}${ellipsis}\\n\\n`;
  });

  if (tasks.length > 10) {
    response += `\\n... и еще ${tasks.length - 10} задач`;
  }

  return response;
}
