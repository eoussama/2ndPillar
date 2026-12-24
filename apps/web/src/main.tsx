import { render } from "@solidjs/web";
import { App } from "./components/app";
import { startWorker } from "./install";
import "./styles/main.css";



const root = document.getElementById("app");

if (root) {
  // What introduces the page until its script runs.
  root.replaceChildren();
  render(() => <App />, root);

  // The one of a build would get in the way of the changes made to the code.
  if (import.meta.env.PROD) {
    startWorker();
  }
}
