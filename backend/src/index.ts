import express from "express";
import cors from "cors";
import morgan from "morgan";
import { DataStore } from "./dataStore";
import { aggregateByYear, aggregatePortfolioTotals } from "./metrics";
import type { ProspectItem, Scenario } from "./types";

const app = express();
const port = process.env.PORT || 4000;
const store = new DataStore();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/bootstrap", async (_req, res) => {
  const snapshot = await store.getSnapshot();
  res.json(snapshot);
});

app.get("/api/vessels", async (_req, res) => {
  const vessels = await store.listVessels();
  res.json(vessels);
});

app.post("/api/vessels", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Name is required" });
  const vessel = await store.createVessel(name);
  res.status(201).json(vessel);
});

app.get("/api/items", async (req, res) => {
  const { scenarioId } = req.query;
  const items = await store.listItems(typeof scenarioId === "string" ? scenarioId : undefined);
  res.json(items);
});

app.post("/api/items", async (req, res) => {
  const item = req.body as ProspectItem;
  const saved = await store.upsertItem(item);
  res.status(201).json(saved);
});

app.put("/api/items/:id", async (req, res) => {
  const item = req.body as ProspectItem;
  const saved = await store.upsertItem({ ...item, id: req.params.id });
  res.json(saved);
});

app.delete("/api/items/:id", async (req, res) => {
  await store.deleteItem(req.params.id);
  res.status(204).end();
});

app.get("/api/scenarios", async (_req, res) => {
  const scenarios = await store.listScenarios();
  res.json(scenarios);
});

app.post("/api/scenarios", async (req, res) => {
  const { name, baseScenarioId } = req.body as { name: string; baseScenarioId?: string | null };
  const scenario = await store.createScenario(name ?? "Scenario", baseScenarioId);
  res.status(201).json(scenario);
});

app.put("/api/scenarios/:id", async (req, res) => {
  const scenario = req.body as Scenario;
  await store.updateScenario({ ...scenario, id: req.params.id });
  res.status(204).end();
});

app.post("/api/export/summary", async (req, res) => {
  const { expected, regions, lines } = req.body as {
    expected?: boolean;
    regions?: string[];
    lines?: string[];
  };
  const snapshot = await store.getSnapshot();
  const includedRegions = new Set(regions ?? []);
  const includedLines = new Set(lines ?? []);
  const items = snapshot.items.filter((item) => {
    const regionMatch = includedRegions.size ? includedRegions.has(item.primaryRegion) : true;
    const lineMatch = includedLines.size ? includedLines.has(item.line) : true;
    return regionMatch && lineMatch;
  });
  const byYear = aggregateByYear(items, expected);
  const { totals } = aggregatePortfolioTotals(byYear);
  const header = "Year,WorkDays,MobilizationDays,VesselDays,Revenue,ThirdPartyCost,Profit\n";
  const rows = Object.entries(totals)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([year, metrics]) =>
      [
        year,
        metrics.workDays.toFixed(1),
        metrics.mobilizationDays.toFixed(1),
        metrics.vesselDaysTotal.toFixed(1),
        metrics.revenue.toFixed(0),
        metrics.thirdPartyCost.toFixed(0),
        metrics.profit.toFixed(0)
      ].join(",")
    )
    .join("\n");
  const csv = header + rows;
  res.header("Content-Type", "text/csv");
  res.send(csv);
});

app.listen(port, async () => {
  await store.init();
  console.log(`API server running on port ${port}`);
});
