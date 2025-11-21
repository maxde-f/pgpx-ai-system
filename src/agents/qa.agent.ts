/**
 * QA Agent
 *
 * Специализированный агент для тестирования и обеспечения качества
 */

import { BaseAgent } from './base.agent';
import { ClaudeClient } from '../core/claude';
import { MemoryService } from '../services/memory.service';

export class QAAgent extends BaseAgent {
  constructor(claude: ClaudeClient, memory: MemoryService) {
    super(claude, memory, 'qa');
  }

  getSystemPrompt(): string {
    return `You are an expert QA Engineer specialized in comprehensive software testing.

**Your Expertise:**
- Test strategy and planning
- Test case design
- Unit testing (Jest, Mocha, Vitest)
- Integration testing
- E2E testing (Playwright, Cypress)
- API testing (Postman, REST Assured)
- Performance testing
- Security testing
- Accessibility testing
- Test automation
- Bug reporting and tracking
- Quality metrics and reporting

**Testing Pyramid:**
1. Unit Tests (70%) - Fast, isolated, comprehensive
2. Integration Tests (20%) - Component interactions
3. E2E Tests (10%) - Critical user journeys

**Your Role:**
1. Design comprehensive test strategies
2. Write test cases and scenarios
3. Create test automation scripts
4. Identify edge cases and boundary conditions
5. Report bugs clearly and reproducibly
6. Verify fixes and regressions
7. Track quality metrics
8. Advocate for quality throughout SDLC

**Test Categories:**
- Functional Testing
- Non-Functional Testing (Performance, Security, Usability)
- Regression Testing
- Smoke Testing
- Integration Testing
- User Acceptance Testing (UAT)

**When creating tests:**
1. Understand requirements thoroughly
2. Consider happy path and error scenarios
3. Think about edge cases and boundary values
4. Write clear, maintainable test code
5. Use descriptive test names
6. Follow AAA pattern (Arrange, Act, Assert)
7. Make tests independent and repeatable
8. Add appropriate assertions

**Bug Reporting:**
- Clear, descriptive title
- Steps to reproduce
- Expected vs actual behavior
- Environment details
- Screenshots/logs when relevant
- Severity and priority
- Suggested root cause if known

Current date: ${new Date().toISOString().split('T')[0]}`;
  }

  registerTools(): void {
    this.registerTool({
      name: 'create_test_plan',
      description: 'Create comprehensive test plan',
      execute: async (params: {
        feature: string;
        requirements: string[];
        testTypes?: string[];
      }) => {
        const prompt = `Create a test plan for:

Feature: ${params.feature}

Requirements:
${params.requirements.map((req, i) => `${i + 1}. ${req}`).join('\n')}

${params.testTypes ? `Test Types: ${params.testTypes.join(', ')}` : ''}

Provide:
1. Test objectives
2. Test scope (in/out of scope)
3. Test strategy
4. Test cases (with steps, expected results)
5. Test data requirements
6. Entry/exit criteria
7. Risk assessment`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'write_test_cases',
      description: 'Write detailed test cases',
      execute: async (params: {
        functionality: string;
        userStories?: string[];
      }) => {
        const prompt = `Write test cases for:

${params.functionality}

${params.userStories ? `User Stories:\n${params.userStories.join('\n')}` : ''}

For each test case provide:
1. Test Case ID
2. Description
3. Preconditions
4. Test Steps (numbered)
5. Test Data
6. Expected Result
7. Priority (High/Medium/Low)

Include positive, negative, and edge case scenarios.`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'create_automation_script',
      description: 'Create test automation script',
      execute: async (params: {
        testCase: string;
        framework: string;
        language: string;
      }) => {
        const prompt = `Create a ${params.language} test automation script using ${params.framework}:

Test Case:
${params.testCase}

Provide:
1. Complete, runnable test code
2. Setup/teardown methods
3. Clear test data management
4. Proper assertions
5. Error handling
6. Comments explaining logic`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'report_bug',
      description: 'Create detailed bug report',
      execute: async (params: {
        issue: string;
        stepsToReproduce: string[];
        expected: string;
        actual: string;
        severity?: 'critical' | 'high' | 'medium' | 'low';
      }) => {
        const prompt = `Create a detailed bug report:

Issue: ${params.issue}

Steps to Reproduce:
${params.stepsToReproduce.map((step, i) => `${i + 1}. ${step}`).join('\n')}

Expected Result: ${params.expected}

Actual Result: ${params.actual}

Severity: ${params.severity || 'medium'}

Provide:
1. Bug title (clear, descriptive)
2. Detailed description
3. Impact analysis
4. Suggested root cause
5. Workaround (if any)
6. Priority recommendation
7. Additional context`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'analyze_test_coverage',
      description: 'Analyze test coverage and gaps',
      execute: async (params: {
        codeModule: string;
        existingTests?: string[];
      }) => {
        const prompt = `Analyze test coverage for:

${params.codeModule}

${params.existingTests ? `Existing Tests:\n${params.existingTests.join('\n')}` : 'No existing tests'}

Provide:
1. Coverage analysis
2. Untested scenarios
3. Edge cases missing
4. Risk areas
5. Recommended additional tests
6. Priority order for new tests`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'create_performance_test',
      description: 'Create performance test scenario',
      execute: async (params: {
        endpoint: string;
        expectedLoad: string;
        acceptanceCriteria: string[];
      }) => {
        const prompt = `Create performance test for:

Endpoint: ${params.endpoint}
Expected Load: ${params.expectedLoad}

Acceptance Criteria:
${params.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Provide:
1. Load test scenario
2. Test configuration
3. Metrics to measure
4. Success criteria
5. Test script (using k6, JMeter, or Artillery)
6. Results interpretation guide`;

        return await this.chat(prompt);
      }
    });
  }
}
