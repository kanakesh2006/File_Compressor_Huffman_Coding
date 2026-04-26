import { useMemo, useState } from "react";
import { formatSymbol } from "@/lib/huffman";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";

interface Props {
  frequencies: Map<number, number>;
  codes: Map<number, string>;
  totalBytes: number;
}

export const FrequencyTable = ({ frequencies, codes, totalBytes }: Props) => {
  const [filter, setFilter] = useState("");

  const rows = useMemo(() => {
    const entries = Array.from(frequencies.entries()).map(([byte, freq]) => ({
      byte,
      freq,
      code: codes.get(byte) ?? "",
      pct: (freq / totalBytes) * 100,
    }));
    entries.sort((a, b) => b.freq - a.freq);
    if (!filter.trim()) return entries;
    const f = filter.toLowerCase();
    return entries.filter(
      (r) =>
        formatSymbol(r.byte).toLowerCase().includes(f) ||
        r.byte.toString().includes(f) ||
        r.code.includes(f)
    );
  }, [frequencies, codes, totalBytes, filter]);

  const maxFreq = rows[0]?.freq ?? 1;

  return (
    <div className="flex h-full flex-col gap-3">
      <Input
        placeholder="Filter symbols, bytes, or codes…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="h-9"
      />
      <ScrollArea className="h-[420px] rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
            <tr className="text-left">
              <th className="px-3 py-2 font-medium text-muted-foreground">Symbol</th>
              <th className="px-3 py-2 font-medium text-muted-foreground">Byte</th>
              <th className="px-3 py-2 font-medium text-muted-foreground">Frequency</th>
              <th className="px-3 py-2 font-medium text-muted-foreground">%</th>
              <th className="px-3 py-2 font-medium text-muted-foreground">Huffman Code</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.byte}
                className="border-t border-border/50 transition-colors hover:bg-muted/40"
              >
                <td className="px-3 py-2 font-mono">{formatSymbol(r.byte)}</td>
                <td className="px-3 py-2 font-mono text-muted-foreground">{r.byte}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{r.freq.toLocaleString()}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${(r.freq / maxFreq) * 100}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 font-mono text-muted-foreground">
                  {r.pct.toFixed(2)}
                </td>
                <td className="px-3 py-2 font-mono text-primary">{r.code}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                  No symbols match the filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </ScrollArea>
    </div>
  );
};
