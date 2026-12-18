/// <reference types="vite/client" />

/** Commit y hora de compilación. Lo inyecta vite.config.ts. */
declare const __VERSION__: string

interface ImportMetaEnv {
  readonly VITE_APP_VERSION?: string
  readonly VITE_APP_COMMIT_AUTHOR?: string
  readonly VITE_APP_COMMIT_TITLE?: string
  readonly VITE_APP_COMMIT_DATE?: string
  readonly VITE_APP_BUILD_TIME?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

