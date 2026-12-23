import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Calendar, toEpochDay } from '@eoussama/core';

import { DateService } from './date.service';
import { HabousService } from '../habous';
import { NOW, calendar } from '../../testing';

describe('DateService', () => {
  let service: DateService;
  let env: Record<string, string>;

  beforeEach(() => {
    env = {};
    jest.spyOn(Date, 'now').mockReturnValue(NOW);

    service = new DateService(
      { get: (key: string) => env[key] } as ConfigService,
      { getCalendar: async () => calendar } as HabousService
    );
  });

  afterEach(() => jest.restoreAllMocks());

  describe('getToday', () => {
    it('should get the current date in Morocco', () => {
      expect(service.getToday()).toEqual(toEpochDay(2026, 12, 23));
    });

    it('should follow the configured offset', () => {
      env = { API_UTC_OFFSET: '840' };

      expect(service.getToday()).toEqual(toEpochDay(2026, 12, 24));
    });
  });

  describe('getDate', () => {
    it('should get the current date', async () => {
      const tarikh = await service.getDate();

      expect(tarikh.gregorian.date).toEqual('2026-12-23');
      expect(tarikh.hijri.date).toEqual('1448-07-13');
      expect(tarikh.estimated).toBe(false);
    });

    it('should get a target date', async () => {
      const tarikh = await service.getDate('2026-11-11');

      expect(tarikh.gregorian.date).toEqual('2026-11-11');
      expect(tarikh.hijri.date).toEqual('1448-06-01');
    });

    it('should flag calculated dates', async () => {
      expect((await service.getDate('2024-07-07')).estimated).toBe(true);
    });

    it('should reject dates that do not exist', async () => {
      await expect(service.getDate('2026-02-30')).rejects.toThrow(BadRequestException);
    });

    it('should reject dates that are out of range', async () => {
      await expect(service.getDate('1800-01-01')).rejects.toThrow('Only Hijri years 1318 to 1500 are supported');
      await expect(service.getDate('2200-01-01')).rejects.toThrow(BadRequestException);
    });
  });

  describe('convert', () => {
    it('should convert Gregorian dates by default', async () => {
      expect((await service.convert('2026-12-23')).hijri.date).toEqual('1448-07-13');
      expect((await service.convert('2026-12-23', Calendar.Gregorian)).hijri.date).toEqual('1448-07-13');
    });

    it('should convert Hijri dates', async () => {
      const tarikh = await service.convert('1448-07-13', Calendar.Hijri);

      expect(tarikh.gregorian.date).toEqual('2026-12-23');
      expect(tarikh.hijri.date).toEqual('1448-07-13');
    });

    it('should reject Hijri dates that do not exist', async () => {
      await expect(service.convert('1448-06-31', Calendar.Hijri)).rejects.toThrow('1448-06-31 is not a Hijri date');
      await expect(service.convert('1448-13-01', Calendar.Hijri)).rejects.toThrow(BadRequestException);
    });

    it('should reject Hijri dates that are out of range', async () => {
      await expect(service.convert('1200-01-01', Calendar.Hijri)).rejects.toThrow('Only Hijri years 1318 to 1500 are supported');
      await expect(service.convert('1501-01-01', Calendar.Hijri)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getEvents', () => {
    it('should list the notable dates of the current year', async () => {
      const events = await service.getEvents();

      expect(events.length).toEqual(10);
      expect(events.every(event => event.date.hijri.year === 1448)).toBe(true);
      expect(events.find(event => event.id === 'isra-miraj').daysLeft).toEqual(14);
    });

    it('should list the notable dates of a target year', async () => {
      const events = await service.getEvents(1449);

      expect(events.every(event => event.date.hijri.year === 1449)).toBe(true);
      expect(events.every(event => event.daysLeft > 0)).toBe(true);
    });
  });
});
