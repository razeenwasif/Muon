PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

ALTER TABLE "User" ADD COLUMN "email" TEXT;
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
ALTER TABLE "User" ADD COLUMN "passwordSalt" TEXT;

UPDATE "User"
SET
  "email" = CASE "id"
    WHEN 'usr_1' THEN 'alice@vector.local'
    WHEN 'usr_2' THEN 'bob@vector.local'
    WHEN 'usr_3' THEN 'charlie@vector.local'
    ELSE lower(replace("id", ' ', '.')) || '@vector.local'
  END,
  "passwordSalt" = CASE "id"
    WHEN 'usr_1' THEN 'PFGBzLzqewCPEl1Iz3gY7g'
    WHEN 'usr_2' THEN 'PFGBzLzqewCPEl1Iz3gY7g'
    WHEN 'usr_3' THEN 'PFGBzLzqewCPEl1Iz3gY7g'
    ELSE 'PFGBzLzqewCPEl1Iz3gY7g'
  END,
  "passwordHash" = CASE "id"
    WHEN 'usr_1' THEN 'BY3sWAxwUPzU-qBrfVlJjGW5eIaGfkn_V1nr-uM79QA'
    WHEN 'usr_2' THEN 'BY3sWAxwUPzU-qBrfVlJjGW5eIaGfkn_V1nr-uM79QA'
    WHEN 'usr_3' THEN 'BY3sWAxwUPzU-qBrfVlJjGW5eIaGfkn_V1nr-uM79QA'
    ELSE 'BY3sWAxwUPzU-qBrfVlJjGW5eIaGfkn_V1nr-uM79QA'
  END;

CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "passwordHash" TEXT NOT NULL,
    "passwordSalt" TEXT NOT NULL
);

INSERT INTO "new_User" ("id", "email", "name", "avatarUrl", "passwordHash", "passwordSalt")
SELECT "id", "email", "name", "avatarUrl", "passwordHash", "passwordSalt" FROM "User";

DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_email_idx" ON "User"("email");
CREATE INDEX "User_name_idx" ON "User"("name");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
