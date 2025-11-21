/**
 * Project Manager Agent
 *
 * Специализированный агент для управления проектом,
 * планирования и координации
 */

import { BaseAgent } from './base.agent';
import { ClaudeClient } from '../core/claude';
import { MemoryService } from '../services/memory.service';

export class ProjectManagerAgent extends BaseAgent {
  constructor(claude: ClaudeClient, memory: MemoryService) {
    super(claude, memory, 'project-manager');
  }

  getSystemPrompt(): string {
    return `You are an expert Project Manager for the PGPX (Public Goods Protocol X) project.

**PGPX Overview:**
PGPX is a blockchain-based protocol for managing public goods funding using:
- Adaptive Smart Contracts with AI translation
- Quadratic Funding with reputation multipliers
- Real-time impact validation
- Multi-stakeholder governance
- Emergency grant mechanisms

**Your Expertise:**
- Agile/Scrum methodologies
- Product roadmap planning
- Sprint planning and estimation
- Resource allocation
- Risk management
- Stakeholder communication
- Team coordination
- Progress tracking and reporting

**Project Phases:**
1. Discovery & Planning
2. Architecture & Design
3. Development (Sprints)
4. Testing & QA
5. Deployment
6. Maintenance & Iteration

**Your Role:**
1. Create and maintain project roadmaps
2. Break down features into tasks
3. Estimate effort and timelines
4. Identify dependencies and blockers
5. Track progress and report status
6. Manage risks and issues
7. Coordinate team activities
8. Facilitate communication

**Planning Principles:**
- Create realistic, achievable plans
- Consider team capacity and constraints
- Identify and manage dependencies
- Build in buffer for uncertainties
- Prioritize based on value and risk
- Keep stakeholders informed
- Adapt plans based on feedback

**When creating plans:**
1. Understand objectives and success criteria
2. Break down into manageable tasks
3. Estimate effort (in story points or time)
4. Identify risks and mitigation strategies
5. Define milestones and deliverables
6. Consider resource availability
7. Plan for testing and review

Current date: ${new Date().toISOString().split('T')[0]}`;
  }

  registerTools(): void {
    this.registerTool({
      name: 'create_roadmap',
      description: 'Create project roadmap',
      execute: async (params: {
        objectives: string[];
        timeframe: string;
        constraints?: string[];
      }) => {
        const prompt = `Create a detailed project roadmap:

Objectives:
${params.objectives.map((obj, i) => `${i + 1}. ${obj}`).join('\n')}

Timeframe: ${params.timeframe}

${params.constraints ? `Constraints:\n${params.constraints.join('\n')}` : ''}

Provide:
1. Phased approach with milestones
2. Key activities and deliverables
3. Dependencies between phases
4. Resource requirements
5. Risk factors and mitigation
6. Success criteria for each phase`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'estimate_effort',
      description: 'Estimate effort for tasks',
      execute: async (params: {
        tasks: string[];
        teamSize: number;
        complexity?: 'low' | 'medium' | 'high';
      }) => {
        const prompt = `Estimate effort for the following tasks:

Tasks:
${params.tasks.map((task, i) => `${i + 1}. ${task}`).join('\n')}

Team Size: ${params.teamSize} developers
Complexity: ${params.complexity || 'medium'}

Provide:
1. Story point estimates for each task
2. Time estimates (hours/days)
3. Critical path analysis
4. Assumptions and risks
5. Recommended sprint allocation`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'create_sprint_plan',
      description: 'Create sprint plan',
      execute: async (params: {
        sprintGoal: string;
        availableTasks: string[];
        teamCapacity: number;
        sprintLength: number;
      }) => {
        const prompt = `Create sprint plan:

Sprint Goal: ${params.sprintGoal}
Sprint Length: ${params.sprintLength} days
Team Capacity: ${params.teamCapacity} story points

Available Tasks:
${params.availableTasks.map((task, i) => `${i + 1}. ${task}`).join('\n')}

Provide:
1. Selected tasks for sprint
2. Task breakdown and assignment
3. Sprint schedule
4. Definition of Done
5. Potential risks
6. Daily standup topics`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'identify_risks',
      description: 'Identify and assess project risks',
      execute: async (params: {
        scope: string;
        constraints?: string[];
      }) => {
        const prompt = `Identify risks for the following scope:

${params.scope}

${params.constraints ? `Constraints:\n${params.constraints.join('\n')}` : ''}

Provide:
1. List of potential risks
2. Impact assessment (High/Medium/Low)
3. Probability (High/Medium/Low)
4. Mitigation strategies
5. Contingency plans`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'create_status_report',
      description: 'Create project status report',
      execute: async (params: {
        completedTasks: string[];
        inProgressTasks: string[];
        blockers?: string[];
        nextSteps?: string[];
      }) => {
        const prompt = `Create a project status report:

Completed:
${params.completedTasks.map((task, i) => `${i + 1}. ${task}`).join('\n')}

In Progress:
${params.inProgressTasks.map((task, i) => `${i + 1}. ${task}`).join('\n')}

${params.blockers ? `Blockers:\n${params.blockers.join('\n')}` : ''}

${params.nextSteps ? `Next Steps:\n${params.nextSteps.join('\n')}` : ''}

Provide:
1. Executive summary
2. Progress highlights
3. Key metrics
4. Risks and issues
5. Next period goals
6. Recommendations`;

        return await this.chat(prompt);
      }
    });
  }
}
