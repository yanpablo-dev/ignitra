/**
 * Dados de demonstração (fictícios): usuário demo@fintrack.local / demo1234,
 * 4 contas, 6 meses de lançamentos, orçamento e uma transferência de fatura por mês.
 * Rodar de novo apaga e recria só o usuário demo.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { createDefaults } from "../src/lib/defaults";
import { currentMonthKey, shiftMonth } from "../src/lib/dates";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const EMAIL = "demo@fintrack.local";

// Gerador pseudoaleatório com semente: o demo sai igual toda vez.
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const between = (min: number, max: number) => Math.round((min + rand() * (max - min)) * 100);
const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

function day(month: string, d: number) {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1, Math.min(d, last)));
}

async function main() {
  await db.user.deleteMany({ where: { email: EMAIL } });
  const user = await db.user.create({ data: { name: "Ana Demonstração", email: EMAIL, passwordHash: await bcrypt.hash("demo1234", 10) } });
  const cat = await db.$transaction((tx) => createDefaults(tx, user.id));
  const c = (name: string) => cat.get(name)!;

  const [corrente, poupanca, cartao, carteira] = await Promise.all([
    db.financialAccount.create({ data: { userId: user.id, name: "Conta corrente", institution: "Banco Aurora", type: "CHECKING", initialBalanceCents: 285000, color: "#4f46e5" } }),
    db.financialAccount.create({ data: { userId: user.id, name: "Reserva", institution: "Banco Aurora", type: "SAVINGS", initialBalanceCents: 820000, color: "#14b8a6" } }),
    db.financialAccount.create({ data: { userId: user.id, name: "Cartão Aurora", institution: "Banco Aurora", type: "CREDIT_CARD", creditLimitCents: 600000, closingDay: 3, dueDay: 10, color: "#f43f5e" } }),
    db.financialAccount.create({ data: { userId: user.id, name: "Carteira", type: "CASH", initialBalanceCents: 15000, color: "#16a34a" } }),
  ]);

  const now = currentMonthKey();
  const today = new Date().getDate();
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(now, i - 5));
  type T = { accountId: string; categoryId?: string; date: Date; description: string; amountCents: number; transferId?: string };
  const tx: T[] = [];
  const add = (month: string, d: number, accountId: string, description: string, cents: number, category?: string) => {
    if (month === now && d > today) return; // nada no futuro
    tx.push({ accountId, date: day(month, d), description, amountCents: cents, categoryId: category ? c(category) : undefined });
  };

  for (const [i, m] of months.entries()) {
    add(m, 5, corrente.id, "SALARIO EMPRESA EXEMPLO LTDA", 520000, "Salário");
    if (i % 2 === 1) add(m, 18, corrente.id, "PIX RECEBIDO PROJETO FREELA", between(600, 1400), "Freelas");
    add(m, 28, poupanca.id, "RENDIMENTO POUPANCA", between(45, 60), "Rendimentos");
    add(m, 6, corrente.id, "PIX ENVIADO ALUGUEL IMOBILIARIA", -145000, "Moradia");
    add(m, 10, corrente.id, "CONDOMINIO RESIDENCIAL", -42000, "Moradia");
    add(m, 12, corrente.id, "CONTA DE LUZ ENERGIA DF", -between(150, 240), "Contas da casa");
    add(m, 14, corrente.id, "INTERNET FIBRA CASA", -10999, "Contas da casa");
    add(m, 15, corrente.id, "AGUA E ESGOTO", -between(70, 110), "Contas da casa");
    add(m, 8, cartao.id, "ACADEMIA CORPO SAO", -9990, "Saúde");
    add(m, 9, cartao.id, "STREAMING FILMES MENSAL", -3990, "Assinaturas");
    add(m, 9, cartao.id, "STREAMING MUSICA", -2190, "Assinaturas");
    add(m, 20, corrente.id, "CURSO ONLINE PROGRAMACAO", -8900, "Educação");
    for (const d of [2, 9, 16, 23, 29]) add(m, d, cartao.id, pick(["SUPERMERCADO BOM PRECO", "MERCADO DA ESQUINA", "SUPERMERCADO CENTRAL"]), -between(90, 330), "Mercado");
    for (const d of [3, 7, 11, 13, 17, 21, 24, 27]) {
      const [desc, cat2, min, max] = pick([
        ["IFOOD *RESTAURANTE SABOR", "Alimentação fora", 35, 80],
        ["PADARIA PAO QUENTE", "Alimentação fora", 12, 35],
        ["UBER *TRIP", "Transporte", 15, 45],
        ["POSTO COMBUSTIVEL AVENIDA", "Transporte", 150, 260],
        ["FARMACIA SAUDE TOTAL", "Saúde", 25, 120],
        ["CINEMA SHOPPING", "Lazer", 40, 90],
      ] as const);
      add(m, d, cartao.id, desc, -between(min, max), cat2);
    }
    if (i === 2) add(m, 19, cartao.id, "LOJA ELETRONICOS FONE", -34900, "Compras");
    if (i === 4) add(m, 22, cartao.id, "PRESENTE ANIVERSARIO", -18000, "Compras");
    add(m, 25, carteira.id, "FEIRA DO BAIRRO", -between(40, 80), "Mercado");
    add(m, 26, corrente.id, "TRANSACAO NAO IDENTIFICADA", -between(20, 60)); // fica sem categoria de propósito
  }

  // Pagamento da fatura do mês anterior (transferência conta corrente → cartão) e aporte na reserva.
  let n = 0;
  for (const m of months.slice(1)) {
    if (m === now && today < 10) continue;
    const prev = shiftMonth(m, -1);
    const [py, pm] = prev.split("-").map(Number);
    const start = new Date(Date.UTC(py, pm - 1, 4));
    const end = new Date(Date.UTC(py, pm, 4));
    const invoice = -tx.filter((t) => t.accountId === cartao.id && !t.transferId && t.date >= start && t.date < end).reduce((s, t) => s + t.amountCents, 0);
    if (invoice > 0) {
      const id = `seed-fatura-${++n}`;
      tx.push({ accountId: corrente.id, date: day(m, 10), description: "PAGAMENTO FATURA CARTAO", amountCents: -invoice, transferId: id });
      tx.push({ accountId: cartao.id, date: day(m, 10), description: "PAGAMENTO FATURA CARTAO", amountCents: invoice, transferId: id });
    }
    const id = `seed-reserva-${m}`;
    tx.push({ accountId: corrente.id, date: day(m, 6), description: "APLICACAO RESERVA", amountCents: -50000, transferId: id });
    tx.push({ accountId: poupanca.id, date: day(m, 6), description: "APLICACAO RESERVA", amountCents: 50000, transferId: id });
    const saque = `seed-saque-${m}`;
    tx.push({ accountId: corrente.id, date: day(m, 7), description: "SAQUE CAIXA ELETRONICO", amountCents: -10000, transferId: saque });
    tx.push({ accountId: carteira.id, date: day(m, 7), description: "SAQUE CAIXA ELETRONICO", amountCents: 10000, transferId: saque });
  }

  await db.transaction.createMany({ data: tx.map((t) => ({ ...t, userId: user.id })) });

  const budget: [string, number][] = [
    ["Moradia", 187000], ["Mercado", 120000], ["Alimentação fora", 45000], ["Transporte", 50000],
    ["Contas da casa", 45000], ["Saúde", 25000], ["Lazer", 20000], ["Assinaturas", 7000], ["Educação", 10000],
  ];
  await db.budget.createMany({
    data: months.slice(-3).flatMap((month) => budget.map(([name, amountCents]) => ({ userId: user.id, categoryId: c(name), month, amountCents }))),
  });

  console.log(`Demo criado: ${EMAIL} / demo1234 · ${tx.length} lançamentos de ${months[0]} a ${now}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
