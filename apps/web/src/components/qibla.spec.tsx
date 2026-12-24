import { setPreferences } from "../preferences";
import { FakeApi, find, mount, read, settle } from "../testing";
import { Qibla } from "./qibla";



describe("qibla", () => {
  let api: FakeApi;

  beforeEach(async () => {
    api = new FakeApi().install();
    await mount(() => <Qibla />);
  });

  it("should tell the direction from the city, and point to it", async () => {
    expect(read("#qibla-text")).toEqual(["97.2° clockwise from the true north in Tangier, 4,684 km away from the Kaaba."]);
    expect(find("#needle").style.getPropertyValue("--direction")).toEqual("97.21deg");

    setPreferences({ city: 1 });
    await settle();
    expect(read("#qibla-text")[0]).toContain("in Rabat");
  });

  it("should tell when it is not known", async () => {
    setPreferences({ city: 9999 });
    await settle();

    expect(read("#qibla .failure")).toEqual(["The direction is not known for this city."]);
  });

  it("should not mind that the API did not tell which city it is", async () => {
    api.on("qibla", () => ({ city: null, coordinates: { latitude: 34, longitude: -6.8 }, direction: 90, distance: 4_800 }));
    setPreferences({ city: 1 });
    await settle();

    expect(read("#qibla-text")).toEqual(["90° clockwise from the true north in , 4,800 km away from the Kaaba."]);
  });
});
