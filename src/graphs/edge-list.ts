import { Edge, GraphOptions, NodeId } from "./types";
import * as fs from "node:fs";

type PrettyOpts = { showAdjacency?: boolean; asciiArrows?: boolean };

export function createEdgeListGraph(opts: GraphOptions = {}) {
  const directed = !!opts.directed;
  const multigraph = !!opts.multigraph;
  const allowSelfLoops = !!opts.allowSelfLoops;

  const V = new Set<NodeId>();
  let E: Edge[] = [];

  const addNode = (v: NodeId) => { V.add(v); };

  const removeNode = (v: NodeId) => {
    if (!V.delete(v)) return;
    E = E.filter(e => e.from !== v && e.to !== v);
  };

  const addEdge = (u: NodeId, v: NodeId, weight?: number) => {
    if (!allowSelfLoops && u === v) return;
    V.add(u); V.add(v);

    if (!multigraph) {
      const idx = E.findIndex(e =>
        e.from === u && e.to === v && (e.weight === undefined || e.weight === weight)
      );
      if (idx >= 0) E[idx] = { from: u, to: v, weight };
      else E.push({ from: u, to: v, weight });
    } else {
      E.push({ from: u, to: v, weight });
    }
    
  };

  const removeEdge = (u: NodeId, v: NodeId, weight?: number) => {
    E = E.filter(e =>
      !(e.from === u && e.to === v && (weight === undefined || e.weight === weight))
    );
  };

  const hasNode = (v: NodeId) => V.has(v);

  const hasEdge = (u: NodeId, v: NodeId, weight?: number) => {
    if (directed) {
      return E.some(e => e.from === u && e.to === v && (weight === undefined || e.weight === weight));
    }
    return E.some(e => {
      const okPair = (e.from === u && e.to === v) || (e.from === v && e.to === u);
      return okPair && (weight === undefined || e.weight === weight);
    });
  };

  const nodes = () => Array.from(V);
  const edges = () => E.slice();

  const neighbors = (v: NodeId): NodeId[] => {
    if (directed) return E.filter(e => e.from === v).map(e => e.to);
    const out: NodeId[] = [];
    for (const e of E) {
      if (e.from === v) out.push(e.to);
      else if (e.to === v) out.push(e.from);
    }
    return Array.from(new Set(out));
  };

  const toAdjacency = (): Map<NodeId, Array<{ to: NodeId; weight?: number }>> => {
    const adj = new Map<NodeId, Array<{ to: NodeId; weight?: number }>>();
    for (const v of V) adj.set(v, []);
    for (const e of E) {
      adj.get(e.from)!.push({ to: e.to, weight: e.weight });
      if (!directed) adj.get(e.to)!.push({ to: e.from, weight: e.weight });
    }
    return adj;
  };

  // ▶️ export to GRAPHONLINE (edge list):
  const toGraphOnlineEdgeList = (): string => {
    if (directed) {
      return E.map(e => {
        const base = `${e.from} ${e.to}`;
        return e.weight !== undefined ? `${base} ${e.weight}` : base;
      }).join("\n");
    }
    const canon = (a: NodeId, b: NodeId): [NodeId, NodeId] =>
      (String(a) <= String(b)) ? [a, b] : [b, a];

    const lines: string[] = [];
    if (multigraph) {
      for (const e of E) {
        const [u, v] = canon(e.from, e.to);
        const base = `${u} ${v}`;
        lines.push(e.weight !== undefined ? `${base} ${e.weight}` : base);
      }
    } else {
      const seen = new Set<string>();
      for (const e of E) {
        const [u, v] = canon(e.from, e.to);
        const key = `${u}::${v}::${e.weight ?? "_"}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const base = `${u} ${v}`;
        lines.push(e.weight !== undefined ? `${base} ${e.weight}` : base);
      }
    }
    return lines.join("\n");
  };

  const saveGraphOnlineFile = (filepath: string) => {
    fs.writeFileSync(filepath, toGraphOnlineEdgeList(), "utf-8");
  };

  const prettyPrint = (p: PrettyOpts = {}) => {
    const { showAdjacency = true, asciiArrows = true } = p;
    const arrow = directed ? (asciiArrows ? "->" : "→") : (asciiArrows ? "—" : "—");
    const Ns = nodes();
    const Es = edges();
    console.log("┌─ Graph (edge-list)");
    console.log(`│ directed: ${directed}, multigraph: ${multigraph}, allowSelfLoops: ${allowSelfLoops}`);
    console.log(`│ nodes (${Ns.length}): [ ${Ns.join(", ")} ]`);
    const edgeStr = Es.map(e => `${e.from} ${arrow} ${e.to}${e.weight!==undefined?` (${e.weight})`:""}`).join(", ");
    console.log(`│ edges (${Es.length}): ${edgeStr || "∅"}`);
    if (showAdjacency) {
      const adj = toAdjacency();
      console.log("│ adjacency:");
      for (const v of Ns) {
        const list = adj.get(v) || [];
        const s = list.map(x => x.weight!==undefined?`${x.to}(${x.weight})`:`${x.to}`).join(", ");
        console.log(`│   ${v}: [ ${s} ]`);
      }
    }
    console.log("└────────────────────");
  };

  const size = () => ({ nodes: V.size, edges: E.length });
  const clear = () => { V.clear(); E = []; };

  return {
    directed, multigraph, allowSelfLoops,
    addNode, removeNode, addEdge, removeEdge,
    hasNode, hasEdge, nodes, edges, neighbors,
    toAdjacency, toGraphOnlineEdgeList, saveGraphOnlineFile,
    prettyPrint, size, clear,
  };
}
