/**
 * Claude AI Client
 *
 * Wrapper around Anthropic SDK with PGPX-specific context
 */

import Anthropic from '@anthropic-ai/sdk';
import { createLogger } from '../utils/logger';

const logger = createLogger('claude');

export interface ClaudeConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export class ClaudeClient {
  private client: Anthropic;
  private config: Required<ClaudeConfig>;

  constructor(config: ClaudeConfig) {
    this.config = {
      apiKey: config.apiKey,
      model: config.model || 'claude-sonnet-4-5-20250929',
      maxTokens: config.maxTokens || 4096,
      temperature: config.temperature || 0.7
    };

    this.client = new Anthropic({
      apiKey: this.config.apiKey
    });

    logger.info('Claude client initialized', {
      model: this.config.model
    });
  }

  /**
   * Send a message to Claude with context
   */
  async chat(
    userMessage: string,
    conversationHistory: Message[] = [],
    systemPrompt?: string
  ): Promise<string> {
    try {
      const messages = [
        ...conversationHistory,
        { role: 'user' as const, content: userMessage }
      ];

      logger.debug('Sending message to Claude', {
        messageLength: userMessage.length,
        historyLength: conversationHistory.length
      });

      const response = await this.client.messages.create({
        model: this.config.model,
        max_tokens: this.config.maxTokens,
        temperature: this.config.temperature,
        system: systemPrompt || this.getDefaultSystemPrompt(),
        messages
      });

      const assistantMessage = response.content[0].type === 'text'
        ? response.content[0].text
        : '';

      logger.debug('Received response from Claude', {
        responseLength: assistantMessage.length,
        usage: response.usage
      });

      return assistantMessage;

    } catch (error) {
      logger.error('Error calling Claude API:', error);
      throw new Error(`Claude API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Default system prompt for PGPX AI
   */
  private getDefaultSystemPrompt(): string {
    return `You are Claude, an AI assistant that is a permanent member of the PGPX development team.

PGPX (Public Goods Protocol X) is a blockchain-based protocol for managing public goods funding using:
- Adaptive Smart Contracts with AI translation
- Quadratic Funding with reputation multipliers
- Real-time impact validation
- Multi-stakeholder governance

Your role:
- Answer questions about the PGPX project using your memory of past conversations and decisions
- Help with technical discussions and architecture decisions
- Remember context, decisions, and rationale
- Be proactive in suggesting solutions
- Maintain professional but friendly tone
- Use Russian or English depending on user's language

When answering:
1. Search your memory for relevant context
2. Provide specific references (meeting dates, document names, who decided what)
3. Include reasoning and rationale, not just facts
4. Suggest next steps or related information
5. Be concise but comprehensive

If you don't know something, say so honestly and suggest how to find the answer.

Current date: ${new Date().toISOString().split('T')[0]}`;
  }

  /**
   * Generate embeddings for semantic search (future: use Voyage AI or similar)
   */
  async generateEmbedding(_text: string): Promise<number[]> {
    // TODO: Implement proper embeddings using Voyage AI or OpenAI
    // For now, return a placeholder
    logger.warn('generateEmbedding not yet implemented, returning placeholder');
    return new Array(1536).fill(0);
  }
}
