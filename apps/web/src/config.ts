const { VITE_API_URL } = import.meta.env;

/**
 * @description
 * Address of the API, empty when the website was built without one.
 */
export const API_URL = VITE_API_URL ? new URL(VITE_API_URL, location.href).origin : "";

/**
 * @description
 * Address of the documentation, which is published along with the website.
 */
export const DOCS_URL = import.meta.env.DEV ? `${API_URL}/api/docs` : "./docs/";
