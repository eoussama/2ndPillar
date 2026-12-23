import { render } from "@solidjs/web";
import { App } from "./components/app";
import "./styles/main.css";



const root = document.getElementById("app");

if (root) {
  // What introduces the page until its script runs.
  root.replaceChildren();
  render(() => <App />, root);
}
