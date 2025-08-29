export type NodeId = string | number;

export interface Edge {
  from: NodeId;
  to: NodeId;
  weight?: number;
}

export interface GraphOptions {
  directed?: boolean;      
  multigraph?: boolean;    
  allowSelfLoops?: boolean; 
}
