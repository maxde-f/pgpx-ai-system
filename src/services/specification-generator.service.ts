/**
 * Technical Specification Generator Service
 *
 * Generates detailed technical specifications (TZ) from decisions
 * for developer agents to implement.
 */

import { ClaudeClient } from '../core/claude';
import { createLogger } from '../utils/logger';

const logger = createLogger('specification-generator');

export interface TechnicalSpecification {
  title: string;
  summary: string;
  description: string;
  requirements: {
    functional: string[];
    technical: string[];
    nonFunctional: string[];
  };
  implementation: {
    approach: string;
    technologies: string[];
    files: string[];
    steps: string[];
  };
  testing: {
    unitTests: string[];
    integrationTests: string[];
    acceptanceCriteria: string[];
  };
  timeline: {
    estimated: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  };
  dependencies: string[];
  risks: string[];
}

export class SpecificationGeneratorService {
  private claude: ClaudeClient;

  constructor(claude: ClaudeClient) {
    this.claude = claude;
  }

  /**
   * Generate a technical specification from a decision
   */
  async generateSpecification(
    decision: string,
    context?: string,
    category?: string
  ): Promise<TechnicalSpecification> {
    try {
      logger.info('Generating technical specification', { category });

      const prompt = this.buildSpecificationPrompt(decision, context, category);
      const response = await this.claude.chat(prompt, [], this.getSystemPrompt());

      const specification = this.parseSpecification(response);

      logger.info('Technical specification generated', {
        title: specification.title,
        requirementsCount: specification.requirements.functional.length,
        stepsCount: specification.implementation.steps.length
      });

      return specification;

    } catch (error) {
      logger.error('Error generating specification:', error);
      throw new Error(`Failed to generate specification: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build prompt for specification generation
   */
  private buildSpecificationPrompt(decision: string, context?: string, category?: string): string {
    let prompt = `Generate a detailed technical specification (ТЗ) for the following decision:\n\n`;
    prompt += `Decision: ${decision}\n\n`;

    if (category) {
      prompt += `Category: ${category}\n\n`;
    }

    if (context) {
      prompt += `Context:\n${context}\n\n`;
    }

    prompt += `Create a comprehensive technical specification in JSON format with the following structure:\n\n`;
    prompt += `{\n`;
    prompt += `  "title": "Clear, concise title",\n`;
    prompt += `  "summary": "Brief 1-2 sentence summary",\n`;
    prompt += `  "description": "Detailed description of what needs to be done and why",\n`;
    prompt += `  "requirements": {\n`;
    prompt += `    "functional": ["List of functional requirements"],\n`;
    prompt += `    "technical": ["List of technical requirements"],\n`;
    prompt += `    "nonFunctional": ["Performance, security, etc."]\n`;
    prompt += `  },\n`;
    prompt += `  "implementation": {\n`;
    prompt += `    "approach": "Recommended implementation approach",\n`;
    prompt += `    "technologies": ["List of technologies, frameworks, libraries"],\n`;
    prompt += `    "files": ["Files to create or modify"],\n`;
    prompt += `    "steps": ["Step-by-step implementation plan"]\n`;
    prompt += `  },\n`;
    prompt += `  "testing": {\n`;
    prompt += `    "unitTests": ["Unit tests to write"],\n`;
    prompt += `    "integrationTests": ["Integration tests"],\n`;
    prompt += `    "acceptanceCriteria": ["Acceptance criteria for completion"]\n`;
    prompt += `  },\n`;
    prompt += `  "timeline": {\n`;
    prompt += `    "estimated": "Estimated effort (e.g., '2-3 days', '1 week')",\n`;
    prompt += `    "priority": "low|medium|high|critical"\n`;
    prompt += `  },\n`;
    prompt += `  "dependencies": ["Any dependencies or prerequisites"],\n`;
    prompt += `  "risks": ["Potential risks or challenges"]\n`;
    prompt += `}\n\n`;
    prompt += `Be specific, actionable, and comprehensive. The specification should be clear enough for a developer agent to implement without additional clarification.`;

    return prompt;
  }

  /**
   * Parse specification from Claude's response
   */
  private parseSpecification(response: string): TechnicalSpecification {
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate and normalize
      return {
        title: parsed.title || 'Untitled Specification',
        summary: parsed.summary || '',
        description: parsed.description || '',
        requirements: {
          functional: parsed.requirements?.functional || [],
          technical: parsed.requirements?.technical || [],
          nonFunctional: parsed.requirements?.nonFunctional || []
        },
        implementation: {
          approach: parsed.implementation?.approach || '',
          technologies: parsed.implementation?.technologies || [],
          files: parsed.implementation?.files || [],
          steps: parsed.implementation?.steps || []
        },
        testing: {
          unitTests: parsed.testing?.unitTests || [],
          integrationTests: parsed.testing?.integrationTests || [],
          acceptanceCriteria: parsed.testing?.acceptanceCriteria || []
        },
        timeline: {
          estimated: parsed.timeline?.estimated || 'Unknown',
          priority: parsed.timeline?.priority || 'medium'
        },
        dependencies: parsed.dependencies || [],
        risks: parsed.risks || []
      };

    } catch (error) {
      logger.error('Error parsing specification:', error);
      logger.debug('Response was:', response);

      // Return a minimal fallback specification
      return this.createFallbackSpecification(response);
    }
  }

  /**
   * Create fallback specification when parsing fails
   */
  private createFallbackSpecification(rawResponse: string): TechnicalSpecification {
    return {
      title: 'Generated Specification (Parsing Failed)',
      summary: 'This specification was generated but could not be fully parsed.',
      description: rawResponse,
      requirements: {
        functional: [],
        technical: [],
        nonFunctional: []
      },
      implementation: {
        approach: 'See description for details',
        technologies: [],
        files: [],
        steps: []
      },
      testing: {
        unitTests: [],
        integrationTests: [],
        acceptanceCriteria: []
      },
      timeline: {
        estimated: 'Unknown',
        priority: 'medium'
      },
      dependencies: [],
      risks: ['Specification parsing failed - manual review required']
    };
  }

  /**
   * Format specification as markdown for sending to chat
   */
  formatAsMarkdown(spec: TechnicalSpecification): string {
    let md = `# ${spec.title}\n\n`;
    md += `**Summary:** ${spec.summary}\n\n`;
    md += `## Description\n${spec.description}\n\n`;

    md += `## Requirements\n\n`;
    md += `### Functional Requirements\n`;
    spec.requirements.functional.forEach(req => md += `- ${req}\n`);
    md += `\n### Technical Requirements\n`;
    spec.requirements.technical.forEach(req => md += `- ${req}\n`);
    if (spec.requirements.nonFunctional.length > 0) {
      md += `\n### Non-Functional Requirements\n`;
      spec.requirements.nonFunctional.forEach(req => md += `- ${req}\n`);
    }

    md += `\n## Implementation\n\n`;
    md += `**Approach:** ${spec.implementation.approach}\n\n`;
    md += `**Technologies:** ${spec.implementation.technologies.join(', ')}\n\n`;

    if (spec.implementation.files.length > 0) {
      md += `**Files to modify:**\n`;
      spec.implementation.files.forEach(file => md += `- ${file}\n`);
      md += `\n`;
    }

    md += `**Steps:**\n`;
    spec.implementation.steps.forEach((step, idx) => md += `${idx + 1}. ${step}\n`);

    md += `\n## Testing\n\n`;
    if (spec.testing.unitTests.length > 0) {
      md += `**Unit Tests:**\n`;
      spec.testing.unitTests.forEach(test => md += `- ${test}\n`);
    }
    if (spec.testing.integrationTests.length > 0) {
      md += `\n**Integration Tests:**\n`;
      spec.testing.integrationTests.forEach(test => md += `- ${test}\n`);
    }
    md += `\n**Acceptance Criteria:**\n`;
    spec.testing.acceptanceCriteria.forEach(criteria => md += `- ${criteria}\n`);

    md += `\n## Timeline & Priority\n\n`;
    md += `**Estimated Effort:** ${spec.timeline.estimated}\n`;
    md += `**Priority:** ${spec.timeline.priority.toUpperCase()}\n`;

    if (spec.dependencies.length > 0) {
      md += `\n## Dependencies\n`;
      spec.dependencies.forEach(dep => md += `- ${dep}\n`);
    }

    if (spec.risks.length > 0) {
      md += `\n## Risks & Challenges\n`;
      spec.risks.forEach(risk => md += `- ${risk}\n`);
    }

    return md;
  }

  /**
   * System prompt for specification generation
   */
  private getSystemPrompt(): string {
    return `You are an expert technical architect and project manager for the PGPX (Public Goods Protocol X) project.

Your role is to transform decisions into clear, actionable, and comprehensive technical specifications that developer agents can implement.

Guidelines:
- Be specific and detailed in all requirements
- Include concrete implementation steps
- Identify all necessary files and technologies
- Think about edge cases and potential issues
- Consider testing requirements
- Estimate effort realistically
- Flag dependencies and risks

Always respond in valid JSON format that matches the requested structure exactly.

Context about PGPX:
- Blockchain-based protocol for public goods funding
- Uses adaptive smart contracts, quadratic funding, AI translation
- TypeScript/Node.js backend, PostgreSQL, Redis, Qdrant vector DB
- Telegram bot interface with Claude AI integration
- Focus on transparency, governance, and impact validation`;
  }
}
