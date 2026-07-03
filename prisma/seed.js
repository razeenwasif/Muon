/* eslint-disable @typescript-eslint/no-require-imports */
const { pbkdf2Sync, randomBytes } = require("crypto");
const { PrismaClient } = require("@prisma/client");
const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
const path = require("path");

// Load .env configuration
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const dbUrl = process.env.DATABASE_URL || `file:${path.join(__dirname, "..", "dev.db")}`;

const adapter = new PrismaBetterSqlite3({
  url: dbUrl,
});
const prisma = new PrismaClient({ adapter });
const hashPassword = (password, salt) =>
  pbkdf2Sync(password, salt, 310000, 32, "sha256").toString("base64url");

const createPasswordCredentials = (password) => {
  const passwordSalt = randomBytes(16).toString("base64url");
  return {
    passwordSalt,
    passwordHash: hashPassword(password, passwordSalt),
  };
};

async function main() {
  console.log("🌱 Starting database seeding...");

  // Clean existing tables
  await prisma.activity.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("🧹 Cleaned database tables.");

  // 1. Create Users
  const users = [
    {
      id: "usr_1",
      email: "alice@vector.local",
      name: "Alice Vance",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces",
      ...createPasswordCredentials("vector-demo"),
    },
    {
      id: "usr_2",
      email: "bob@vector.local",
      name: "Bob Miller",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces",
      ...createPasswordCredentials("vector-demo"),
    },
    {
      id: "usr_3",
      email: "charlie@vector.local",
      name: "Charlie Song",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces",
      ...createPasswordCredentials("vector-demo"),
    },
  ];

  for (const u of users) {
    await prisma.user.create({ data: u });
  }
  console.log(`👤 Seeded ${users.length} team members.`);

  // 2. Create Projects
  const projects = [
    {
      id: "VEC",
      name: "Vector",
      description: "Local Linear/Jira clone project tracker",
    },
    {
      id: "KATA",
      name: "Kata",
      description: "LeetCode training workspace",
    },
    {
      id: "ONYX",
      name: "Onyx",
      description: "Knowledge base and document manager",
    },
  ];

  for (const p of projects) {
    await prisma.project.create({ data: p });
  }
  console.log(`📁 Seeded ${projects.length} projects.`);

  // 3. Create Issues
  const issues = [
    {
      id: "VEC-1",
      title: "Setup SQLite database with Prisma integration",
      description: "Initialize Prisma and define models for Project, Issue, User, and Activity logs.",
      status: "DONE",
      priority: "HIGH",
      projectId: "VEC",
      assigneeId: "usr_1",
      creatorId: "usr_2",
      gitBranch: "feature/VEC-1-prisma-setup",
    },
    {
      id: "VEC-2",
      title: "Design premium dark-slate keyboard-first dashboard",
      description: "Create interactive dashboard with search filters, project groups, and keyboard shortcuts.",
      status: "IN_PROGRESS",
      priority: "URGENT",
      projectId: "VEC",
      assigneeId: "usr_2",
      creatorId: "usr_1",
      gitBranch: "feature/VEC-2-tui-dashboard",
    },
    {
      id: "VEC-3",
      title: "Implement local git watcher daemon",
      description: "Watch for git branch creations and merges, updating issue statuses automatically.",
      status: "TODO",
      priority: "MEDIUM",
      projectId: "VEC",
      assigneeId: "usr_3",
      creatorId: "usr_1",
    },
    {
      id: "KATA-1",
      title: "Solve two-sum problem using HashMap",
      description: "Write tests and benchmark performance for the HashMap approach.",
      status: "DONE",
      priority: "LOW",
      projectId: "KATA",
      assigneeId: "usr_3",
      creatorId: "usr_3",
    },
    {
      id: "ONYX-1",
      title: "Create document editor toolbar",
      description: "Implement rich text toolbar with bold, italic, code block, and markdown toggle shortcuts.",
      status: "BACKLOG",
      priority: "HIGH",
      projectId: "ONYX",
      assigneeId: "usr_1",
      creatorId: "usr_3",
    },
  ];

  for (const i of issues) {
    await prisma.issue.create({ data: i });
    
    // Seed some initial activities for each issue
    await prisma.activity.create({
      data: {
        issueId: i.id,
        action: `Issue created by default seeder.`,
      },
    });
    
    if (i.status === "DONE") {
      await prisma.activity.create({
        data: {
          issueId: i.id,
          action: `Status changed to DONE.`,
        },
      });
    } else if (i.status === "IN_PROGRESS") {
      await prisma.activity.create({
        data: {
          issueId: i.id,
          action: `Status changed to IN_PROGRESS.`,
        },
      });
    }
  }
  console.log(`🎫 Seeded ${issues.length} issues and activity logs.`);
  console.log("🌱 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
