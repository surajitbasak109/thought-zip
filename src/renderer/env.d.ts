import type { ThoughtzipApi } from "@core/project-save";

declare global {
  interface Window {
    thoughtzip: ThoughtzipApi;
  }
}
