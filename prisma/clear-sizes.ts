// Removes the size options from every product.
//   npm run db:clear-sizes            -> dry run, lists products that have sizes
//   npm run db:clear-sizes -- --apply -> clears them
// Only the `sizes` list on products changes. Past orders keep their own size.
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const apply = process.argv.includes("--apply");

async function main() {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  const products = await prisma.product.findMany({
    where: { NOT: { sizes: { isEmpty: true } } },
    select: { id: true, name: true, sizes: true },
  });

  for (const p of products) {
    console.log(`CLEAR  "${p.name}"  [${p.sizes.join(", ")}]`);
  }
  if (apply && products.length > 0) {
    const result = await prisma.product.updateMany({
      where: { NOT: { sizes: { isEmpty: true } } },
      data: { sizes: [] },
    });
    console.log(`\nApplied to ${result.count} product(s).`);
  } else {
    console.log(
      `\n${products.length} product(s) have sizes. ${apply ? "" : "Dry run only. Re-run with --apply to write."}`,
    );
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
