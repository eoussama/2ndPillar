import { setPreferences } from "../preferences";
import { find, mount, settle } from "../testing";
import { Elsewhere } from "./elsewhere";



describe("elsewhere", () => {
  it("should link to the screen of a mosque, for the city and in the language of the page", async () => {
    const link = () => find<HTMLAnchorElement>("#screen-open").href;

    await mount(() => <Elsewhere />);
    expect(link()).toEqual("https://2ndpillar.example.com/?view=screen&city=14&lang=en");

    setPreferences({ city: 58, lang: "ary" });
    await settle();
    expect(link()).toEqual("https://2ndpillar.example.com/?view=screen&city=58&lang=ary");
  });
});
