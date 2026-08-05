import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  let dataSource: Partial<Record<keyof DataSource, jest.Mock>>;

  beforeEach(() => {
    dataSource = { query: jest.fn() };
    controller = new HealthController(dataSource as unknown as DataSource);
  });

  it('retorna status ok quando o banco responde', async () => {
    dataSource.query!.mockResolvedValue([{ '?column?': 1 }]);

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
  });

  it('lança ServiceUnavailableException quando o banco falha', async () => {
    dataSource.query!.mockRejectedValue(new Error('connection refused'));

    await expect(controller.check()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
