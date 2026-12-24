import { Test } from "@nestjs/testing";

import { AppService } from "./app.service";



describe("appService", () => {
  let service: AppService;

  beforeAll(async () => {
    const app = await Test.createTestingModule({
      providers: [AppService],
    }).compile();

    service = app.get<AppService>(AppService);
  });

  describe("index", () => {
    it("should return the correct", () => {
      const index = service.index();

      expect(Object.keys(index).length).toEqual(4);
      expect(index.name).toEqual("The Second Pillar");
      expect(index.home).toEqual("https://github.com/eoussama/2ndPillar");
      expect(index.description).toEqual("إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا");
    });
  });
});
