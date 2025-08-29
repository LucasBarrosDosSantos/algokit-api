import { Edge, GraphOptions, NodeId } from "./types";

export function createAdjacencyListGraph(opts: GraphOptions = {}) {
  const directed = !!opts.directed;
  const multigraph = !!opts.multigraph;
  const allowSelfLoops = !!opts.allowSelfLoops;

  const V = new Set<NodeId>();
  const adj = new Map<NodeId, Map<NodeId, number[]>>();

  const addNode = (v: NodeId) => { if (!adj.has(v)) adj.set(v, new Map()); V.add(v); };
  const link = (u: NodeId, v: NodeId, w?: number) => {
    if (!adj.has(u)) adj.set(u, new Map());
    const row = adj.get(u)!;
    if (!row.has(v)) row.set(v, []);
    const list = row.get(v)!;
    if (multigraph) list.push(w ?? 1);
    else { list.length = 0; list.push(w ?? 1); }
  };

  const addEdge = (u: NodeId, v: NodeId, weight?: number) => {
    if (!allowSelfLoops && u === v) return;
    addNode(u); addNode(v);
    link(u, v, weight);
    if (!directed) link(v, u, weight);
  };

  const removeNode = (v: NodeId) => {
    if (!adj.has(v)) return;
    adj.delete(v); V.delete(v);
    for (const [, row] of adj) row.delete(v);
  };

  const removeEdge = (u: NodeId, v: NodeId, weight?: number) => {
    const row = adj.get(u);
    if (row && row.has(v)) {
      if (weight === undefined) row.delete(v);
      else {
        const list = row.get(v)!;
        const i = list.indexOf(weight);
        if (i >= 0) list.splice(i, 1);
        if (list.length === 0) row.delete(v);
      }
    }
    if (!directed) {
      const row2 = adj.get(v);
      if (row2 && row2.has(u)) {
        if (weight === undefined) row2.delete(u);
        else {
          const list2 = row2.get(u)!;
          const j = list2.indexOf(weight);
          if (j >= 0) list2.splice(j, 1);
          if (list2.length === 0) row2.delete(u);
        }
      }
    }
  };

  const hasNode = (v: NodeId) => adj.has(v);

  const hasEdge = (u: NodeId, v: NodeId, weight?: number) => {
    const row = adj.get(u); if (!row) return false;
    const list = row.get(v); if (!list) return false;
    return weight === undefined ? list.length > 0 : list.includes(weight);
  };

  const neighbors = (v: NodeId): NodeId[] => {
    const row = adj.get(v); if (!row) return [];
    return [...row.keys()];
  };

  const nodes = () => [...V];
  const edges = (): Edge[] => {
    const out: Edge[] = [];
    for (const [u, row] of adj) {
      for (const [v, weights] of row) {
        for (const w of weights) {
          if (directed || String(u) <= String(v)) out.push({ from: u, to: v, weight: w });
        }
      }
    }
    return out;
  };

  const size = () => {
    let m = 0;
    for (const [, row] of adj) for (const [, ws] of row) m += ws.length;
    if (!directed) m = Math.floor(m / 2);
    return { nodes: V.size, edges: m };
  };

  const clear = () => { adj.clear(); V.clear(); };

  const toJSONExport = () => ({
    nodes: nodes().map(id => ({ id: String(id) })),
    edges: edges().map(e => ({
      source: String(e.from), target: String(e.to),
      ...(e.weight !== undefined ? { weight: e.weight } : {})
    }))
  });

  return {
    directed, multigraph, allowSelfLoops,
    addNode, addEdge, removeNode, removeEdge,
    hasNode, hasEdge, neighbors, nodes, edges, size, clear,
    toJSONExport,
  };
}
