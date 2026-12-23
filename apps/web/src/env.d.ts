interface ImportMetaEnv {

  /**
   * @description
   * Address of the API, without its path: `https://api.example.com`, or `/` when it is the
   * one of the website.
   */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
