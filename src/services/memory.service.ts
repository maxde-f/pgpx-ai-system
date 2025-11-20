/**
 * Memory Service
 *
 * Manages persistent memory using PostgreSQL + Pinecone Vector DB
 * Handles semantic search and context retrieval
 */

import { Pinecone } from '@pinecone-database/pinecone';
import { getRepository } from '../database/connection';
import { Conversation } from '../database/models/Conversation';
import { Decision } from '../database/models/Decision';
import { Task } from '../database/models/Task';
import { Memory, MemoryType } from '../database/models/Memory';
import { createLogger } from '../utils/logger';

const logger = createLogger('memory-service');

export interface SearchResult {
  id: string;
  content: string;
  type: MemoryType;
  score: number;
  timestamp?: Date;
  metadata?: Record<string, any>;
}

export interface StoreConversationData {
  chatId: string;
  userId: string;
  userName: string;
  userMessage: string;
  assistantMessage: string;
  timestamp: Date;
}

export interface StoreDecisionData {
  content: string;
  chatId: string;
  userId: string;
  userName: string;
  timestamp: Date;
  reasoning?: string;
  category?: string;
  tags?: string[];
}

export interface StoreTaskData {
  content: string;
  chatId: string;
  userId: string;
  userName: string;
  status: string;
  timestamp: Date;
}

export interface StoreMemoryData {
  content: string;
  type: MemoryType;
  chatId?: string;
  userId?: string;
  userName?: string;
  timestamp: Date;
  tags?: string[];
}

export class MemoryService {
  private pinecone!: Pinecone;
  private indexName: string;
  private initialized: boolean = false;

  constructor() {
    this.indexName = process.env.PINECONE_INDEX_NAME || 'pgpx-memory';
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      logger.warn('Memory service already initialized');
      return;
    }

    try {
      // Check if Pinecone is configured
      if (process.env.PINECONE_API_KEY) {
        logger.info('Initializing Pinecone...');

        this.pinecone = new Pinecone({
          apiKey: process.env.PINECONE_API_KEY
        });

        // Check if index exists, create if not
        const indexes = await this.pinecone.listIndexes();
        const indexExists = indexes.indexes?.some(index => index.name === this.indexName);

        if (!indexExists) {
          logger.info('Creating Pinecone index...', { indexName: this.indexName });
          await this.pinecone.createIndex({
            name: this.indexName,
            dimension: 1536, // Voyage AI / OpenAI embedding dimension
            metric: 'cosine',
            spec: {
              serverless: {
                cloud: 'aws',
                region: 'us-east-1'
              }
            }
          });
          logger.info('Pinecone index created');
        }

        logger.info('Pinecone initialized successfully');
      } else {
        logger.warn('Pinecone API key not found - vector search will be disabled');
        logger.info('Memory service will use PostgreSQL only (no semantic search)');
      }

      this.initialized = true;
      logger.info('Memory service initialized');

    } catch (error) {
      logger.error('Failed to initialize memory service:', error);
      logger.warn('Continuing without Pinecone - vector search disabled');
      this.initialized = true; // Continue anyway
    }
  }

  /**
   * Store conversation in database
   */
  async storeConversation(data: StoreConversationData): Promise<void> {
    try {
      const conversationRepo = getRepository(Conversation);

      // Store user message
      await conversationRepo.save({
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        role: 'user',
        content: data.userMessage,
        timestamp: data.timestamp
      });

      // Store assistant message
      await conversationRepo.save({
        chatId: data.chatId,
        userId: data.userId,
        userName: 'Claude',
        role: 'assistant',
        content: data.assistantMessage,
        timestamp: new Date()
      });

      // Store in vector DB for semantic search
      await this.storeInVectorDB({
        content: `${data.userMessage} ${data.assistantMessage}`,
        type: 'conversation',
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        timestamp: data.timestamp
      });

      logger.debug('Stored conversation', { chatId: data.chatId });

    } catch (error) {
      logger.error('Error storing conversation:', error);
      throw error;
    }
  }

  /**
   * Store decision in database and vector DB
   */
  async storeDecision(data: StoreDecisionData): Promise<void> {
    try {
      const decisionRepo = getRepository(Decision);

      const decision = await decisionRepo.save({
        content: data.content,
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        reasoning: data.reasoning,
        category: data.category,
        tags: data.tags,
        timestamp: data.timestamp
      });

      // Store in vector DB
      await this.storeInVectorDB({
        content: `DECISION: ${data.content}${data.reasoning ? ` Reasoning: ${data.reasoning}` : ''}`,
        type: 'decision',
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        timestamp: data.timestamp,
        tags: data.tags
      });

      logger.info('Stored decision', { id: decision.id });

    } catch (error) {
      logger.error('Error storing decision:', error);
      throw error;
    }
  }

  /**
   * Store task in database
   */
  async storeTask(data: StoreTaskData): Promise<void> {
    try {
      const taskRepo = getRepository(Task);

      const task = await taskRepo.save({
        content: data.content,
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        status: data.status as any,
        createdAt: data.timestamp
      });

      // Store in vector DB
      await this.storeInVectorDB({
        content: `TASK: ${data.content}`,
        type: 'task',
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        timestamp: data.timestamp
      });

      logger.info('Stored task', { id: task.id });

    } catch (error) {
      logger.error('Error storing task:', error);
      throw error;
    }
  }

  /**
   * Store generic memory
   */
  async storeMemory(data: StoreMemoryData): Promise<void> {
    try {
      const memoryRepo = getRepository(Memory);

      const memory = await memoryRepo.save({
        content: data.content,
        type: data.type,
        chatId: data.chatId,
        userId: data.userId,
        userName: data.userName,
        tags: data.tags,
        timestamp: data.timestamp
      });

      // Store in vector DB
      await this.storeInVectorDB(data);

      logger.info('Stored memory', { id: memory.id, type: data.type });

    } catch (error) {
      logger.error('Error storing memory:', error);
      throw error;
    }
  }

  /**
   * Store in Pinecone vector database
   */
  private async storeInVectorDB(data: StoreMemoryData): Promise<void> {
    // Skip if Pinecone not initialized
    if (!this.pinecone) {
      logger.debug('Pinecone not initialized - skipping vector storage');
      return;
    }

    try {
      // Generate embedding (placeholder for now - will use Voyage AI later)
      const embedding = await this.generateEmbedding(data.content);

      const index = this.pinecone.index(this.indexName);

      await index.upsert([{
        id: `${data.type}-${Date.now()}-${Math.random()}`,
        values: embedding,
        metadata: {
          content: data.content.substring(0, 1000), // Limit metadata size
          type: data.type,
          chatId: data.chatId || '',
          userId: data.userId || '',
          userName: data.userName || '',
          timestamp: data.timestamp.toISOString(),
          tags: data.tags || []
        }
      }]);

      logger.debug('Stored in vector DB', { type: data.type });

    } catch (error) {
      logger.error('Error storing in vector DB:', error);
      // Don't throw - vector DB failure shouldn't break main flow
    }
  }

  /**
   * Search for similar content using semantic search
   */
  async searchSimilar(query: string, topK: number = 5): Promise<SearchResult[]> {
    // If Pinecone not initialized, return empty results
    if (!this.pinecone) {
      logger.debug('Pinecone not initialized - semantic search disabled');
      return [];
    }

    try {
      const embedding = await this.generateEmbedding(query);
      const index = this.pinecone.index(this.indexName);

      const results = await index.query({
        vector: embedding,
        topK,
        includeMetadata: true
      });

      return results.matches?.map(match => ({
        id: match.id,
        content: (match.metadata?.content as string) || '',
        type: (match.metadata?.type as MemoryType) || 'note',
        score: match.score || 0,
        timestamp: match.metadata?.timestamp ? new Date(match.metadata.timestamp as string) : undefined,
        metadata: match.metadata as Record<string, any>
      })) || [];

    } catch (error) {
      logger.error('Error searching similar content:', error);
      return [];
    }
  }

  /**
   * Get conversation history for a chat
   */
  async getConversationHistory(chatId: string, limit: number = 10): Promise<Conversation[]> {
    try {
      const conversationRepo = getRepository(Conversation);

      const results = await conversationRepo.find({
        where: { chatId },
        order: { timestamp: 'DESC' },
        take: limit
      });

      return results as Conversation[];

    } catch (error) {
      logger.error('Error getting conversation history:', error);
      return [];
    }
  }

  /**
   * Generate embedding for text
   * TODO: Replace with Voyage AI or OpenAI embeddings
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    // Placeholder: Simple hash-based pseudo-embedding
    // In production, use Voyage AI, OpenAI, or Claude embeddings
    logger.warn('Using placeholder embeddings - implement real embeddings for production');

    const embedding = new Array(1536).fill(0);
    for (let i = 0; i < text.length && i < 1536; i++) {
      embedding[i] = (text.charCodeAt(i) % 256) / 256;
    }

    return embedding;
  }
}
