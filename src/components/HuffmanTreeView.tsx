import { useEffect, useRef } from "react";
import * as d3 from "d3";
import { HuffmanNode, formatSymbol } from "@/lib/huffman";

interface Props {
  root: HuffmanNode | null;
}

export const HuffmanTreeView = ({ root }: Props) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root || !svgRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 520;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const g = svg.append("g");

    const hierarchy = d3.hierarchy<HuffmanNode>(root, (d) => {
      const children: HuffmanNode[] = [];
      if (d.left) children.push(d.left);
      if (d.right) children.push(d.right);
      return children.length ? children : null;
    });

    const treeLayout = d3
      .tree<HuffmanNode>()
      .size([width - 60, height - 80])
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.4));

    treeLayout(hierarchy);

    const nodes = hierarchy.descendants();
    const links = hierarchy.links();

    // Translate so tree is centered with margin
    const xs = nodes.map((n) => (n as d3.HierarchyPointNode<HuffmanNode>).x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const treeWidth = maxX - minX;
    const offsetX = (width - treeWidth) / 2 - minX;
    g.attr("transform", `translate(${offsetX}, 30)`);

    // Links with edge labels (0 = left, 1 = right)
    const linkGroup = g.append("g").attr("class", "links");

    linkGroup
      .selectAll("path")
      .data(links)
      .join("path")
      .attr("fill", "none")
      .attr("stroke", "hsl(var(--border))")
      .attr("stroke-width", 1.5)
      .attr("d", (d) => {
        const s = d.source as d3.HierarchyPointNode<HuffmanNode>;
        const t = d.target as d3.HierarchyPointNode<HuffmanNode>;
        return `M${s.x},${s.y} C${s.x},${(s.y + t.y) / 2} ${t.x},${(s.y + t.y) / 2} ${t.x},${t.y}`;
      });

    // Edge labels
    linkGroup
      .selectAll("text")
      .data(links)
      .join("text")
      .attr("x", (d) => {
        const s = d.source as d3.HierarchyPointNode<HuffmanNode>;
        const t = d.target as d3.HierarchyPointNode<HuffmanNode>;
        return (s.x + t.x) / 2;
      })
      .attr("y", (d) => {
        const s = d.source as d3.HierarchyPointNode<HuffmanNode>;
        const t = d.target as d3.HierarchyPointNode<HuffmanNode>;
        return (s.y + t.y) / 2;
      })
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("fill", "hsl(var(--primary))")
      .attr("font-size", 11)
      .attr("font-family", "monospace")
      .attr("font-weight", 600)
      .text((d) => {
        const parent = d.source.data;
        return parent.left === d.target.data ? "0" : "1";
      });

    // Nodes
    const nodeGroup = g
      .append("g")
      .attr("class", "nodes")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr(
        "transform",
        (d) => `translate(${(d as d3.HierarchyPointNode<HuffmanNode>).x},${(d as d3.HierarchyPointNode<HuffmanNode>).y})`
      );

    nodeGroup
      .append("circle")
      .attr("r", (d) => (d.data.symbol !== null ? 22 : 16))
      .attr("fill", (d) =>
        d.data.symbol !== null ? "hsl(var(--primary))" : "hsl(var(--card))"
      )
      .attr("stroke", "hsl(var(--primary))")
      .attr("stroke-width", 1.5);

    // Frequency label inside node
    nodeGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("font-size", (d) => (d.data.symbol !== null ? 10 : 10))
      .attr("font-family", "monospace")
      .attr("font-weight", 600)
      .attr("fill", (d) =>
        d.data.symbol !== null ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))"
      )
      .text((d) => d.data.freq);

    // Symbol label below leaf nodes
    nodeGroup
      .filter((d) => d.data.symbol !== null)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", 38)
      .attr("font-size", 11)
      .attr("font-family", "monospace")
      .attr("fill", "hsl(var(--foreground))")
      .text((d) => formatSymbol(d.data.symbol!));

    // Zoom & pan
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on("zoom", (event) => {
        g.attr(
          "transform",
          `translate(${event.transform.x + offsetX}, ${event.transform.y + 30}) scale(${event.transform.k})`
        );
      });
    svg.call(zoom);
  }, [root]);

  if (!root) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-lg border bg-card text-muted-foreground">
        Process input to view the Huffman tree.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="rounded-lg border bg-card">
      <svg ref={svgRef} className="w-full" style={{ height: 520 }} />
      <p className="border-t px-4 py-2 text-xs text-muted-foreground">
        Scroll to zoom · drag to pan · edges labeled 0 (left) / 1 (right)
      </p>
    </div>
  );
};
