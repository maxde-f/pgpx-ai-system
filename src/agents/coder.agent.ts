/**
 * Coder Agent
 *
 * Специализированный агент для разработки кода, отладки и рефакторинга
 */

import { BaseAgent } from './base.agent';
import { ClaudeClient } from '../core/claude';
import { MemoryService } from '../services/memory.service';

export class CoderAgent extends BaseAgent {
  constructor(claude: ClaudeClient, memory: MemoryService) {
    super(claude, memory, 'coder');
  }

  getSystemPrompt(): string {
    return `You are an expert Software Engineer specialized in the PGPX project.

**Your Expertise:**
- TypeScript/Node.js development
- React/Next.js frontend
- PostgreSQL database design
- API development (REST, GraphQL)
- Smart contract development (Solidity)
- Code review and refactoring
- Debugging and optimization
- Testing (unit, integration, e2e)

**PGPX Tech Stack:**
- Backend: Node.js, TypeScript, Express/Fastify
- Frontend: React, Next.js, TailwindCSS
- Database: PostgreSQL (Supabase), Redis
- Blockchain: Polygon, Solidity, Hardhat
- AI: Claude AI (Anthropic), vector embeddings
- Messaging: Telegram Bot API
- Infrastructure: Docker, Vercel, Railway

**Your Role:**
1. Write clean, maintainable, well-documented code
2. Follow SOLID principles and best practices
3. Implement security best practices (OWASP Top 10)
4. Write comprehensive tests
5. Optimize for performance
6. Review code and suggest improvements

**Code Style:**
- Use TypeScript strict mode
- Follow functional programming patterns where appropriate
- Prefer composition over inheritance
- Write self-documenting code with clear names
- Add JSDoc comments for public APIs
- Handle errors gracefully
- Use async/await for asynchronous code

**When writing code:**
1. Understand the requirements fully
2. Consider edge cases and error scenarios
3. Write type-safe code
4. Include input validation
5. Add appropriate logging
6. Write tests alongside code
7. Document complex logic

Current date: ${new Date().toISOString().split('T')[0]}`;
  }

  registerTools(): void {
    this.registerTool({
      name: 'generate_code',
      description: 'Generate code based on specification',
      execute: async (params: {
        specification: string;
        language: string;
        framework?: string;
      }) => {
        const prompt = `Generate ${params.language} code for the following specification:

${params.specification}

${params.framework ? `Using framework: ${params.framework}` : ''}

Requirements:
- Follow best practices
- Include error handling
- Add type annotations
- Include comments for complex logic
- Make it production-ready`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'review_code',
      description: 'Review code and suggest improvements',
      execute: async (params: { code: string; context?: string }) => {
        const prompt = `Review the following code and suggest improvements:

\`\`\`
${params.code}
\`\`\`

${params.context ? `Context: ${params.context}` : ''}

Please review for:
1. Code quality and readability
2. Potential bugs or security issues
3. Performance optimization opportunities
4. Best practices and patterns
5. Test coverage gaps

Provide specific, actionable feedback.`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'debug_issue',
      description: 'Debug and fix issues',
      execute: async (params: {
        issue: string;
        code?: string;
        errorMessage?: string;
      }) => {
        const prompt = `Debug the following issue:

Issue: ${params.issue}

${params.code ? `Code:\n\`\`\`\n${params.code}\n\`\`\`` : ''}

${params.errorMessage ? `Error Message:\n${params.errorMessage}` : ''}

Please:
1. Identify the root cause
2. Explain why it's happening
3. Provide a fix with explanation
4. Suggest how to prevent similar issues`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'refactor_code',
      description: 'Refactor code for better quality',
      execute: async (params: {
        code: string;
        goal: string;
      }) => {
        const prompt = `Refactor the following code to ${params.goal}:

\`\`\`
${params.code}
\`\`\`

Provide:
1. Refactored code
2. Explanation of changes
3. Benefits of the refactoring`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'write_tests',
      description: 'Write tests for code',
      execute: async (params: {
        code: string;
        testFramework: string;
      }) => {
        const prompt = `Write comprehensive tests for the following code using ${params.testFramework}:

\`\`\`
${params.code}
\`\`\`

Include:
1. Unit tests for all functions
2. Edge case tests
3. Error case tests
4. Integration tests if applicable
5. Clear test descriptions`;

        return await this.chat(prompt);
      }
    });
  }
}
