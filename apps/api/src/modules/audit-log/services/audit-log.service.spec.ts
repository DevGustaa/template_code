import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntityManager, ObjectLiteral, Repository } from 'typeorm';
import { AuditLogService } from './audit-log.service';
import { AuditAction, AuditEntityType } from '../audit-actions';
import { AuditLogEntity } from '../entities/audit-log.entity';

type MockRepo<T extends ObjectLiteral> = Partial<
  Record<keyof Repository<T>, jest.Mock>
>;

const createMockRepo = <T extends ObjectLiteral>(): MockRepo<T> => ({
  create: jest.fn(),
  save: jest.fn(),
  createQueryBuilder: jest.fn(),
});

const createMockQueryBuilder = () => ({
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn(),
});

describe('AuditLogService', () => {
  let service: AuditLogService;
  let auditLogRepo: MockRepo<AuditLogEntity>;

  beforeEach(async () => {
    auditLogRepo = createMockRepo<AuditLogEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogService,
        { provide: getRepositoryToken(AuditLogEntity), useValue: auditLogRepo },
        {
          provide: ConfigService,
          useValue: { getOrThrow: jest.fn().mockReturnValue('template_code') },
        },
      ],
    }).compile();

    service = module.get<AuditLogService>(AuditLogService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('getLog', () => {
    it('retorna a lista paginada com appName fixo (config), sem lookup', async () => {
      const expected = [
        {
          id: 'log-1',
          action: AuditAction.LOGIN_SUCCEEDED,
          actorName: 'Fulano',
          entityLabel: 'Fulano',
          previousValue: null,
          newValue: null,
          metadata: null,
        },
      ];
      const qb = createMockQueryBuilder();
      qb.getManyAndCount.mockResolvedValue([expected, 1]);
      auditLogRepo.createQueryBuilder!.mockReturnValue(qb);

      const result = await service.getLog(undefined, { page: 1, limit: 10 });

      expect(auditLogRepo.createQueryBuilder).toHaveBeenCalledWith('log');
      expect(qb.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual({
        data: [{ ...expected[0], appName: 'template_code' }],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });
    });

    it('aplica os filtros de action, entityId, actorId e entityType', async () => {
      const qb = createMockQueryBuilder();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      auditLogRepo.createQueryBuilder!.mockReturnValue(qb);

      await service.getLog(
        {
          action: AuditAction.LOGIN_SUCCEEDED,
          entityId: 'user-1',
          actorId: 'user-1',
          entityType: AuditEntityType.USER,
        },
        { page: 1, limit: 10 },
      );

      expect(qb.andWhere).toHaveBeenCalledWith('log.action = :action', {
        action: AuditAction.LOGIN_SUCCEEDED,
      });
      expect(qb.andWhere).toHaveBeenCalledWith('log.entityId = :entityId', {
        entityId: 'user-1',
      });
      expect(qb.andWhere).toHaveBeenCalledWith('log.actorId = :actorId', {
        actorId: 'user-1',
      });
      expect(qb.andWhere).toHaveBeenCalledWith('log.entityType = :entityType', {
        entityType: AuditEntityType.USER,
      });
    });

    it('aplica os filtros de startDate e endDate', async () => {
      const qb = createMockQueryBuilder();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      auditLogRepo.createQueryBuilder!.mockReturnValue(qb);

      await service.getLog(
        { startDate: '2026-01-01', endDate: '2026-01-31' },
        { page: 1, limit: 10 },
      );

      expect(qb.andWhere).toHaveBeenCalledWith('log.createdAt >= :startDate', {
        startDate: new Date('2026-01-01'),
      });
      expect(qb.andWhere).toHaveBeenCalledWith(
        'log.createdAt <= :endDate',
        expect.objectContaining({ endDate: expect.any(Date) as unknown }),
      );
    });

    it('lança BadRequestException quando a ação é inválida', async () => {
      await expect(
        service.getLog({ action: 'acao_invalida' }, { page: 1, limit: 10 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('lança BadRequestException quando o tipo de entidade é inválido', async () => {
      await expect(
        service.getLog({ entityType: 'tipo_invalido' }, { page: 1, limit: 10 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('lança BadRequestException quando startDate é inválida', async () => {
      await expect(
        service.getLog({ startDate: 'data-invalida' }, { page: 1, limit: 10 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('lança BadRequestException quando endDate é inválida', async () => {
      await expect(
        service.getLog({ endDate: 'data-invalida' }, { page: 1, limit: 10 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('mascara campos sensíveis dentro de previousValue/newValue/metadata', async () => {
      const qb = createMockQueryBuilder();
      qb.getManyAndCount.mockResolvedValue([
        [
          {
            id: 'log-1',
            previousValue: { passwordHash: 'x' },
            newValue: { passwordHash: 'y' },
            metadata: { token: 'z' },
          },
        ],
        1,
      ]);
      auditLogRepo.createQueryBuilder!.mockReturnValue(qb);

      const result = await service.getLog(undefined, { page: 1, limit: 10 });

      expect(result.data[0].previousValue).toEqual({
        passwordHash: '[oculto]',
      });
      expect(result.data[0].newValue).toEqual({ passwordHash: '[oculto]' });
      expect(result.data[0].metadata).toEqual({ token: '[oculto]' });
    });
  });

  describe('register', () => {
    const input = {
      action: AuditAction.LOGIN_SUCCEEDED,
      entityType: AuditEntityType.USER,
      entityId: 'user-1',
      entityLabel: 'Fulano',
      actorId: 'user-1',
      actorName: 'Fulano',
      actorEmail: 'fulano@hgf.com',
      ipAddress: '127.0.0.1',
    };

    it('cria e salva o audit log usando o repositório padrão', async () => {
      const created = { id: 'log-1', ...input };
      auditLogRepo.create!.mockReturnValue(created);
      auditLogRepo.save!.mockResolvedValue(created);

      const result = await service.register(input);

      expect(auditLogRepo.create).toHaveBeenCalledWith({
        ...input,
        previousValue: null,
        newValue: null,
        metadata: null,
      });
      expect(auditLogRepo.save).toHaveBeenCalledWith(created);
      expect(result).toBe(created);
    });

    it('preenche os campos opcionais com null quando não informados', async () => {
      const minimalInput = {
        action: AuditAction.LOGIN_SUCCEEDED,
        entityType: AuditEntityType.USER,
        entityId: 'user-1',
      };
      const created = { id: 'log-1' };
      auditLogRepo.create!.mockReturnValue(created);
      auditLogRepo.save!.mockResolvedValue(created);

      await service.register(minimalInput);

      expect(auditLogRepo.create).toHaveBeenCalledWith({
        action: AuditAction.LOGIN_SUCCEEDED,
        entityType: AuditEntityType.USER,
        entityId: 'user-1',
        entityLabel: null,
        actorId: null,
        actorName: null,
        actorEmail: null,
        previousValue: null,
        newValue: null,
        metadata: null,
        ipAddress: null,
      });
    });

    it('usa o repositório do manager quando informado (transação)', async () => {
      const created = { id: 'log-1', ...input };
      const managerRepo: MockRepo<AuditLogEntity> = {
        create: jest.fn().mockReturnValue(created),
        save: jest.fn().mockResolvedValue(created),
      };
      const getRepository = jest.fn().mockReturnValue(managerRepo);
      const manager = { getRepository } as unknown as EntityManager;

      const result = await service.register(input, manager);

      expect(getRepository).toHaveBeenCalledWith(AuditLogEntity);
      expect(managerRepo.save).toHaveBeenCalledWith(created);
      expect(auditLogRepo.create).not.toHaveBeenCalled();
      expect(auditLogRepo.save).not.toHaveBeenCalled();
      expect(result).toBe(created);
    });
  });
});
