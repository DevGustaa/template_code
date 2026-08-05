import {
  IsIn,
  IsISO8601,
  IsNumberString,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AuditAction, AuditEntityType } from '../audit-actions';

/**
 * Contrato de query idêntico ao do Nexus (mesmos nomes de campo) — a tela
 * de log do front é portável entre todos os apps que nascerem deste
 * template.
 */
export class ListAuditLogQueryDto {
  @ApiPropertyOptional({ enum: Object.values(AuditAction) })
  @IsOptional()
  @IsIn(Object.values(AuditAction))
  action?: AuditAction;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ enum: Object.values(AuditEntityType) })
  @IsOptional()
  @IsIn(Object.values(AuditEntityType))
  entityType?: AuditEntityType;

  @ApiPropertyOptional({ description: 'ISO 8601' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'ISO 8601' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Padrão: 1' })
  @IsOptional()
  @IsNumberString()
  page?: string;

  @ApiPropertyOptional({ description: 'Padrão: 10, máx: 100' })
  @IsOptional()
  @IsNumberString()
  limit?: string;
}
