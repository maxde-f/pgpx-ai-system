/**
 * Database Connection Setup
 * Using TypeORM with PostgreSQL
 */

import { DataSource } from 'typeorm';
import { createLogger } from '../utils/logger';
import { Conversation } from './models/Conversation';
import { Decision } from './models/Decision';
import { Task } from './models/Task';
import { Memory } from './models/Memory';

const logger = createLogger('database');

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'aws-1-eu-north-1.pooler.supabase.com',
  port: 5432,
  username: 'postgres.tpdkhddtbhpoqzzgxfni',
  password: 'K@x3ta9V8GK5rnW',
  database: 'postgres',
  ssl: {
    rejectUnauthorized: false
  },
  synchronize: true, // Auto-create tables
  logging: ['error'],
  entities: [Conversation, Decision, Task, Memory],
  migrations: [],
  subscribers: []
});

/**
 * Initialize database connection
 */
export async function initializeDatabase(): Promise<DataSource> {
  try {
    logger.info('Initializing database connection...');

    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      logger.info('Database connection established', {
        database: process.env.DATABASE_NAME,
        host: process.env.DATABASE_HOST
      });
    }

    return AppDataSource;

  } catch (error) {
    logger.error('Failed to initialize database:', error);
    throw new Error(`Database initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Close database connection
 */
export async function closeDatabase(): Promise<void> {
  try {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      logger.info('Database connection closed');
    }
  } catch (error) {
    logger.error('Error closing database connection:', error);
  }
}

/**
 * Get repository for an entity
 */
export function getRepository<T>(entity: new () => T) {
  return AppDataSource.getRepository(entity);
}
