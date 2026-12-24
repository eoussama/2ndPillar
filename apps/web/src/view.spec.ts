import { visit } from "./testing";
import { getView } from "./view";



describe("view", () => {
  it.each([
    ["/", undefined],
    ["/?view=screen&city=14", "screen"],
    ["/?city=14&view=screen#month", "screen"],
    ["/?view=widget&theme=dark", "widget"],
    ["/?view=", undefined],
    ["/?view=Screen", undefined],
    ["/?view=constructor", undefined],
  ])("should be the one %s asks for", (address, view) => {
    visit(address);
    expect(getView()).toEqual(view);
  });
});
