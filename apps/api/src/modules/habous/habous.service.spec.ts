import { BadGatewayException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError, AxiosResponse } from 'axios';

import { HabousService } from './habous.service';
import { NOW, anchors, buildMonth, buildMonthSource, hijriSource } from '../../testing';

const notFound = () => new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, { status: 404 } as AxiosResponse);

describe('HabousService', () => {
  let service: HabousService;
  let get: jest.SpyInstance;
  let now: jest.SpyInstance;
  let env: Record<string, string>;

  beforeEach(() => {
    env = {};
    service = new HabousService({ get: (key: string) => env[key] } as ConfigService);
    get = jest.spyOn(axios, 'get');
    now = jest.spyOn(Date, 'now').mockReturnValue(NOW);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => jest.restoreAllMocks());

  describe('getMonth', () => {
    it('should load and parse a month', async () => {
      get.mockResolvedValue({ data: buildMonthSource() });

      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
      expect(get).toHaveBeenCalledWith('https://www.habous.gov.ma/data/horaires-2026-12.js', expect.objectContaining({ timeout: 10000 }));
    });

    it('should follow the configuration', async () => {
      env = { HABOUS_URL: 'http://localhost:8099/', HABOUS_TIMEOUT: '500' };
      get.mockResolvedValue({ data: buildMonthSource() });

      await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledWith('http://localhost:8099/data/horaires-2026-12.js', expect.objectContaining({ timeout: 500 }));
    });

    it('should load a month once', async () => {
      get.mockResolvedValue({ data: buildMonthSource() });

      const [first, second] = await Promise.all([service.getMonth(2026, 12), service.getMonth(2026, 12)]);
      const third = await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledTimes(1);
      expect(second).toBe(first);
      expect(third).toBe(first);
    });

    it('should load a month again once it expires', async () => {
      get.mockResolvedValue({ data: buildMonthSource() });

      await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 3600000);
      await service.getMonth(2026, 12);

      expect(get).toHaveBeenCalledTimes(2);
    });

    it('should keep serving an expired month when it cannot be loaded again', async () => {
      get.mockResolvedValueOnce({ data: buildMonthSource() }).mockRejectedValue(new Error('timeout'));

      const first = await service.getMonth(2026, 12);
      now.mockReturnValue(NOW + 3600000);

      expect(await service.getMonth(2026, 12)).toBe(first);
      expect(await service.getMonth(2026, 12)).toBe(first);
      expect(get).toHaveBeenCalledTimes(2);
    });

    it('should report a month that is not published', async () => {
      get.mockRejectedValue(notFound());

      await expect(service.getMonth(2027, 3)).rejects.toThrow(NotFoundException);
      await expect(service.getMonth(2027, 3)).rejects.toThrow(NotFoundException);
      expect(get).toHaveBeenCalledTimes(1);

      now.mockReturnValue(NOW + 30000);
      await expect(service.getMonth(2027, 3)).rejects.toThrow(NotFoundException);
      expect(get).toHaveBeenCalledTimes(2);
    });

    it('should report a month that cannot be loaded, and try again later', async () => {
      get.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({ data: buildMonthSource() });

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
      expect(get).toHaveBeenCalledTimes(1);

      now.mockReturnValue(NOW + 30000);
      expect(await service.getMonth(2026, 12)).toEqual(buildMonth());
    });

    it('should report a month that cannot be parsed', async () => {
      get.mockResolvedValue({ data: '<html>Just a moment...</html>' });

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
    });

    it('should report a month that is not the requested one', async () => {
      get.mockResolvedValue({ data: buildMonthSource(2026, 11) });

      await expect(service.getMonth(2026, 12)).rejects.toThrow(BadGatewayException);
    });
  });

  describe('getAnchors', () => {
    it('should load and parse the announced month starts', async () => {
      get.mockResolvedValue({ data: hijriSource });

      expect(await service.getAnchors()).toEqual(anchors);
      expect(get).toHaveBeenCalledWith('https://www.habous.gov.ma/data/hijri.js', expect.anything());
    });

    it('should have none when they cannot be loaded, and try again later', async () => {
      get.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({ data: hijriSource });

      expect(await service.getAnchors()).toEqual([]);
      expect(await service.getAnchors()).toEqual([]);
      expect(get).toHaveBeenCalledTimes(1);

      now.mockReturnValue(NOW + 30000);
      expect(await service.getAnchors()).toEqual(anchors);
    });

    it('should keep the ones it has when they cannot be parsed anymore', async () => {
      get.mockResolvedValueOnce({ data: hijriSource }).mockResolvedValue({ data: '<html>Just a moment...</html>' });

      await service.getAnchors();
      now.mockReturnValue(NOW + 3600000);

      expect(await service.getAnchors()).toEqual(anchors);
    });

    it('should have none when they are not published', async () => {
      get.mockRejectedValue(notFound());

      expect(await service.getAnchors()).toEqual([]);
    });
  });

  describe('getCalendar', () => {
    it('should build the calendar from the announced month starts', async () => {
      get.mockResolvedValue({ data: hijriSource });

      const calendar = await service.getCalendar();

      expect(calendar.isEstimated(1448, 6)).toBe(false);
      expect(calendar.toHijri(Math.floor(NOW / 86400000))).toEqual({ year: 1448, month: 7, day: 13, estimated: false });
    });

    it('should reuse the calendar until the month starts change', async () => {
      get.mockResolvedValue({ data: hijriSource });

      const first = await service.getCalendar();
      expect(await service.getCalendar()).toBe(first);

      now.mockReturnValue(NOW + 3600000);
      expect(await service.getCalendar()).not.toBe(first);
    });

    it('should fall back to a calculated calendar', async () => {
      get.mockRejectedValue(new Error('timeout'));

      const calendar = await service.getCalendar();

      expect(calendar.isEstimated(1448, 6)).toBe(true);
    });
  });
});
