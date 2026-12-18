import { benchmark } from "../shared/testing/load.mjs";
import { createApi } from "../src/server.ts";
import * as domain from "../src/domain.ts";

const resource = "/api/flags";
const command = (version) => ({
  type: "publish",
  flag: { key: "smart-search", enabled: true, percent: version % 101 },
});
await benchmark(import.meta.url, createApi, domain, resource, command);
