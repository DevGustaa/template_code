import 'reflect-metadata';
import { RequireDev, RequireManager } from './require-role.decorator';

const API_OPERATION_KEY = 'swagger/apiOperation';

class Dummy {
  @RequireManager()
  managerRoute() {}

  @RequireDev()
  devRoute() {}
}

describe('RequireManager / RequireDev', () => {
  it('RequireManager documenta o nível MANAGER', () => {
    const target = Object.getOwnPropertyDescriptor(
      Dummy.prototype,
      'managerRoute',
    )!.value as object;
    const metadata = Reflect.getMetadata(API_OPERATION_KEY, target) as {
      description?: string;
    };
    expect(metadata.description).toContain('Gestor');
  });

  it('RequireDev documenta o nível DEV', () => {
    const target = Object.getOwnPropertyDescriptor(Dummy.prototype, 'devRoute')!
      .value as object;
    const metadata = Reflect.getMetadata(API_OPERATION_KEY, target) as {
      description?: string;
    };
    expect(metadata.description).toContain('Dev');
  });
});
