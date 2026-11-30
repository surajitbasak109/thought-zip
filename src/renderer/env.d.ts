import type { ThoughtzipApi } from "@core/project-files";

declare global {
  interface Window {
    thoughtzip: ThoughtzipApi;
  }
}
