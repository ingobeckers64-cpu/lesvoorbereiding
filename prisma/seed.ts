import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const pavMavoGoals = [
  'Leerlingen kunnen informatie uit een korte tekst samenvatten in eigen woorden.',
  'Leerlingen oefenen basisvaardigheden rekenen met contextuele opdrachten.',
  'Leerlingen kunnen hoofd- en bijzaken onderscheiden in een nieuwsbericht.'
];

const pavNederlandsGoals = [
  'Leerlingen kunnen een korte tekst schrijven met een duidelijke inleiding, kern en slot.',
  'Leerlingen herkennen en gebruiken signaalwoorden in een informatieve tekst.',
  'Leerlingen kunnen mondeling uitleggen wat hun mening is over een actueel thema.'
];

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@school.be' },
    update: {},
    create: {
      email: 'demo@school.be',
      passwordHash: '$2a$10$9e5u2nF9rT0ZHQVi6XH6Z.0wqg5Eeqx5O9zN/auSA2Olt1dJ7g3Bu'
    }
  });

  await prisma.goal.createMany({
    data: [...pavMavoGoals, ...pavNederlandsGoals].map((content) => ({
      userId: demoUser.id,
      content,
      tags: ['PAV'],
      source: 'seed',
      embedding: []
    })),
    skipDuplicates: true
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
