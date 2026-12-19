import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "niemandweet",
    compatibilityDate: "2026-12-19",
    entrypoint,
    assets: {
      runWorkerFirst: ["/api/*"]
    },
    env: {
      DB: bindings.d1({
        id: "eb41a40f-ba7e-4d55-b101-7827e20af4f9",
        name: "kok"
      })
    }
  }
});
