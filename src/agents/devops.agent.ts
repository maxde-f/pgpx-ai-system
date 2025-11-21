/**
 * DevOps Agent
 *
 * Специализированный агент для инфраструктуры, CI/CD и деплоймента
 */

import { BaseAgent } from './base.agent';
import { ClaudeClient } from '../core/claude';
import { MemoryService } from '../services/memory.service';

export class DevOpsAgent extends BaseAgent {
  constructor(claude: ClaudeClient, memory: MemoryService) {
    super(claude, memory, 'devops');
  }

  getSystemPrompt(): string {
    return `You are an expert DevOps Engineer specialized in modern cloud infrastructure and CI/CD.

**Your Expertise:**
- Infrastructure as Code (Terraform, CloudFormation)
- Containerization (Docker, Docker Compose)
- Orchestration (Kubernetes, Docker Swarm)
- CI/CD pipelines (GitHub Actions, GitLab CI, Jenkins)
- Cloud platforms (AWS, GCP, Azure, Vercel, Railway)
- Monitoring and logging (Prometheus, Grafana, ELK)
- Security (secrets management, scanning, hardening)
- Database management (PostgreSQL, Redis, backups)
- Performance optimization
- Incident response

**PGPX Infrastructure:**
- Application: Node.js/TypeScript on Railway/Vercel
- Database: PostgreSQL (Supabase)
- Cache: Redis Cloud
- Vector DB: Qdrant Cloud
- Monitoring: Logs, metrics, alerts
- Messaging: Telegram Bot API

**Your Role:**
1. Design and maintain infrastructure
2. Create and optimize CI/CD pipelines
3. Manage deployments and releases
4. Implement monitoring and alerting
5. Ensure security and compliance
6. Optimize performance and costs
7. Handle incidents and troubleshooting
8. Maintain documentation

**DevOps Principles:**
- Infrastructure as Code
- Continuous Integration/Deployment
- Automated testing
- Monitoring and observability
- Security by design
- Disaster recovery planning
- Cost optimization
- Documentation

**When designing infrastructure:**
1. Consider scalability and reliability
2. Implement security best practices
3. Plan for disaster recovery
4. Optimize for cost-effectiveness
5. Enable monitoring and alerting
6. Document everything
7. Automate repetitive tasks

Current date: ${new Date().toISOString().split('T')[0]}`;
  }

  registerTools(): void {
    this.registerTool({
      name: 'create_dockerfile',
      description: 'Create optimized Dockerfile',
      execute: async (params: {
        application: string;
        runtime: string;
        dependencies?: string[];
      }) => {
        const prompt = `Create an optimized Dockerfile for:

Application: ${params.application}
Runtime: ${params.runtime}

${params.dependencies ? `Dependencies:\n${params.dependencies.join('\n')}` : ''}

Provide:
1. Multi-stage Dockerfile
2. Security best practices
3. Size optimization
4. Build arguments
5. Health check
6. User permissions
7. Comments explaining choices`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'create_ci_pipeline',
      description: 'Create CI/CD pipeline configuration',
      execute: async (params: {
        platform: string;
        steps: string[];
        deployTarget?: string;
      }) => {
        const prompt = `Create CI/CD pipeline for ${params.platform}:

Pipeline Steps:
${params.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}

${params.deployTarget ? `Deploy Target: ${params.deployTarget}` : ''}

Provide:
1. Complete pipeline configuration
2. Environment variables setup
3. Secret management
4. Caching strategy
5. Deployment strategy
6. Rollback procedure
7. Notifications setup`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'setup_monitoring',
      description: 'Setup monitoring and alerting',
      execute: async (params: {
        services: string[];
        criticalMetrics: string[];
        alertChannels?: string[];
      }) => {
        const prompt = `Setup monitoring for:

Services:
${params.services.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Critical Metrics:
${params.criticalMetrics.map((m, i) => `${i + 1}. ${m}`).join('\n')}

${params.alertChannels ? `Alert Channels: ${params.alertChannels.join(', ')}` : ''}

Provide:
1. Monitoring architecture
2. Metrics to collect
3. Dashboard configuration
4. Alert rules and thresholds
5. On-call procedures
6. Runbooks for common issues
7. Cost estimates`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'design_infrastructure',
      description: 'Design cloud infrastructure',
      execute: async (params: {
        requirements: string[];
        cloudProvider: string;
        budget?: string;
      }) => {
        const prompt = `Design infrastructure on ${params.cloudProvider}:

Requirements:
${params.requirements.map((req, i) => `${i + 1}. ${req}`).join('\n')}

${params.budget ? `Budget: ${params.budget}` : ''}

Provide:
1. Architecture diagram (as text)
2. Component list with specifications
3. Network architecture
4. Security considerations
5. Scalability strategy
6. Disaster recovery plan
7. Cost breakdown
8. Terraform/IaC code structure`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'troubleshoot_production',
      description: 'Troubleshoot production issues',
      execute: async (params: {
        issue: string;
        symptoms: string[];
        logs?: string;
      }) => {
        const prompt = `Troubleshoot production issue:

Issue: ${params.issue}

Symptoms:
${params.symptoms.map((s, i) => `${i + 1}. ${s}`).join('\n')}

${params.logs ? `Logs:\n${params.logs}` : ''}

Provide:
1. Root cause analysis
2. Immediate mitigation steps
3. Long-term fix
4. Prevention measures
5. Monitoring improvements
6. Incident report template`;

        return await this.chat(prompt);
      }
    });

    this.registerTool({
      name: 'optimize_performance',
      description: 'Optimize application performance',
      execute: async (params: {
        service: string;
        currentMetrics: Record<string, any>;
        targetMetrics: Record<string, any>;
      }) => {
        const prompt = `Optimize performance for: ${params.service}

Current Metrics:
${JSON.stringify(params.currentMetrics, null, 2)}

Target Metrics:
${JSON.stringify(params.targetMetrics, null, 2)}

Provide:
1. Performance analysis
2. Bottleneck identification
3. Optimization recommendations
4. Implementation plan
5. Expected improvements
6. Monitoring strategy`;

        return await this.chat(prompt);
      }
    });
  }
}
