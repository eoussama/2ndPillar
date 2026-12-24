import type { TCity } from "@2ndpillar/core";
import type { TimingsService } from "../timings";
import { toQibla } from "@2ndpillar/core";
import { NotFoundException } from "@nestjs/common";
import { QiblaService } from "./qibla.service";



describe("qiblaService", () => {
  const names = { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" };
  const city: TCity = { id: 14, name: "طنجة", names, coordinates: { latitude: 35.77, longitude: -5.8 } };
  const getCity = jest.fn(async (id: number) => id === 14 ? city : { ...city, id, coordinates: null });
  const service = new QiblaService({ getCity } as unknown as TimingsService);

  it("should start from the coordinates of a city", async () => {
    expect(await service.getFromCity(14)).toEqual(toQibla({ latitude: 35.77, longitude: -5.8 }, city));
  });

  it("should report a city whose coordinates are not known", async () => {
    await expect(service.getFromCity(9999)).rejects.toThrow(new NotFoundException("The coordinates of city 9999 are not known"));
  });
});
