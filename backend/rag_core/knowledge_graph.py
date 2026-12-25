import re
from typing import List, Dict, Any, Set, Tuple

class KnowledgeGraph:
    def __init__(self):
        # Nodes: id -> {id, label, type, description, degree}
        self.nodes: Dict[str, Dict[str, Any]] = {}
        # Edges: list of {source, target, relation, weight, chunk_id}
        self.edges: List[Dict[str, Any]] = []
        # Adjacency list: node_id -> list of (neighbor_id, relation)
        self.adj: Dict[str, List[Tuple[str, str]]] = {}
        # Inverted index: entity_alias -> canonical_node_id
        self.entity_lookup: Dict[str, str] = {}

    def add_node(self, node_id: str, label: str, node_type: str = "Concept", description: str = ""):
        canon_id = node_id.strip()
        if canon_id not in self.nodes:
            self.nodes[canon_id] = {
                "id": canon_id,
                "label": label or canon_id,
                "type": node_type,
                "description": description,
                "degree": 0
            }
            self.adj[canon_id] = []
        self.entity_lookup[canon_id.lower()] = canon_id
        self.entity_lookup[label.lower()] = canon_id

    def add_edge(self, source: str, target: str, relation: str, weight: float = 1.0, chunk_id: str = ""):
        src = source.strip()
        tgt = target.strip()
        if src not in self.nodes:
            self.add_node(src, src)
        if tgt not in self.nodes:
            self.add_node(tgt, tgt)

        # Check existing edge
        for e in self.edges:
            if e["source"] == src and e["target"] == tgt and e["relation"].lower() == relation.lower():
                e["weight"] = min(5.0, e["weight"] + 0.5)
                return

        edge = {
            "id": f"{src}->{relation}->{tgt}",
            "source": src,
            "target": tgt,
            "relation": relation,
            "weight": weight,
            "chunk_id": chunk_id
        }
        self.edges.append(edge)
        self.adj[src].append((tgt, relation))
        self.nodes[src]["degree"] += 1
        self.nodes[tgt]["degree"] += 1

    def find_entities_in_text(self, text: str) -> List[str]:
        text_lower = text.lower()
        matched = []
        for alias, node_id in self.entity_lookup.items():
            if len(alias) >= 3 and re.search(r'\b' + re.escape(alias) + r'\b', text_lower):
                if node_id not in matched:
                    matched.append(node_id)
        return matched

    def get_subgraph_for_entities(self, entity_ids: List[str], depth: int = 1) -> Dict[str, Any]:
        visited_nodes: Set[str] = set(entity_ids)
        frontier = list(entity_ids)

        for _ in range(depth):
            next_frontier = []
            for n_id in frontier:
                if n_id in self.adj:
                    for neighbor, _ in self.adj[n_id]:
                        if neighbor not in visited_nodes:
                            visited_nodes.add(neighbor)
                            next_frontier.append(neighbor)
            frontier = next_frontier

        # Collect relevant nodes & edges
        sub_nodes = [self.nodes[n] for n in visited_nodes if n in self.nodes]
        sub_edges = [
            e for e in self.edges
            if e["source"] in visited_nodes and e["target"] in visited_nodes
        ]
        return {
            "nodes": sub_nodes,
            "edges": sub_edges,
            "fact_count": len(sub_edges)
        }

    def extract_triples_heuristic(self, text: str, chunk_id: str = ""):
        # Common relation verbs in technical AI literature
        relation_patterns = [
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:is an?|is defined as|refers to)\s+([A-Za-z0-9_\-\s]{3,35})', "is_a"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:improves|enhances|optimizes|boosts)\s+([A-Za-z0-9_\-\s]{3,35})', "improves"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:mitigates|reduces|prevents|eliminates)\s+([A-Za-z0-9_\-\s]{3,35})', "mitigates"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:combines|integrates|merges)\s+([A-Za-z0-9_\-\s]{3,35})', "combines"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:evaluates|measures|audits|quantifies)\s+([A-Za-z0-9_\-\s]{3,35})', "evaluates"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:utilizes|uses|leverages|deploys)\s+([A-Za-z0-9_\-\s]{3,35})', "uses"),
            (r'([A-Z][a-zA-Z0-9_\-\s]{2,25})\s+(?:consists of|contains|includes)\s+([A-Za-z0-9_\-\s]{3,35})', "consists_of"),
        ]

        for pattern, rel_name in relation_patterns:
            matches = re.findall(pattern, text)
            for src, tgt in matches:
                src_clean = src.strip()
                tgt_clean = tgt.strip()
                if len(src_clean) > 2 and len(tgt_clean) > 2 and src_clean.lower() != tgt_clean.lower():
                    self.add_node(src_clean, src_clean, "ExtractedConcept")
                    self.add_node(tgt_clean, tgt_clean, "ExtractedEntity")
                    self.add_edge(src_clean, tgt_clean, rel_name, 1.0, chunk_id)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "nodes": list(self.nodes.values()),
            "edges": self.edges,
            "total_nodes": len(self.nodes),
            "total_edges": len(self.edges)
        }
