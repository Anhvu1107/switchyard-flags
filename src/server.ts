import { createService } from "../shared/service.ts";
import * as domain from "./domain.ts";
import { z } from "zod";
import { evaluate } from "./domain.ts";
export function createApi(file = ":memory:") {
  return createService(file, "flags", domain, (api, resource, read) => {
    api.get(resource + "/evaluate", async (req, reply) => {
      const query = z
        .strictObject({
          flag: z.string(),
          user: z.string().trim().min(1).max(128),
        })
        .safeParse(req.query);
      if (!query.success)
        return reply
          .code(400)
          .send({ message: "Supply a flag and a user key." });
      const { version, state } = read(req);
      const flag = state.flags.find((f) => f.key === query.data.flag);
      if (!flag) return reply.code(404).send({ message: "Unknown flag" });
      return { version, ...evaluate(flag, query.data.user) };
    });
  });
}
