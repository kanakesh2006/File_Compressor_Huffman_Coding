// Huffman coding implementation operating on raw byte values (0-255).

export interface HuffmanNode {
  id: number;
  symbol: number | null; // byte value 0-255 for leaf, null for internal
  freq: number;
  left: HuffmanNode | null;
  right: HuffmanNode | null;
}

let nodeIdCounter = 0;
const nextId = () => nodeIdCounter++;

// Min-heap priority queue keyed by frequency, tiebreak by insertion order for stability.
class MinHeap {
  private data: { node: HuffmanNode; order: number }[] = [];
  private counter = 0;

  push(node: HuffmanNode) {
    this.data.push({ node, order: this.counter++ });
    this.bubbleUp(this.data.length - 1);
  }

  pop(): HuffmanNode | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.sinkDown(0);
    }
    return top.node;
  }

  size() {
    return this.data.length;
  }

  private less(a: number, b: number) {
    const A = this.data[a];
    const B = this.data[b];
    if (A.node.freq !== B.node.freq) return A.node.freq < B.node.freq;
    return A.order < B.order;
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.less(i, p)) {
        [this.data[i], this.data[p]] = [this.data[p], this.data[i]];
        i = p;
      } else break;
    }
  }

  private sinkDown(i: number) {
    const n = this.data.length;
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let smallest = i;
      if (l < n && this.less(l, smallest)) smallest = l;
      if (r < n && this.less(r, smallest)) smallest = r;
      if (smallest !== i) {
        [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
        i = smallest;
      } else break;
    }
  }
}

export function computeFrequencies(bytes: Uint8Array): Map<number, number> {
  const freq = new Map<number, number>();
  // Use typed array for speed
  const counts = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) counts[bytes[i]]++;
  for (let b = 0; b < 256; b++) {
    if (counts[b] > 0) freq.set(b, counts[b]);
  }
  return freq;
}

export function buildHuffmanTree(frequencies: Map<number, number>): HuffmanNode | null {
  nodeIdCounter = 0;
  if (frequencies.size === 0) return null;

  const heap = new MinHeap();
  for (const [symbol, freq] of frequencies.entries()) {
    heap.push({ id: nextId(), symbol, freq, left: null, right: null });
  }

  // Edge case: only one unique symbol -> create a parent so it gets a code.
  if (heap.size() === 1) {
    const only = heap.pop()!;
    return {
      id: nextId(),
      symbol: null,
      freq: only.freq,
      left: only,
      right: null,
    };
  }

  while (heap.size() > 1) {
    const a = heap.pop()!;
    const b = heap.pop()!;
    heap.push({
      id: nextId(),
      symbol: null,
      freq: a.freq + b.freq,
      left: a,
      right: b,
    });
  }

  return heap.pop() ?? null;
}

export function generateCodes(root: HuffmanNode | null): Map<number, string> {
  const codes = new Map<number, string>();
  if (!root) return codes;

  const walk = (node: HuffmanNode, path: string) => {
    if (node.symbol !== null && !node.left && !node.right) {
      codes.set(node.symbol, path || "0");
      return;
    }
    if (node.left) walk(node.left, path + "0");
    if (node.right) walk(node.right, path + "1");
  };

  walk(root, "");
  return codes;
}

// Encode bytes to a bitstring (string of '0'/'1'). Suitable for visualization & length math.
export function encodeBytes(bytes: Uint8Array, codes: Map<number, string>): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(codes.get(bytes[i])!);
  }
  return parts.join("");
}

// Pack a bitstring into a Uint8Array (MSB-first), padding with zeros at the end.
export function packBits(bitstring: string): { bytes: Uint8Array; padding: number } {
  const padding = (8 - (bitstring.length % 8)) % 8;
  const padded = bitstring + "0".repeat(padding);
  const out = new Uint8Array(padded.length / 8);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(padded.slice(i * 8, i * 8 + 8), 2);
  }
  return { bytes: out, padding };
}

export function formatSymbol(byte: number): string {
  // Printable ASCII range
  if (byte >= 32 && byte <= 126) {
    const ch = String.fromCharCode(byte);
    return `'${ch}'`;
  }
  const named: Record<number, string> = {
    9: "\\t",
    10: "\\n",
    13: "\\r",
    32: "SP",
    0: "NUL",
  };
  if (named[byte]) return named[byte];
  return `0x${byte.toString(16).padStart(2, "0").toUpperCase()}`;
}
