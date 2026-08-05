import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import type { AuditAction, AuditEntityType } from '../audit-actions';

@Entity('audit_logs')
@Index(['entityType', 'entityId'])
@Index(['actorId'])
@Index(['action'])
// Todo getLog faz ORDER BY created_at DESC — o Nexus não tem este índice.
@Index(['createdAt'])
export class AuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // varchar(64), não enum do Postgres: ALTER TYPE ... ADD VALUE não pode
  // rodar na mesma transação que usa o novo valor (é por isso que o Nexus
  // carrega migrationsTransactionMode: 'each'). Cada app que forkar este
  // template vai adicionar suas próprias ações; com varchar isso é editar
  // audit-actions.ts, não uma migration com dança de shadow type.
  @Column({ type: 'varchar', length: 64 })
  action!: AuditAction;

  @Column({ name: 'entity_type', type: 'varchar', length: 64 })
  entityType!: AuditEntityType;

  // varchar, não uuid: domínios que forkarem o template podem ter PK serial.
  @Column({ name: 'entity_id', type: 'varchar', length: 64 })
  entityId!: string;

  // Desnormalizado no momento da escrita — não há tabela local de entidades
  // para resolver um label a partir do id na leitura (ver actorName abaixo).
  @Column({
    name: 'entity_label',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  entityLabel!: string | null;

  // Quem executou a ação (null = sistema/job automático).
  @Column({ name: 'actor_id', type: 'varchar', length: 64, nullable: true })
  actorId!: string | null;

  // Desnormalizado a partir do JWT no momento da ação — este app não tem
  // tabela de usuários para um enrich() resolver actorId -> nome depois.
  // Isso não é gambiarra: é a semântica correta de auditoria (o jeito do
  // Nexus mostra o nome ATUAL, então renomear um usuário reescreve o
  // passado). Efeito colateral bom: leitura vira síncrona, sem query extra.
  @Column({ name: 'actor_name', type: 'varchar', length: 255, nullable: true })
  actorName!: string | null;

  // Nem todo usuário do Nexus tem e-mail (CPF é a credencial garantida) —
  // nullable de propósito, nunca inferido incorretamente de um CPF.
  @Column({ name: 'actor_email', type: 'varchar', length: 255, nullable: true })
  actorEmail!: string | null;

  @Column({ name: 'previous_value', type: 'jsonb', nullable: true })
  previousValue!: Record<string, unknown> | null;

  @Column({ name: 'new_value', type: 'jsonb', nullable: true })
  newValue!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ name: 'ip_address', type: 'varchar', nullable: true })
  ipAddress!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
