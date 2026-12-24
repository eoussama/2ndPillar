import { api } from "../api";
import { preferences } from "../preferences";
import { createQuery } from "../state/query";
import { nameOf, number, t } from "../text";
import { Compass } from "./compass";
import { Loaded, Section } from "./ui";



/**
 * @description
 * The direction of the Qibla.
 *
 * @returns The part of the page.
 */
export function Qibla() {
  const qibla = createQuery(() => preferences().city, async city => api.qibla(city));

  return (
    <Section id="qibla" title={t("qibla")}>
      <Loaded query={qibla} missing={t("qiblaMissing")}>
        {data => (
          <div class="columns compass-columns">
            <div>
              <p id="qibla-text" class="lead">
                {t("qiblaText", {
                  city: nameOf(data().city?.names ?? { ar: "", en: "", es: "", fr: "" }),
                  degrees: number(data().direction),
                  distance: number(data().distance),
                })}
              </p>
              <p class="note">{t("qiblaNote")}</p>
            </div>
            <Compass direction={data().direction} />
          </div>
        )}
      </Loaded>
    </Section>
  );
}
