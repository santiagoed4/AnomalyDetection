import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import seedData from "./seedData";
import type {
  PlannerStateSnapshot,
  ProspectItem,
  Scenario,
  Vessel,
  Phase,
  Line
} from "./types";

export class DataStore {
  private prisma?: PrismaClient;
  private memory: PlannerStateSnapshot;

  constructor() {
    this.memory = seedData();
    try {
      if (process.env.DATABASE_URL) {
        this.prisma = new PrismaClient();
      }
    } catch (error) {
      console.warn("Prisma initialization failed, using in-memory store", error);
      this.prisma = undefined;
    }
  }

  async init() {
    if (!this.prisma) return;
    try {
      await this.prisma.$connect();
      const vesselCount = await this.prisma.vessel.count();
      if (vesselCount === 0) {
        await this.seedDatabase();
      }
    } catch (error) {
      console.warn("Database unavailable, falling back to in-memory", error);
      this.prisma = undefined;
    }
  }

  async getSnapshot(): Promise<PlannerStateSnapshot> {
    if (!this.prisma) {
      return this.memory;
    }
    const vessels = await this.prisma.vessel.findMany();
    const items = await this.prisma.prospectItem.findMany({ include: { phases: true } });
    const scenarios = await this.prisma.scenario.findMany({ include: { includedItemMaps: true } });
    return {
      vessels: vessels.map(({ id, name }) => ({ id, name })),
      items: items.map(toProspectItem),
      scenarios: scenarios.map((scenario) => ({
        id: scenario.id,
        name: scenario.name,
        createdAt: scenario.createdAt.toISOString(),
        baseScenarioId: scenario.baseScenarioId ?? undefined,
        includedItemIds: scenario.includedItemMaps.map((map) => map.itemId)
      })),
      activeScenarioId: scenarios[0]?.id ?? this.memory.activeScenarioId,
      settings: this.memory.settings
    };
  }

  async listVessels(): Promise<Vessel[]> {
    if (!this.prisma) return this.memory.vessels;
    const vessels = await this.prisma.vessel.findMany();
    return vessels.map(({ id, name }) => ({ id, name }));
  }

  async createVessel(name: string): Promise<Vessel> {
    if (!this.prisma) {
      const vessel: Vessel = { id: randomUUID(), name };
      this.memory.vessels.push(vessel);
      return vessel;
    }
    const vessel = await this.prisma.vessel.create({ data: { name } });
    return { id: vessel.id, name: vessel.name };
  }

  async listItems(scenarioId?: string): Promise<ProspectItem[]> {
    if (!this.prisma) {
      if (!scenarioId) return this.memory.items;
      const scenario = this.memory.scenarios.find((s) => s.id === scenarioId);
      if (!scenario) return [];
      const included = new Set(scenario.includedItemIds);
      return this.memory.items.filter((item) => included.has(item.id));
    }
    const includeFilter = scenarioId
      ? {
          where: { scenarioId }
        }
      : undefined;
    const items = await this.prisma.prospectItem.findMany({ include: { phases: true, scenarioItems: includeFilter } });
    if (!scenarioId) return items.map(toProspectItem);
    return items
      .filter((item) => item.scenarioItems.length)
      .map(toProspectItem);
  }

  async upsertItem(item: ProspectItem): Promise<ProspectItem> {
    if (!this.prisma) {
      const idx = this.memory.items.findIndex((i) => i.id === item.id);
      if (idx >= 0) this.memory.items[idx] = item;
      else this.memory.items.push(item);
      return item;
    }
    await this.prisma.prospectItem.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        vesselId: item.vesselId,
        line: item.line,
        primaryRegion: item.primaryRegion,
        probability: item.probability,
        revenue: item.financials?.revenue,
        thirdPartyCost: item.financials?.thirdPartyCost,
        vesselDaysRate: item.financials?.vesselDaysRate,
        notes: item.notes,
        phases: {
          deleteMany: {},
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
      },
      create: {
        id: item.id,
        name: item.name,
        vesselId: item.vesselId,
        line: item.line,
        primaryRegion: item.primaryRegion,
        probability: item.probability,
        revenue: item.financials?.revenue,
        thirdPartyCost: item.financials?.thirdPartyCost,
        vesselDaysRate: item.financials?.vesselDaysRate,
        notes: item.notes,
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
    return item;
  }

  async deleteItem(id: string) {
    if (!this.prisma) {
      this.memory.items = this.memory.items.filter((item) => item.id !== id);
      this.memory.scenarios.forEach((scenario) => {
        scenario.includedItemIds = scenario.includedItemIds.filter((itemId) => itemId !== id);
      });
      return;
    }
    await this.prisma.scenarioItemMap.deleteMany({ where: { itemId: id } });
    await this.prisma.phase.deleteMany({ where: { itemId: id } });
    await this.prisma.prospectItem.delete({ where: { id } });
  }

  async listScenarios(): Promise<Scenario[]> {
    if (!this.prisma) return this.memory.scenarios;
    const scenarios = await this.prisma.scenario.findMany({ include: { includedItemMaps: true } });
    return scenarios.map((scenario) => ({
      id: scenario.id,
      name: scenario.name,
      createdAt: scenario.createdAt.toISOString(),
      baseScenarioId: scenario.baseScenarioId ?? undefined,
      includedItemIds: scenario.includedItemMaps.map((map) => map.itemId)
    }));
  }

  async createScenario(name: string, baseScenarioId?: string | null): Promise<Scenario> {
    if (!this.prisma) {
      const scenario: Scenario = {
        id: randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        baseScenarioId: baseScenarioId ?? undefined,
        includedItemIds: baseScenarioId
          ? [...(this.memory.scenarios.find((s) => s.id === baseScenarioId)?.includedItemIds ?? [])]
          : []
      };
      this.memory.scenarios.push(scenario);
      return scenario;
    }
    const source = baseScenarioId ? await this.prisma.scenario.findUnique({ where: { id: baseScenarioId }, include: { includedItemMaps: true } }) : null;
    const scenario = await this.prisma.scenario.create({ data: { name, baseScenarioId: baseScenarioId ?? undefined } });
    if (source) {
      await this.prisma.scenarioItemMap.createMany({
        data: source.includedItemMaps.map((map) => ({ scenarioId: scenario.id, itemId: map.itemId }))
      });
    }
    return {
      id: scenario.id,
      name: scenario.name,
      createdAt: scenario.createdAt.toISOString(),
      baseScenarioId: scenario.baseScenarioId ?? undefined,
      includedItemIds: source ? source.includedItemMaps.map((map) => map.itemId) : []
    };
  }

  async updateScenario(scenario: Scenario) {
    if (!this.prisma) {
      const idx = this.memory.scenarios.findIndex((s) => s.id === scenario.id);
      if (idx >= 0) this.memory.scenarios[idx] = scenario;
      return;
    }
    await this.prisma.scenario.update({
      where: { id: scenario.id },
      data: {
        name: scenario.name,
        baseScenarioId: scenario.baseScenarioId ?? undefined,
        includedItemMaps: {
          deleteMany: {},
          create: scenario.includedItemIds.map((itemId) => ({ itemId }))
        }
      }
    });
  }

  private async seedDatabase() {
    if (!this.prisma) return;
    const snapshot = this.memory;
    await this.prisma.$transaction(async (tx) => {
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
            notes: item.notes,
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
  }
}

function toProspectItem(item: any): ProspectItem {
  return {
    id: item.id,
    name: item.name,
    vesselId: item.vesselId,
    line: item.line as Line,
    primaryRegion: item.primaryRegion,
    probability: item.probability ?? undefined,
    financials:
      item.revenue != null || item.thirdPartyCost != null || item.vesselDaysRate != null
        ? {
            revenue: item.revenue ?? 0,
            thirdPartyCost: item.thirdPartyCost ?? 0,
            vesselDaysRate: item.vesselDaysRate ?? undefined
          }
        : undefined,
    notes: item.notes ?? undefined,
    phases: item.phases.map((phase: any) => ({
      id: phase.id,
      type: phase.type,
      label: phase.label ?? undefined,
      start: phase.start instanceof Date ? phase.start.toISOString() : phase.start,
      end: phase.end instanceof Date ? phase.end.toISOString() : phase.end,
      fromRegion: phase.fromRegion ?? undefined,
      toRegion: phase.toRegion ?? undefined
    }))
  };
}
