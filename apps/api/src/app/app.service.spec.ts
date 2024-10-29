import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { AppService } from './app.service';

describe('AppService', () => {
  let service: AppService;

  beforeAll(async () => {
    const app = await Test.createTestingModule({
      providers: [AppService, ConfigService],
    }).compile();

    service = app.get<AppService>(AppService);
  });

  describe('index', () => {
    it('should return the correct', () => {
      const index = service.index();

      expect(Object.keys(index).length).toEqual(4);
      expect(index.name).toEqual('The Second Pillar');
      expect(index.description).toEqual('إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا');
    });
  });
});