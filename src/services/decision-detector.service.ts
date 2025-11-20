/**
 * Decision Detector Service
 *
 * Analyzes chat messages to automatically detect decisions,
 * technical specifications, and action items.
 */

import { ClaudeClient } from '../core/claude';
import { createLogger } from '../utils/logger';

const logger = createLogger('decision-detector');

export interface DetectedDecision {
  isDecision: boolean;
  content: string;
  reasoning?: string;
  category?: string;
  confidence: number;
  tags?: string[];
  suggestedAction?: 'store' | 'generate_tz' | 'assign_task' | 'none';
}

export class DecisionDetectorService {
  private claude: ClaudeClient;

  constructor(claude: ClaudeClient) {
    this.claude = claude;
  }

  /**
   * Analyze a message to detect if it contains a decision
   */
  async detectDecision(message: string, conversationContext?: string): Promise<DetectedDecision> {
    try {
      const prompt = this.buildDetectionPrompt(message, conversationContext);

      const response = await this.claude.chat(prompt, [], this.getSystemPrompt());

      // Parse Claude's response
      const detection = this.parseDetectionResponse(response);

      logger.info('Decision detection completed', {
        isDecision: detection.isDecision,
        confidence: detection.confidence,
        category: detection.category
      });

      return detection;

    } catch (error) {
      logger.error('Error detecting decision:', error);
      return {
        isDecision: false,
        content: '',
        confidence: 0,
        suggestedAction: 'none'
      };
    }
  }

  /**
   * Build prompt for decision detection
   */
  private buildDetectionPrompt(message: string, context?: string): string {
    let prompt = `Analyze the following message and determine if it contains a decision, technical specification requirement, or action item:\n\n`;

    if (context) {
      prompt += `Context from recent conversation:\n${context}\n\n`;
    }

    prompt += `Message: "${message}"\n\n`;
    prompt += `Respond in JSON format with the following structure:\n`;
    prompt += `{\n`;
    prompt += `  "isDecision": boolean,\n`;
    prompt += `  "content": "extracted decision text",\n`;
    prompt += `  "reasoning": "why this is/isn't a decision",\n`;
    prompt += `  "category": "technical|business|process|architecture|other",\n`;
    prompt += `  "confidence": 0.0-1.0,\n`;
    prompt += `  "tags": ["tag1", "tag2"],\n`;
    prompt += `  "suggestedAction": "store|generate_tz|assign_task|none"\n`;
    prompt += `}\n\n`;
    prompt += `Examples of decisions:\n`;
    prompt += `- "Let's use Polygon for the smart contract deployment"\n`;
    prompt += `- "We decided to implement quadratic funding with reputation multipliers"\n`;
    prompt += `- "I think we should use TypeScript for the backend"\n`;
    prompt += `- "Okay, let's go with Qdrant instead of Pinecone"\n\n`;
    prompt += `NOT decisions:\n`;
    prompt += `- "What do you think about using Polygon?"\n`;
    prompt += `- "I'm not sure which database to use"\n`;
    prompt += `- "Can you help me with this?"\n`;

    return prompt;
  }

  /**
   * Parse Claude's detection response
   */
  private parseDetectionResponse(response: string): DetectedDecision {
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        isDecision: parsed.isDecision || false,
        content: parsed.content || '',
        reasoning: parsed.reasoning,
        category: parsed.category,
        confidence: parsed.confidence || 0,
        tags: parsed.tags || [],
        suggestedAction: parsed.suggestedAction || 'none'
      };

    } catch (error) {
      logger.error('Error parsing detection response:', error);
      logger.debug('Response was:', response);

      // Fallback: simple heuristic
      const isDecision = this.simpleDecisionHeuristic(response);

      return {
        isDecision,
        content: isDecision ? response : '',
        confidence: isDecision ? 0.5 : 0.1,
        suggestedAction: isDecision ? 'store' : 'none'
      };
    }
  }

  /**
   * Simple heuristic for decision detection (fallback)
   */
  private simpleDecisionHeuristic(text: string): boolean {
    const decisionKeywords = [
      'решили', 'решение', 'decided', 'decision',
      'будем использовать', "let's use", "we'll use",
      'выбрали', 'chose', 'выбираем',
      'давайте', "let's", 'согласны',
      'утвердили', 'approved', 'подтверждаем'
    ];

    const lowerText = text.toLowerCase();
    return decisionKeywords.some(keyword => lowerText.includes(keyword));
  }

  /**
   * System prompt for decision detection
   */
  private getSystemPrompt(): string {
    return `You are an expert at analyzing technical and business conversations to identify decisions and action items.

A decision is:
- A commitment to a specific approach, technology, or course of action
- A choice between alternatives that has been made
- A statement of intent that moves the project forward
- Something that should be recorded for future reference

Analyze messages carefully and extract the decision in clear, actionable language.
Pay attention to:
- Explicit decision words ("decided", "chose", "will use")
- Implicit agreements ("okay", "let's do it", "sounds good")
- Technical choices (frameworks, databases, architectures)
- Business or process decisions

Always respond in valid JSON format.`;
  }
}
