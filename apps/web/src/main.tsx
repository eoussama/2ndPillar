import { render } from "@solidjs/web";
import { App } from "./components/app";
import { Screen } from "./components/screen";
import { Widget } from "./components/widget";
import { startWorker } from "./install";
import { getView } from "./view";
import "./styles/main.css";



const root = document.getElementById("app");
const view = getView();

const VIEWS = { screen: Screen, widget: Widget };

if (root) {
  // What introduces the page until its script runs.
  root.replaceChildren();

  // The styles depend on it.
  document.documentElement.dataset.view = view ?? "page";

  const View = view ? VIEWS[view] : App;

  render(() => <View />, root);

  // The one of a build would get in the way of the changes made to the code, and other websites
  // have no use for the whole of this one.
  if (import.meta.env.PROD && view !== "widget") {
    startWorker();
  }
}
