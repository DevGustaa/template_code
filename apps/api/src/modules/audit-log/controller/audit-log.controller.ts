import { Controller, Get, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuditLogService } from '../services/audit-log.service';
import { RequireManager } from '../../auth/infra/require-role.decorator';
import { parsePagination } from '../../../common/pagination/paginate';
import { ListAuditLogQueryDto } from '../dto/list-audit-log-query.dto';

@ApiTags('Audit Log')
@Controller('log')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @ApiOperation({
    summary: 'Listar logs de auditoria',
    description:
      'Cada item já vem com actorName/actorEmail/entityLabel gravados na ' +
      'própria linha (ver audit-log.entity.ts) e appName fixo (este app não ' +
      'é multi-tenant). Campos sensíveis dentro de previousValue/newValue/' +
      'metadata são mascarados.',
  })
  @RequireManager()
  @Get()
  @HttpCode(HttpStatus.OK)
  async listLogs(@Query() query: ListAuditLogQueryDto) {
    const {
      action,
      entityId,
      actorId,
      entityType,
      startDate,
      endDate,
      page,
      limit,
    } = query;

    return this.auditLogService.getLog(
      { action, entityId, actorId, entityType, startDate, endDate },
      parsePagination(page, limit),
    );
  }
}
