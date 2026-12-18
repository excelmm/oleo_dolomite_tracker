import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// One private schedule. The original snapshot is immutable, even across imports.
export const schedules = sqliteTable("schedules", {
  id: integer("id").primaryKey(),
  revision: integer("revision").notNull(),
  document: text("document").notNull(),
  updated: text("updated").notNull(),
});
