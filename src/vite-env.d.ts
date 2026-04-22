/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_TEXT_INGEST_PATH?: string;
  readonly VITE_URL_INGEST_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
