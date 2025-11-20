/**
 * Memory Model
 * Stores general memories and notes
 */

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

export type MemoryType = 'note' | 'fact' | 'decision' | 'task' | 'conversation' | 'document';

@Entity('memories')
export class Memory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'varchar', length: 100 })
  @Index()
  type!: MemoryType;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Index()
  chatId?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Index()
  userId?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userName?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Index()
  pineconeId?: string;

  @Column({ type: 'jsonb', nullable: true })
  embedding?: number[];

  @Column({ type: 'jsonb', nullable: true })
  tags?: string[];

  @Column({ type: 'int', default: 0 })
  accessCount!: number;

  @Column({ type: 'timestamp', nullable: true })
  lastAccessedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  @Index()
  timestamp!: Date;
}
