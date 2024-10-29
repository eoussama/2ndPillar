import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { AppService } from './app.service';
import { AppController } from './app.controller';

describe('AppController', () => {
  let app: TestingModule;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService, ConfigService],
    }).compile();
  });

  describe('getData', () => {
    it('should return the correct data', () => {
      const appController = app.get<AppController>(AppController);

      return appController.index().then(result => {
        expect(Object.keys(result).length).toEqual(4);
        expect(result.name).toEqual('The Second Pillar');
        expect(result.description).toEqual('إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا');
      });
    });
  });
});
