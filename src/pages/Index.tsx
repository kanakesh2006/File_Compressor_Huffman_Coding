import { useCallback, useMemo, useState } from "react";
import { Binary, Download, FileText, Loader2, Sparkles } from "lucide-react";
import { FileDropzone } from "@/components/FileDropzone";
import { FrequencyTable } from "@/components/FrequencyTable";
import { HuffmanTreeView } from "@/components/HuffmanTreeView";
import { StatsPanel } from "@/components/StatsPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  buildHuffmanTree,
  computeFrequencies,
  encodeBytes,
  generateCodes,
  HuffmanNode,
  packBits,
  formatSymbol,
} from "@/lib/huffman";

interface Result {
  sourceName: string;
  bytes: Uint8Array;
  frequencies: Map<number, number>;
  tree: HuffmanNode;
  codes: Map<number, string>;
  bitstring: string;
  packed: { bytes: Uint8Array; padding: number };
}

const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
};

const Index = () => {
  const [textInput, setTextInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const processBytes = useCallback(async (bytes: Uint8Array, sourceName: string) => {
    if (bytes.length === 0) {
      toast({ title: "Empty input", description: "Provide at least one byte." });
      return;
    }
    setProcessing(true);
    // Yield to the UI so the loading indicator can render
    await new Promise((r) => setTimeout(r, 30));
    try {
      const frequencies = computeFrequencies(bytes);
      const tree = buildHuffmanTree(frequencies);
      if (!tree) throw new Error("Failed to build tree");
      const codes = generateCodes(tree);
      const bitstring = encodeBytes(bytes, codes);
      const packed = packBits(bitstring);
      setResult({ sourceName, bytes, frequencies, tree, codes, bitstring, packed });
      toast({
        title: "Processed",
        description: `${sourceName} · ${frequencies.size} unique symbols`,
      });
    } catch (e) {
      toast({
        title: "Processing failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      const buf = await file.arrayBuffer();
      await processBytes(new Uint8Array(buf), file.name);
    },
    [processBytes]
  );

  const handleProcessText = useCallback(async () => {
    const bytes = new TextEncoder().encode(textInput);
    await processBytes(bytes, `pasted-text-${bytes.length}b.txt`);
  }, [textInput, processBytes]);

  const stats = useMemo(() => {
    if (!result) return [];
    const originalBits = result.bytes.length * 8;
    const encodedBits = result.bitstring.length;
    const ratio = originalBits === 0 ? 0 : encodedBits / originalBits;
    const savings = (1 - ratio) * 100;
    const avgCodeLen = encodedBits / result.bytes.length;
    return [
      {
        label: "Original",
        value: formatBytes(result.bytes.length),
        hint: `${originalBits.toLocaleString()} bits`,
      },
      {
        label: "Encoded",
        value: formatBytes(result.packed.bytes.length),
        hint: `${encodedBits.toLocaleString()} bits`,
      },
      {
        label: "Compression",
        value: `${(ratio * 100).toFixed(1)}%`,
        hint: `${savings >= 0 ? "saved" : "overhead"} ${Math.abs(savings).toFixed(1)}%`,
      },
      {
        label: "Avg code length",
        value: `${avgCodeLen.toFixed(2)} b`,
        hint: `${result.frequencies.size} unique symbols`,
      },
    ];
  }, [result]);

  const downloadBlob = (data: BlobPart, filename: string, type: string) => {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadEncoded = () => {
    if (!result) return;
    // Prepend a small header: 4-byte symbol-count, then [byte, freq(4 LE)] pairs, then 1-byte padding, then payload
    const entries = Array.from(result.frequencies.entries());
    const headerSize = 4 + entries.length * 5 + 1;
    const out = new Uint8Array(headerSize + result.packed.bytes.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, entries.length, true);
    let off = 4;
    for (const [b, f] of entries) {
      out[off] = b;
      dv.setUint32(off + 1, f, true);
      off += 5;
    }
    out[off] = result.packed.padding;
    off += 1;
    out.set(result.packed.bytes, off);
    downloadBlob(out, `${result.sourceName}.huff`, "application/octet-stream");
  };

  const downloadCodebook = () => {
    if (!result) return;
    const codeMap: Record<string, { byte: number; symbol: string; frequency: number; code: string }> = {};
    for (const [byte, code] of result.codes.entries()) {
      codeMap[byte.toString()] = {
        byte,
        symbol: formatSymbol(byte),
        frequency: result.frequencies.get(byte) ?? 0,
        code,
      };
    }
    const json = {
      source: result.sourceName,
      originalBytes: result.bytes.length,
      encodedBits: result.bitstring.length,
      padding: result.packed.padding,
      uniqueSymbols: result.frequencies.size,
      codes: codeMap,
    };
    downloadBlob(JSON.stringify(json, null, 2), `${result.sourceName}.codebook.json`, "application/json");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container flex items-center justify-between py-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg text-primary-foreground shadow-elegant"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Binary className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Huffman Coding Visualizer</h1>
              <p className="text-xs text-muted-foreground">
                Real compression on your own files & text
              </p>
            </div>
          </div>
          <a
            href="https://en.wikipedia.org/wiki/Huffman_coding"
            target="_blank"
            rel="noreferrer"
            className="hidden text-sm text-muted-foreground hover:text-foreground md:inline"
          >
            About Huffman coding ↗
          </a>
        </div>
      </header>

      <main className="container py-8">
        {/* Hero */}
        <section className="mb-8 text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            100% client-side · your data never leaves the browser
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
            Visualize Huffman compression on{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "var(--gradient-primary)" }}
            >
              your data
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Upload any file or paste text to compute byte frequencies, build the Huffman
            tree, generate codes, and download the compressed output.
          </p>
        </section>

        {/* Input */}
        <section className="mx-auto max-w-3xl">
          <Tabs defaultValue="file" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="file" className="gap-2">
                <FileText className="h-4 w-4" /> File upload
              </TabsTrigger>
              <TabsTrigger value="text" className="gap-2">
                <Binary className="h-4 w-4" /> Paste text
              </TabsTrigger>
            </TabsList>
            <TabsContent value="file" className="mt-4">
              <FileDropzone onFile={handleFile} disabled={processing} />
            </TabsContent>
            <TabsContent value="text" className="mt-4 space-y-3">
              <Textarea
                placeholder="Paste any text here…"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                className="min-h-[180px] font-mono text-sm"
                disabled={processing}
              />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{new TextEncoder().encode(textInput).length} bytes</span>
                <Button
                  onClick={handleProcessText}
                  disabled={processing || textInput.length === 0}
                >
                  {processing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing
                    </>
                  ) : (
                    "Process text"
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </section>

        {/* Loading overlay state */}
        {processing && !result && (
          <div className="mt-10 flex items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span>Reading and analyzing bytes…</span>
          </div>
        )}

        {/* Results */}
        {result && (
          <section className="mt-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold">Results</h3>
                <p className="text-sm text-muted-foreground">
                  Source: <span className="font-mono">{result.sourceName}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={downloadCodebook}>
                  <Download className="mr-2 h-4 w-4" /> Codebook (JSON)
                </Button>
                <Button onClick={downloadEncoded}>
                  <Download className="mr-2 h-4 w-4" /> Encoded (.huff)
                </Button>
              </div>
            </div>

            <StatsPanel stats={stats} />

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-2">
                <h4 className="font-semibold">Frequency table & codes</h4>
                <FrequencyTable
                  frequencies={result.frequencies}
                  codes={result.codes}
                  totalBytes={result.bytes.length}
                />
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold">Huffman tree</h4>
                <HuffmanTreeView root={result.tree} />
              </div>
            </div>

            <div className="rounded-lg border bg-card p-4">
              <h4 className="mb-2 font-semibold">Encoded bitstream (preview)</h4>
              <p className="break-all font-mono text-xs text-muted-foreground">
                {result.bitstring.length > 2000
                  ? result.bitstring.slice(0, 2000) + "…"
                  : result.bitstring}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Showing {Math.min(2000, result.bitstring.length).toLocaleString()} of{" "}
                {result.bitstring.length.toLocaleString()} bits.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Built with React, D3 & Tailwind · processes data entirely in your browser
      </footer>
    </div>
  );
};

export default Index;
