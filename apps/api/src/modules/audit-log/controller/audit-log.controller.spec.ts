import { AuditLogController } from './audit-log.controller';
import { AuditLogService } from '../services/audit-log.service';
import { ListAuditLogQueryDto } from '../dto/list-audit-log-query.dto';

describe('AuditLogController', () => {
  let controller: AuditLogController;
  let auditLogService: Partial<Record<keyof AuditLogService, jest.Mock>>;

  beforeEach(() => {
    auditLogService = {
      getLog: jest.fn().mockResolvedValue({ data: [], meta: {} }),
    };
    controller = new AuditLogController(
      auditLogService as unknown as AuditLogService,
    );
  });

  it('repassa os filtros e converte page/limit via parsePagination', async () => {
    const query: ListAuditLogQueryDto = {
      action: 'login_succeeded',
      entityId: 'user-1',
      actorId: 'user-1',
      entityType: 'user',
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      page: '2',
      limit: '20',
    };

    await controller.listLogs(query);

    expect(auditLogService.getLog).toHaveBeenCalledWith(
      {
        action: 'login_succeeded',
        entityId: 'user-1',
        actorId: 'user-1',
        entityType: 'user',
        startDate: '2026-01-01',
        endDate: '2026-01-31',
      },
      { page: 2, limit: 20 },
    );
  });

  it('usa os defaults de paginação quando page/limit vêm ausentes', async () => {
    await controller.listLogs({});

    expect(auditLogService.getLog).toHaveBeenCalledWith(
      {
        action: undefined,
        entityId: undefined,
        actorId: undefined,
        entityType: undefined,
        startDate: undefined,
        endDate: undefined,
      },
      { page: 1, limit: 10 },
    );
  });
});
