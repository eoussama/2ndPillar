const { VITE_API_URL } = import.meta.env;

/**
 * @description
 * Address of the API, the one of the website unless it was built with another.
 */
export const API_URL = new URL(VITE_API_URL || "/", location.href).origin;

/**
 * @description
 * Address of the website, which the pages of the cities are a few folders away from.
 */
export const ROOT_URL = new URL(document.documentElement.dataset.root ?? "./", location.href).href;

/**
 * @description
 * Address of the documentation, which is published along with the website.
 */
export const DOCS_URL = import.meta.env.DEV ? `${API_URL}/api/docs` : `${ROOT_URL}docs/`;
