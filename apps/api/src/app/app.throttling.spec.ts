import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'net';

describe('App throttling', () => {
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    Object.assign(process.env, {
      API_PREFIX: 'api',
      API_VERSION: '1',
      API_THROTTLE_TTL: '60000',
      API_THROTTLE_LIMIT: '2'
    });

    // The environment has to be set before the application is loaded.
    const { AppModule } = await import('./app.module');
    const { setupApp } = await import('../core');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = module.createNestApplication();
    setupApp(app);

    await app.listen(0, '127.0.0.1');
    url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterAll(() => app.close());

  it('should wrap throttled requests', async () => {
    const statuses: number[] = [];
    let body: unknown;

    for (let index = 0; index < 3; index++) {
      const response = await fetch(`${url}/api/v1`);

      statuses.push(response.status);
      body = await response.json();
    }

    expect(statuses).toEqual([200, 200, 429]);
    expect(body).toEqual({
      success: false,
      error: { status: 429, code: 'TOO_MANY_REQUESTS', message: 'Too many requests', details: [] },
      result: null
    });
  });
});
