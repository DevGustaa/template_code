import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginationParams,
} from '../../../common/pagination/paginate';
import { AuditAction, AuditEntityType } from '../audit-actions';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLogItem } from '../dto/audit-log-item.dto';
import { sanitizeAuditValue } from './sanitize-audit-value';

export interface RegisterAuditLogInput {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityLabel?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

export interface ListAuditLogFilters {
  action?: string;
  entityId?: string;
  actorId?: string;
  entityType?: string;
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);
  private readonly appName: string;

  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepo: Repository<AuditLogEntity>,
    configService: ConfigService,
  ) {
    this.appName = configService.getOrThrow<string>('APP_NAME');
  }

  async getLog(
    filters: ListAuditLogFilters | undefined,
    pagination: PaginationParams,
  ) {
    const qb = this.auditLogRepo.createQueryBuilder('log');

    if (filters?.action) {
      if (!Object.values(AuditAction).includes(filters.action as AuditAction)) {
        throw new BadRequestException(`Ação "${filters.action}" inválida.`);
      }
      qb.andWhere('log.action = :action', { action: filters.action });
    }

    if (filters?.entityId) {
      qb.andWhere('log.entityId = :entityId', { entityId: filters.entityId });
    }

    if (filters?.actorId) {
      qb.andWhere('log.actorId = :actorId', { actorId: filters.actorId });
    }

    if (filters?.entityType) {
      if (
        !Object.values(AuditEntityType).includes(
          filters.entityType as AuditEntityType,
        )
      ) {
        throw new BadRequestException(
          `Tipo de entidade "${filters.entityType}" inválido.`,
        );
      }
      qb.andWhere('log.entityType = :entityType', {
        entityType: filters.entityType,
      });
    }

    if (filters?.startDate) {
      const startDate = new Date(filters.startDate);
      if (Number.isNaN(startDate.getTime())) {
        throw new BadRequestException(
          `Data inicial "${filters.startDate}" inválida.`,
        );
      }
      qb.andWhere('log.createdAt >= :startDate', { startDate });
    }

    if (filters?.endDate) {
      const endDate = new Date(filters.endDate);
      if (Number.isNaN(endDate.getTime())) {
        throw new BadRequestException(
          `Data final "${filters.endDate}" inválida.`,
        );
      }
      endDate.setHours(23, 59, 59, 999);
      qb.andWhere('log.createdAt <= :endDate', { endDate });
    }

    qb.orderBy('log.createdAt', 'DESC')
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(this.enrich(data), total, pagination);
  }

  /**
   * Diferente do Nexus, não há lookup nenhum aqui: actorName e entityLabel
   * já estão na própria linha (gravados em register(), a partir do JWT no
   * momento da ação). Síncrono, sem query — só sanitiza e anexa o appName.
   */
  private enrich(logs: AuditLogEntity[]): AuditLogItem[] {
    return logs.map((log) => ({
      ...log,
      previousValue: sanitizeAuditValue(log.previousValue),
      newValue: sanitizeAuditValue(log.newValue),
      metadata: sanitizeAuditValue(log.metadata),
      appName: this.appName,
    }));
  }

  async register(input: RegisterAuditLogInput, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(AuditLogEntity)
      : this.auditLogRepo;

    const auditLog = repo.create({
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      entityLabel: input.entityLabel ?? null,
      actorId: input.actorId ?? null,
      actorName: input.actorName ?? null,
      actorEmail: input.actorEmail ?? null,
      previousValue: input.previousValue ?? null,
      newValue: input.newValue ?? null,
      metadata: input.metadata ?? null,
      ipAddress: input.ipAddress ?? null,
    });

    await repo.save(auditLog);

    this.logger.log(
      `Audit log registrado: ${input.action} em ${input.entityType}:${input.entityId}`,
    );

    return auditLog;
  }
}
