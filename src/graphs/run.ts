import { createAdjacencyListGraph } from "./adjacency-list";
import { createEdgeListGraph } from "./edge-list";

type Mode = "edge" | "adj";
type Algo = "none" | "neighbors";

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i++) {
  const [k, v] = process.argv[i].split("=");
  if (k && v) args.set(k.replace(/^--/, ""), v);
}
const mode: Mode = (args.get("rep") as Mode) ?? "edge";
const algo: Algo = (args.get("algo") as Algo) ?? "none";
const directed = (args.get("directed") ?? "false") === "true";
const multigraph = (args.get("multi") ?? "false") === "true";

function banner() {
  console.log("🧭 algokit run");
  console.log("   flags: --rep=edge|adj  --algo=none|neighbors  --directed=true|false  --multi=true|false");
  console.log("   ex:    npx ts-node src/run.ts --rep=edge --algo=neighbors --directed=false\n");
}

function buildSample(rep: Mode) {
  if (rep === "edge") {
    const g = createEdgeListGraph({ directed, multigraph });
    g.addEdge("A", "B");
    g.addEdge("A", "C");
    g.addEdge("B", "C");
    g.addEdge("C", "D", 7);
    return g;
  } else {
    const g = createAdjacencyListGraph({ directed, multigraph });
    g.addEdge("A", "B");
    g.addEdge("A", "C");
    g.addEdge("B", "C");
    g.addEdge("C", "D", 7);
    return g;
  }
}

function main() {
  banner();
  const g = buildSample(mode);

  console.log(`🧩 rep: ${mode}  🎯 directed: ${directed}  🌀 multi: ${multigraph}`);
  console.log("📦 nodes:", g.nodes());
  console.log("🔗 edges:", g.edges());

  if (algo === "neighbors") {
    console.log("👀 neighbors(A):", g.neighbors("A"));
    console.log("👀 neighbors(C):", g.neighbors("C"));
  }

  if (mode === "edge") {
    console.log("\n📤 GraphOnline (edge list):");
    console.log((g as any).toGraphOnlineEdgeList?.() ?? "(n/a)");
  } else {
    console.log("\n📤 JSON export (Sigma):");
    console.log(JSON.stringify((g as any).toJSONExport(), null, 2));
  }
}

main();
