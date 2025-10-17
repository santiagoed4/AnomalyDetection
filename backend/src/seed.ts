import { PrismaClient } from "@prisma/client";
import seedData from "./seedData";

async function main() {
  const prisma = new PrismaClient();
  const snapshot = seedData();
  await prisma.$transaction(async (tx) => {
    await tx.scenarioItemMap.deleteMany();
    await tx.phase.deleteMany();
    await tx.prospectItem.deleteMany();
    await tx.vessel.deleteMany();
    await tx.scenario.deleteMany();

    for (const vessel of snapshot.vessels) {
      await tx.vessel.create({ data: { id: vessel.id, name: vessel.name } });
    }

    for (const item of snapshot.items) {
      await tx.prospectItem.create({
        data: {
          id: item.id,
          name: item.name,
          vesselId: item.vesselId,
          line: item.line,
          primaryRegion: item.primaryRegion,
          probability: item.probability,
          revenue: item.financials?.revenue,
          thirdPartyCost: item.financials?.thirdPartyCost,
          vesselDaysRate: item.financials?.vesselDaysRate,
          phases: {
            create: item.phases.map((phase) => ({
              id: phase.id,
              type: phase.type,
              label: phase.label,
              start: new Date(phase.start),
              end: new Date(phase.end),
              fromRegion: phase.fromRegion,
              toRegion: phase.toRegion
            }))
          }
        }
      });
    }

    for (const scenario of snapshot.scenarios) {
      await tx.scenario.create({
        data: {
          id: scenario.id,
          name: scenario.name,
          baseScenarioId: scenario.baseScenarioId,
          includedItemMaps: {
            create: scenario.includedItemIds.map((itemId) => ({ itemId }))
          }
        }
      });
    }
  });
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
