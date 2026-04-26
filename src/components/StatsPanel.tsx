interface Stat {
  label: string;
  value: string;
  hint?: string;
}

export const StatsPanel = ({ stats }: { stats: Stat[] }) => {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-lg border bg-card p-4 transition-colors hover:bg-muted/30"
        >
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {s.label}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
            {s.value}
          </p>
          {s.hint && (
            <p className="mt-1 text-xs text-muted-foreground">{s.hint}</p>
          )}
        </div>
      ))}
    </div>
  );
};
