const { VITE_API_URL } = import.meta.env;

/**
 * @description
 * Address of the API, the one of the website unless it was built with another.
 */
export const API_URL = new URL(VITE_API_URL || "/", location.href).origin;

/**
 * @description
 * Address of the website.
 */
export const ROOT_URL = new URL("./", location.href).href;

/**
 * @description
 * Address of the documentation, which is published along with the website.
 */
export const DOCS_URL = import.meta.env.DEV ? `${API_URL}/api/docs` : "./docs/";
