import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Vazio só no "prisma generate" do build/CI, que não conecta no banco.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
