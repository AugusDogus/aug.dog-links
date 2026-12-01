import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { migrate } from "drizzle-orm/libsql/migrator";

import { createDb, type Db } from "./db/client";

/** A migrated throwaway SQLite file. Call `cleanup` in afterEach. */
export async function createTestDb(): Promise<{ db: Db; cleanup: () => void }> {
  const path = join(tmpdir(), `aug-dog-test-${crypto.randomUUID()}.db`);
  const db = createDb({ url: `file:${path}` });
  await migrate(db, { migrationsFolder: join(import.meta.dir, "../../drizzle") });
  return {
    db,
    cleanup: () => {
      db.$client.close();
      for (const suffix of ["", "-wal", "-shm", "-journal"]) {
        rmSync(path + suffix, { force: true });
      }
    },
  };
}
