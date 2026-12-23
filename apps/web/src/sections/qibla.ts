import { api, RequestError } from "../api";
import { find, nameOf, number, showFailure, t } from "../dom";
import { preferences } from "../preferences";
import { createSection } from "./section";



/**
 * @description
 * Shows or hides the compass, which would otherwise point to the north by default.
 *
 * @param visible Whether to show it.
 */
function showCompass(visible: boolean): void {
  // SVG elements have no `hidden` property.
  find("compass").toggleAttribute("hidden", !visible);
}

/**
 * @description
 * The direction of the Qibla.
 */
export const qibla = createSection(
  async () => api.qibla(preferences.city),
  ({ city, direction, distance }) => {
    find("qibla-text").textContent = t("qiblaText", {
      city: city ? nameOf(city.names) : "",
      degrees: number(direction),
      distance: number(distance),
    });
    showCompass(true);
    document.getElementById("needle")?.setAttribute("transform", `rotate(${direction} 200 200)`);
  },
  (error, retry) => {
    showCompass(false);

    if (error instanceof RequestError && error.status === 404) {
      find("qibla-text").textContent = t("qiblaMissing");
    }
    else {
      showFailure(find("qibla-text"), retry);
    }
  },
);
