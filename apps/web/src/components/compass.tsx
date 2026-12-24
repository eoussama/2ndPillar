import { createEffect, createMemo, Show } from "solid-js";
import { createCompass, mayHaveCompass, toTurn } from "../state/compass";
import { number, t } from "../text";



/**
 * @description
 * How close to the Qibla counts as facing it, in degrees. It takes more to not be facing it
 * anymore, as nobody holds a phone perfectly still.
 */
const CLOSE = { reached: 4, left: 8 };

/**
 * @description
 * Points to the Qibla on a dial, which turns along with the phones that have a compass.
 *
 * @param props Its properties.
 * @param props.direction The direction of the Qibla, in degrees clockwise from the north.
 * @returns The dial.
 */
export function Compass(props: { direction: number }) {
  const { heading, start, state, stop } = createCompass();

  const isOn = () => state() === "on";
  const isLost = () => state() === "lost";
  const isRunning = () => isOn() || isLost();
  const turn = () => toTurn(props.direction - heading());
  const isFacing = createMemo<boolean>(was => isOn() && Math.abs(turn()) <= (was ? CLOSE.left : CLOSE.reached));

  // Nobody has to look at the screen to know, on the phones that can tell it another way.
  createEffect(isFacing, (is) => {
    if (is && "vibrate" in navigator) {
      navigator.vibrate(80);
    }
  });

  return (
    <div>
      <svg id="compass" class={{ live: isOn(), facing: isFacing() }} viewBox="-145 -145 290 290" aria-hidden="true">
        <path class="top" d="M-8 -145H8L0 -133Z" />
        <g id="dial" style={{ "--heading": `${-heading()}deg` }}>
          <circle class="ticks" r="100" pathLength="360" />
          <circle class="ticks major" r="97" pathLength="360" />
          <text y="-112">{t("north")}</text>
          <text x="118" y="6">{t("east")}</text>
          <text y="124">{t("south")}</text>
          <text x="-118" y="6">{t("west")}</text>
          <g id="needle" style={{ "--direction": `${props.direction}deg` }}>
            <path class="ray" d="M0 0V-62" />
            <rect class="kaaba" x="-11" y="-86" width="22" height="22" rx="1.5" />
            <path class="band" d="M-11 -79H11" />
          </g>
        </g>
        <circle class="center" r="4" />
      </svg>
      <Show when={mayHaveCompass()}>
        <div class="guide">
          <Show when={isOn()}>
            <p class="lead" aria-hidden="true">{`${number(Math.abs(Math.round(turn())))}°`}</p>
          </Show>
          <p role="status">
            <Show when={isOn()}>{isFacing() ? t("qiblaFaced") : t(turn() > 0 ? "turnRight" : "turnLeft")}</Show>
            <Show when={isLost()}>{t("compassLost")}</Show>
            <Show when={state() === "denied"}>{t("compassDenied")}</Show>
            <Show when={state() === "missing"}>{t("compassMissing")}</Show>
          </p>
          <button id="compass-toggle" type="button" class="button" onClick={() => isRunning() ? stop() : void start()}>
            {isRunning() ? t("compassStop") : t("compassStart")}
          </button>
          <Show when={isRunning()}>
            <p class="note">{t("compassNote")}</p>
          </Show>
        </div>
      </Show>
    </div>
  );
}
