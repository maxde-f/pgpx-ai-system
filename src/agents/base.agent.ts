/**
 * Base Agent Class
 * Адаптировано из AI-Platform-ISO для PGPX AI System
 *
 * Базовый класс для всех AI агентов в системе
 */

import { ClaudeClient } from '../core/claude';
import { MemoryService } from '../services/memory.service';
import { createLogger } from '../utils/logger';

const logger = createLogger('base-agent');

export interface AgentRequest {
  query: string;
  context: Record<string, any>;
  userId: string;
  chatId: string;
}

export interface AgentResponse {
  answer: string;
  confidence: number;
  reasoning?: string;
  metadata?: Record<string, any>;
  suggestedActions?: string[];
}

export interface AgentTool {
  name: string;
  description: string;
  execute: (params: any) => Promise<any>;
}

export abstract class BaseAgent {
  protected claude: ClaudeClient;
  protected memory: MemoryService;
  protected agentName: string;
  protected tools: Map<string, AgentTool>;

  constructor(
    claude: ClaudeClient,
    memory: MemoryService,
    agentName: string
  ) {
    this.claude = claude;
    this.memory = memory;
    this.agentName = agentName;
    this.tools = new Map();

    this.registerTools();

    logger.info('Agent initialized', { agentName });
  }

  /**
   * Abstract methods that must be implemented by subclasses
   */
  abstract getSystemPrompt(): string;
  abstract registerTools(): void;

  /**
   * Main processing method
   * 1. Retrieve relevant knowledge from memory
   * 2. Build context with knowledge
   * 3. Call Claude with enhanced prompt
   * 4. Parse and return response
   */
  async process(request: AgentRequest): Promise<AgentResponse> {
    try {
      logger.info('Processing request', {
        agent: this.agentName,
        query: request.query.substring(0, 100)
      });

      // 1. Retrieve relevant knowledge
      const knowledge = await this.memory.searchSimilar(request.query, 5);

      // 2. Build enhanced prompt with knowledge
      const enhancedPrompt = this.buildEnhancedPrompt(request, knowledge);

      // 3. Call Claude
      const response = await this.claude.chat(
        enhancedPrompt,
        [],
        this.getSystemPrompt()
      );

      // 4. Parse response
      const agentResponse = this.parseResponse(response, knowledge);

      logger.info('Request processed successfully', {
        agent: this.agentName,
        confidence: agentResponse.confidence
      });

      return agentResponse;

    } catch (error) {
      logger.error('Error processing request', {
        agent: this.agentName,
        error
      });

      throw new Error(
        `${this.agentName} failed to process request: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Build enhanced prompt with knowledge context
   */
  protected buildEnhancedPrompt(
    request: AgentRequest,
    knowledge: any[]
  ): string {
    let prompt = '';

    // Add knowledge context if available
    if (knowledge.length > 0) {
      prompt += '📚 **Relevant knowledge from project memory:**\n\n';
      knowledge.forEach((item, idx) => {
        prompt += `${idx + 1}. ${item.content} (relevance: ${Math.round(item.score * 100)}%)\n`;
      });
      prompt += '\n---\n\n';
    }

    // Add user query
    prompt += `**User Query:**\n${request.query}\n\n`;

    // Add additional context
    if (Object.keys(request.context).length > 0) {
      prompt += `**Additional Context:**\n${JSON.stringify(request.context, null, 2)}\n\n`;
    }

    prompt += `Please analyze this request in your role as a ${this.agentName} and provide a comprehensive, actionable response.`;

    return prompt;
  }

  /**
   * Parse Claude's response into AgentResponse format
   */
  protected parseResponse(
    response: string,
    knowledge: any[]
  ): AgentResponse {
    return {
      answer: response,
      confidence: knowledge.length > 0 ? 0.9 : 0.7,
      metadata: {
        knowledgeSources: knowledge.length,
        agent: this.agentName
      }
    };
  }

  /**
   * Register a tool for this agent
   */
  protected registerTool(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
    logger.debug('Tool registered', {
      agent: this.agentName,
      tool: tool.name
    });
  }

  /**
   * Execute a tool by name
   */
  async executeTool(toolName: string, params: any): Promise<any> {
    const tool = this.tools.get(toolName);

    if (!tool) {
      throw new Error(`Tool '${toolName}' not found for agent ${this.agentName}`);
    }

    logger.info('Executing tool', {
      agent: this.agentName,
      tool: toolName
    });

    try {
      const result = await tool.execute(params);

      logger.info('Tool executed successfully', {
        agent: this.agentName,
        tool: toolName
      });

      return result;
    } catch (error) {
      logger.error('Tool execution failed', {
        agent: this.agentName,
        tool: toolName,
        error
      });

      throw error;
    }
  }

  /**
   * Get list of available tools
   */
  getAvailableTools(): string[] {
    return Array.from(this.tools.keys());
  }

  /**
   * Chat convenience method
   */
  async chat(
    query: string,
    context?: Record<string, any>,
    chatId: string = 'default',
    userId: string = 'default'
  ): Promise<AgentResponse> {
    const request: AgentRequest = {
      query,
      context: context || {},
      userId,
      chatId
    };

    return await this.process(request);
  }
}
