import { render } from "@solidjs/web";
import { App } from "./components/app";
import { Screen } from "./components/screen";
import { startWorker } from "./install";
import { getView } from "./view";
import "./styles/main.css";



const root = document.getElementById("app");
const view = getView();

if (root) {
  // What introduces the page until its script runs.
  root.replaceChildren();

  // The styles depend on it.
  document.documentElement.dataset.view = view ?? "page";
  render(() => view ? <Screen /> : <App />, root);

  // The one of a build would get in the way of the changes made to the code.
  if (import.meta.env.PROD) {
    startWorker();
  }
}
