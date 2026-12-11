// PostgreSQL local sem instalação: PGlite (Postgres compilado em WASM) servido
// pelo protocolo do Postgres na porta 5433. Os dados ficam em .data/pglite.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { mkdirSync } from "node:fs";

const dir = process.env.PGLITE_DIR ?? ".data/pglite";
const port = Number(process.env.PGLITE_PORT ?? 5433);
mkdirSync(dir, { recursive: true });

const db = await PGlite.create(dir);
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`PostgreSQL (PGlite) ouvindo em 127.0.0.1:${port} · dados em ${dir}`);

async function parar() {
  await server.stop();
  await db.close();
  process.exit(0);
}
process.on("SIGINT", parar);
process.on("SIGTERM", parar);
