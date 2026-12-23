interface ImportMetaEnv {

  /**
   * @description
   * Address of the API, without its path: `https://api.example.com`, the one of the
   * website when it is empty or `/`.
   */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
