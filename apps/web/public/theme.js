// Runs before anything is shown, for the page not to flash in another theme than the chosen one.
try {
  document.documentElement.dataset.theme = new URLSearchParams(location.search).get("theme")
    || JSON.parse(localStorage.getItem("2ndpillar:preferences")).theme;
}
catch {
  // Nothing was chosen, the page follows the browser.
}
