import type { apply } from "../src/domain";
type Action = Parameters<typeof apply>[1];
export const example: Action = {
  type: "publish",
  flag: { key: "smart-search", enabled: true, percent: 50 },
};
export const rejected: Action = {
  type: "publish",
  flag: { key: "missing", enabled: true, percent: 1 },
};
