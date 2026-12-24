import { getBearing, getDistance, getQibla, KAABA, toQibla } from "./geo.helper";



const rabat = { latitude: 34.0133, longitude: -6.8326 };
const london = { latitude: 51.5074, longitude: -0.1278 };
const newYork = { latitude: 40.7128, longitude: -74.006 };
const jakarta = { latitude: -6.2088, longitude: 106.8456 };

describe("geo helpers", () => {
  describe("getDistance", () => {
    it("should measure along the surface of Earth", () => {
      expect(getDistance(rabat, rabat)).toEqual(0);
      expect(getDistance(london, newYork)).toBeCloseTo(5570, -1);
      expect(getDistance(newYork, london)).toBeCloseTo(getDistance(london, newYork), 6);
    });

    it("should cope with antipodal positions", () => {
      expect(getDistance({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 180 })).toBeCloseTo(20015, 0);
    });
  });

  describe("getBearing", () => {
    it("should give the cardinal directions", () => {
      const origin = { latitude: 0, longitude: 0 };

      expect(getBearing(origin, { latitude: 10, longitude: 0 })).toBeCloseTo(0);
      expect(getBearing(origin, { latitude: 0, longitude: 10 })).toBeCloseTo(90);
      expect(getBearing(origin, { latitude: -10, longitude: 0 })).toBeCloseTo(180);
      expect(getBearing(origin, { latitude: 0, longitude: -10 })).toBeCloseTo(270);
    });
  });

  describe("getQibla", () => {
    it("should match the published directions", () => {
      expect(getQibla(london)).toBeCloseTo(118.99, 1);
      expect(getQibla(newYork)).toBeCloseTo(58.48, 1);
      expect(getQibla(jakarta)).toBeCloseTo(295.15, 1);
    });

    it("should always be within a turn", () => {
      for (let longitude = -180; longitude <= 180; longitude += 15) {
        const direction = getQibla({ latitude: 10, longitude });

        expect(direction).toBeGreaterThanOrEqual(0);
        expect(direction).toBeLessThan(360);
      }

      expect(getQibla(KAABA)).toEqual(0);
    });
  });

  describe("toQibla", () => {
    const coordinates = { latitude: 35.77, longitude: -5.8 };

    it("should round the direction and the distance", () => {
      expect(toQibla(coordinates)).toEqual({ city: null, coordinates, direction: 97.21, distance: 4684 });
    });

    it("should tell which city it is from", () => {
      const city = { id: 14, name: "طنجة", names: { ar: "طنجة", en: "Tangier", es: "Tánger", fr: "Tanger" }, coordinates };

      expect(toQibla(coordinates, city)).toEqual({ ...toQibla(coordinates), city });
    });
  });
});
