import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "moreof-lab",
    compatibilityDate: "2026-12-21",
    entrypoint: "./dashboard/worker.js",
    previewUrls: false,
    workersDev: true,
    observability: {
      enabled: true,
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
    env: { DB: bindings.d1({ name: "moreof-lab" }) },
  },
});
