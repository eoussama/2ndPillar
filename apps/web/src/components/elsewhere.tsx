import { toView } from "../link";
import { preferences } from "../preferences";
import { lang, t } from "../text";
import { CopyButton, Section } from "./ui";



/**
 * @description
 * Where else the times can be shown.
 *
 * @returns The part of the page.
 */
export function Elsewhere() {
  const screen = () => toView("screen", { city: preferences().city, lang: lang() });

  return (
    <Section id="elsewhere" title={t("elsewhere")}>
      <p class="lead">{t("screenText")}</p>
      <div class="actions">
        <a id="screen-open" class="button" href={screen()}>{t("screenOpen")}</a>
        <CopyButton id="screen-copy" link={screen()} />
      </div>
    </Section>
  );
}
