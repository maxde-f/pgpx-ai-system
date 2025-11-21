/**
 * Agent Coordinator
 *
 * Orchestrates the team of AI agents, routes tasks,
 * and coordinates multi-agent workflows
 */

import { BaseAgent, AgentRequest, AgentResponse } from './base.agent';
import { createLogger } from '../utils/logger';

const logger = createLogger('agent-coordinator');

export interface TaskAssignment {
  taskId: string;
  agentName: string;
  request: AgentRequest;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: AgentResponse;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

export class AgentCoordinator {
  private agents: Map<string, BaseAgent>;
  private tasks: Map<string, TaskAssignment>;
  private taskCounter: number;

  constructor() {
    this.agents = new Map();
    this.tasks = new Map();
    this.taskCounter = 0;

    logger.info('Agent Coordinator initialized');
  }

  /**
   * Register an agent with the coordinator
   */
  registerAgent(name: string, agent: BaseAgent): void {
    this.agents.set(name, agent);
    logger.info('Agent registered', {
      agentName: name,
      totalAgents: this.agents.size
    });
  }

  /**
   * Get list of all registered agents
   */
  getRegisteredAgents(): string[] {
    return Array.from(this.agents.keys());
  }

  /**
   * Assign a task to a specific agent
   */
  async assignTask(
    agentName: string,
    request: AgentRequest,
    priority: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): Promise<string> {
    const agent = this.agents.get(agentName);

    if (!agent) {
      throw new Error(`Agent '${agentName}' not found`);
    }

    const taskId = `task-${++this.taskCounter}-${Date.now()}`;

    const task: TaskAssignment = {
      taskId,
      agentName,
      request,
      priority,
      status: 'pending',
      createdAt: new Date()
    };

    this.tasks.set(taskId, task);

    logger.info('Task assigned', {
      taskId,
      agentName,
      priority
    });

    // Start processing in background
    this.processTask(taskId).catch(error => {
      logger.error('Task processing failed', {
        taskId,
        error
      });
    });

    return taskId;
  }

  /**
   * Process a task
   */
  private async processTask(taskId: string): Promise<void> {
    const task = this.tasks.get(taskId);

    if (!task) {
      logger.error('Task not found', { taskId });
      return;
    }

    const agent = this.agents.get(task.agentName);

    if (!agent) {
      logger.error('Agent not found for task', {
        taskId,
        agentName: task.agentName
      });
      task.status = 'failed';
      task.error = `Agent '${task.agentName}' not found`;
      return;
    }

    try {
      task.status = 'in_progress';
      logger.info('Processing task', { taskId, agentName: task.agentName });

      const result = await agent.process(task.request);

      task.status = 'completed';
      task.result = result;
      task.completedAt = new Date();

      logger.info('Task completed successfully', {
        taskId,
        agentName: task.agentName,
        duration: task.completedAt.getTime() - task.createdAt.getTime()
      });

    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      task.completedAt = new Date();

      logger.error('Task failed', {
        taskId,
        agentName: task.agentName,
        error: task.error
      });
    }
  }

  /**
   * Get task status
   */
  getTaskStatus(taskId: string): TaskAssignment | undefined {
    return this.tasks.get(taskId);
  }

  /**
   * Wait for task completion
   */
  async waitForTask(
    taskId: string,
    timeoutMs: number = 300000 // 5 minutes default
  ): Promise<AgentResponse> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      const task = this.tasks.get(taskId);

      if (!task) {
        throw new Error(`Task '${taskId}' not found`);
      }

      if (task.status === 'completed') {
        if (!task.result) {
          throw new Error('Task completed but no result available');
        }
        return task.result;
      }

      if (task.status === 'failed') {
        throw new Error(`Task failed: ${task.error}`);
      }

      // Wait 500ms before checking again
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    throw new Error(`Task '${taskId}' timed out after ${timeoutMs}ms`);
  }

  /**
   * Route task to the most appropriate agent
   * Uses Claude to analyze task and select best agent
   */
  async routeTask(
    query: string,
    context: Record<string, any>,
    chatId: string,
    userId: string
  ): Promise<{ agentName: string; taskId: string; reasoning: string }> {
    const availableAgents = this.getRegisteredAgents();

    if (availableAgents.length === 0) {
      throw new Error('No agents registered');
    }

    // For now, use simple keyword-based routing
    // TODO: Implement Claude-based intelligent routing
    const routing = this.simpleRouting(query, availableAgents);

    const request: AgentRequest = {
      query,
      context,
      chatId,
      userId
    };

    const taskId = await this.assignTask(routing.agentName, request, 'medium');

    logger.info('Task routed', {
      taskId,
      agentName: routing.agentName,
      reasoning: routing.reasoning
    });

    return {
      agentName: routing.agentName,
      taskId,
      reasoning: routing.reasoning
    };
  }

  /**
   * Simple keyword-based routing
   */
  private simpleRouting(
    query: string,
    availableAgents: string[]
  ): { agentName: string; reasoning: string } {
    const lowerQuery = query.toLowerCase();

    // Coder keywords
    if (
      lowerQuery.includes('код') ||
      lowerQuery.includes('code') ||
      lowerQuery.includes('функци') ||
      lowerQuery.includes('function') ||
      lowerQuery.includes('реализ') ||
      lowerQuery.includes('implement') ||
      lowerQuery.includes('bug') ||
      lowerQuery.includes('ошибк')
    ) {
      if (availableAgents.includes('coder')) {
        return {
          agentName: 'coder',
          reasoning: 'Task contains code-related keywords'
        };
      }
    }

    // Project Manager keywords
    if (
      lowerQuery.includes('план') ||
      lowerQuery.includes('plan') ||
      lowerQuery.includes('задач') ||
      lowerQuery.includes('task') ||
      lowerQuery.includes('проект') ||
      lowerQuery.includes('project') ||
      lowerQuery.includes('roadmap') ||
      lowerQuery.includes('milestone')
    ) {
      if (availableAgents.includes('project-manager')) {
        return {
          agentName: 'project-manager',
          reasoning: 'Task contains project management keywords'
        };
      }
    }

    // QA keywords
    if (
      lowerQuery.includes('тест') ||
      lowerQuery.includes('test') ||
      lowerQuery.includes('качеств') ||
      lowerQuery.includes('quality') ||
      lowerQuery.includes('баг') ||
      lowerQuery.includes('bug')
    ) {
      if (availableAgents.includes('qa')) {
        return {
          agentName: 'qa',
          reasoning: 'Task contains QA/testing keywords'
        };
      }
    }

    // Default to first available agent
    return {
      agentName: availableAgents[0],
      reasoning: 'No specific keywords matched, using default agent'
    };
  }

  /**
   * Get all tasks for a chat
   */
  getTasksForChat(chatId: string): TaskAssignment[] {
    return Array.from(this.tasks.values())
      .filter(task => task.request.chatId === chatId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalAgents: number;
    totalTasks: number;
    pendingTasks: number;
    completedTasks: number;
    failedTasks: number;
  } {
    const tasks = Array.from(this.tasks.values());

    return {
      totalAgents: this.agents.size,
      totalTasks: tasks.length,
      pendingTasks: tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
      completedTasks: tasks.filter(t => t.status === 'completed').length,
      failedTasks: tasks.filter(t => t.status === 'failed').length
    };
  }
}
