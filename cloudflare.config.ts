import { bindings, defineConfig } from "cf/config";
const machine = process.env.MOREOF_TARGET === "machine";
export default defineConfig({
  worker: {
    name: machine ? "moreof-relay" : "moreof-lab",
    compatibilityDate: "2026-12-21",
    entrypoint: machine ? "./dashboard/machine.js" : "./dashboard/worker.js",
    previewUrls: false,
    workersDev: true,
    observability: {
      enabled: machine,
      traces: { enabled: machine, headSamplingRate: 0.05 },
    },
    env: { DB: bindings.d1({ name: "moreof-lab" }) },
  },
});
