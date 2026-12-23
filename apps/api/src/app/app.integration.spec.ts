import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import axios, { AxiosError, AxiosResponse } from 'axios';
import { AddressInfo } from 'net';

import { NOW, buildMonthSource, hijriSource } from '../testing';

describe('App', () => {
  let app: INestApplication;
  let url: string;

  const request = async (path: string) => {
    const response = await fetch(`${url}${path}`);

    return { status: response.status, type: response.headers.get('content-type'), body: await response.text() };
  };

  const json = async (path: string) => {
    const response = await request(path);

    return { status: response.status, body: JSON.parse(response.body) };
  };

  beforeAll(async () => {
    Object.assign(process.env, {
      API_PREFIX: 'api',
      API_VERSION: '1',
      API_DOCS_PATH: 'docs',
      API_THROTTLE_TTL: '60000',
      API_THROTTLE_LIMIT: '5'
    });

    jest.spyOn(Date, 'now').mockReturnValue(NOW);

    // Stands for the website of the Ministry of Habous.
    jest.spyOn(axios, 'get').mockImplementation(async (target: string) => {
      if (target.endsWith('/data/hijri.js')) {
        return { data: hijriSource };
      }

      if (target.endsWith('/data/horaires-2026-12.js')) {
        return { data: buildMonthSource() };
      }

      throw new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, { status: 404 } as AxiosResponse);
    });

    // The environment has to be set before the application is loaded.
    const { AppModule } = await import('./app.module');
    const { setupApp } = await import('../core');
    const { ThrottlerGuard } = await import('@nestjs/throttler');

    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    setupApp(app);

    await app.listen(0, '127.0.0.1');
    url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  describe('response wrapper', () => {
    it('should wrap results', async () => {
      const { status, body } = await json('/api/v1');

      expect(status).toEqual(200);
      expect(Object.keys(body)).toEqual(['success', 'error', 'result']);
      expect(body.success).toBe(true);
      expect(body.error).toBeNull();
      expect(body.result.name).toEqual('The Second Pillar');
      expect(body.result.version).toEqual('1');
    });

    it('should wrap validation errors', async () => {
      const { status, body } = await json('/api/v1/date?date=tomorrow');

      expect(status).toEqual(400);
      expect(body).toEqual({
        success: false,
        error: {
          status: 400,
          code: 'BAD_REQUEST',
          message: 'Validation failed',
          details: ['date must be formatted as YYYY-MM-DD']
        },
        result: null
      });
    });

    it('should wrap routes that do not exist', async () => {
      const { status, body } = await json('/api/v1/qiblah');

      expect(status).toEqual(404);
      expect(body.success).toBe(false);
      expect(body.error.code).toEqual('NOT_FOUND');
      expect(body.result).toBeNull();
    });

    it('should version the routes', async () => {
      expect((await json('/api/v2/date')).status).toEqual(404);
      expect((await json('/api/date')).status).toEqual(404);
    });
  });

  describe('date', () => {
    it('should get the current date', async () => {
      const { status, body } = await json('/api/v1/date');

      expect(status).toEqual(200);
      expect(body.result.gregorian.date).toEqual('2026-12-23');
      expect(body.result.hijri.date).toEqual('1448-07-13');
      expect(body.result.hijri.month.name.ar).toEqual('رجب');
      expect(body.result.estimated).toBe(false);
    });

    it('should get a target date', async () => {
      expect((await json('/api/v1/date?date=2026-11-11')).body.result.hijri.date).toEqual('1448-06-01');
    });

    it('should convert dates both ways', async () => {
      expect((await json('/api/v1/date/convert?date=2026-12-23')).body.result.hijri.date).toEqual('1448-07-13');
      expect((await json('/api/v1/date/convert?date=1448-07-13&from=hijri')).body.result.gregorian.date).toEqual('2026-12-23');
    });

    it('should reject conversions that are not valid', async () => {
      expect((await json('/api/v1/date/convert')).status).toEqual(400);
      expect((await json('/api/v1/date/convert?date=1448-07-13&from=julian')).status).toEqual(400);
      expect((await json('/api/v1/date/convert?date=1448-06-31&from=hijri')).body.error.message).toEqual('1448-06-31 is not a Hijri date');
    });

    it('should list the notable dates', async () => {
      const { status, body } = await json('/api/v1/date/events?year=1448');

      expect(status).toEqual(200);
      expect(body.result.map(event => event.id)).toContain('eid-al-fitr');
      expect((await json('/api/v1/date/events?year=1')).status).toEqual(400);
    });
  });

  describe('calendar', () => {
    it('should get the current month', async () => {
      const { status, body } = await json('/api/v1/calendar');

      expect(status).toEqual(200);
      expect(body.result.year).toEqual(1448);
      expect(body.result.month.number).toEqual(7);
      expect(body.result.days.length).toEqual(body.result.length);
    });

    it('should get a year and a month', async () => {
      expect((await json('/api/v1/calendar/1448')).body.result.months.length).toEqual(12);
      expect((await json('/api/v1/calendar/1448/6')).body.result.start).toEqual('2026-11-11');
    });

    it('should reject years and months that are not valid', async () => {
      expect((await json('/api/v1/calendar/1448/13')).status).toEqual(400);
      expect((await json('/api/v1/calendar/first')).status).toEqual(400);
      expect((await json('/api/v1/calendar/2026')).status).toEqual(400);
    });
  });

  describe('timings', () => {
    it('should get the prayer times of a day', async () => {
      const { status, body } = await json('/api/v1/timings?city=94&date=2026-12-05');

      expect(status).toEqual(200);
      expect(body.result.city).toEqual({ id: 94, name: 'تاهلة' });
      expect(body.result.timezone).toEqual('GMT');
      expect(body.result.date.gregorian.date).toEqual('2026-12-05');
      expect(body.result.sunrise).toEqual('07:05');
      expect(body.result.prayers).toEqual({ fajr: '06:05', dhuhr: '12:05', asr: '15:05', maghrib: '17:05', isha: '19:05' });
    });

    it('should get the prayer times of a month', async () => {
      const { status, body } = await json('/api/v1/timings/month');

      expect(status).toEqual(200);
      expect(body.result.city.id).toEqual(1);
      expect(body.result.days.length).toEqual(31);
    });

    it('should list the cities', async () => {
      expect((await json('/api/v1/timings/cities')).body.result).toEqual([
        { id: 1, name: 'الرباط' },
        { id: 94, name: 'تاهلة' }
      ]);
    });

    it('should report what does not exist or is not published', async () => {
      expect((await json('/api/v1/timings?city=999')).body.error.message).toEqual('City 999 does not exist');
      expect((await json('/api/v1/timings?date=2027-02-01')).status).toEqual(404);
      expect((await json('/api/v1/timings/month?year=2027&month=2')).status).toEqual(404);
    });

    it('should reject queries that are not valid', async () => {
      expect((await json('/api/v1/timings?city=rabat')).status).toEqual(400);
      expect((await json('/api/v1/timings/month?month=13')).status).toEqual(400);
    });
  });

  describe('documentation', () => {
    it('should serve the OpenAPI document as is', async () => {
      const { status, body } = await json('/api/docs/openapi.json');

      expect(status).toEqual(200);
      expect(body.openapi).toMatch(/^3\./);
      expect(body.info.title).toEqual('The Second Pillar');
      expect(Object.keys(body.paths)).toEqual([
        '/api/v1',
        '/api/v1/date',
        '/api/v1/date/convert',
        '/api/v1/date/events',
        '/api/v1/calendar',
        '/api/v1/calendar/{year}',
        '/api/v1/calendar/{year}/{month}',
        '/api/v1/timings',
        '/api/v1/timings/month',
        '/api/v1/timings/cities'
      ]);
    });

    it('should document the response wrapper', async () => {
      const { body } = await json('/api/docs/openapi.json');
      const success = body.paths['/api/v1/date'].get.responses['200'].content['application/json'].schema;
      const failure = body.paths['/api/v1/date'].get.responses['400'].content['application/json'].schema;

      expect(Object.keys(success.properties)).toEqual(['success', 'error', 'result']);
      expect(success.properties.result).toEqual({ $ref: '#/components/schemas/Tarikh' });
      expect(failure).toEqual({ $ref: '#/components/schemas/Failure' });
      expect(Object.keys(body.components.schemas)).toEqual(expect.arrayContaining(['Tarikh', 'CalendarMonth', 'TimingTable', 'Error']));
    });

    it('should serve the Scalar API reference', async () => {
      const { status, type, body } = await request('/api/docs');

      expect(status).toEqual(200);
      expect(type).toContain('text/html');
      expect(body).toContain('<title>The Second Pillar — API reference</title>');
      expect(body).toContain('https://cdn.jsdelivr.net/npm/@scalar/api-reference@1');
      expect(body).toContain('Scalar.createApiReference(\'#app\', {"url":"/api/docs/openapi.json"');
    });
  });
});
