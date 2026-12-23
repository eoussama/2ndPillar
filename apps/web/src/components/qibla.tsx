import { api } from "../api";
import { preferences } from "../preferences";
import { createQuery } from "../state/query";
import { nameOf, number, t } from "../text";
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
            <svg id="compass" viewBox="-130 -130 260 260" aria-hidden="true">
              <circle class="ticks" r="100" pathLength="360" />
              <circle class="ticks major" r="97" pathLength="360" />
              <text y="-112">{t("north")}</text>
              <text x="118" y="6">{t("east")}</text>
              <text y="124">{t("south")}</text>
              <text x="-118" y="6">{t("west")}</text>
              <g id="needle" style={{ "--direction": `${data().direction}deg` }}>
                <path class="ray" d="M0 0V-62" />
                <rect class="kaaba" x="-11" y="-86" width="22" height="22" rx="1.5" />
                <path class="band" d="M-11 -79H11" />
              </g>
              <circle class="center" r="4" />
            </svg>
          </div>
        )}
      </Loaded>
    </Section>
  );
}
