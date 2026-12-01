import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import * as schema from "./schema";

export function createDb(config: { url: string; authToken?: string }) {
  return drizzle(createClient(config), { schema });
}

export type Db = ReturnType<typeof createDb>;
