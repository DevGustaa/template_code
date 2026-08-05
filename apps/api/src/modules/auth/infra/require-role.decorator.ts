import { applyDecorators, UseGuards } from '@nestjs/common';
import {
  ApiAccess,
  ApiAccessLevel,
} from '../../../common/decorators/api-access-level.decorator';
import { ManagerGuard } from './manager.guard';
import { DevGuard } from './dev.guard';

/** Guard e doc no mesmo decorator — não podem divergir. */
export const RequireManager = () =>
  applyDecorators(UseGuards(ManagerGuard), ApiAccessLevel(ApiAccess.MANAGER));

/** Opcional — ver DevGuard. */
export const RequireDev = () =>
  applyDecorators(UseGuards(DevGuard), ApiAccessLevel(ApiAccess.DEV));
