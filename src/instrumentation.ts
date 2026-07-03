// Runs once per server instance, before traffic is served. On hosts with
// ephemeral filesystems (Firebase App Hosting, plain Cloud Run) the SQLite
// database does not exist at boot, so opt-in bootstrapping creates the schema
// from the checked-in migrations and optionally seeds demo data.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VECTOR_BOOTSTRAP_DB !== "true") return;

  const { bootstrapSqliteDatabase } = await import("@/lib/sqlite-backup");
  const result = await bootstrapSqliteDatabase({
    seedDemoData: process.env.VECTOR_SEED_DEMO === "true",
  });

  console.info(
    `[vector] database bootstrap: ${result.databasePath} ` +
    `(migrations: ${result.migrationsApplied.length ? result.migrationsApplied.join(", ") : "none"}, ` +
    `seeded: ${result.seeded})`
  );
}
