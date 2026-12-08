import { useEffect, useState } from "react";
import { Check, Database, FileText, FolderOpen, HardDrive } from "lucide-react";
import { openPath } from "@tauri-apps/plugin-opener";
import { api, type HistoryEntry, type SourceInfo } from "@/lib/api";
import { useStore } from "@/store";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { editorBridge } from "@/features/editor/SqlEditor";
import { focusSchemaFilter } from "@/features/sidebar/Sidebar";
import { openDuckdbFile, openSource } from "@/features/toolbar/Toolbar";
import { copyText } from "@/lib/format";
import { keyLabel } from "@/lib/utils";
import { setThemePref, THEME_LABEL } from "@/lib/theme";
import { expandSidebar, toggleSidebar } from "@/lib/sidebar";

function ago(ts: number) {
  const s = Date.now() / 1000 - ts;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

function isCurrent(source: SourceInfo | null, kind: string, key?: string) {
  if (!source || source.kind !== kind) return false;
  if (source.kind === "configured") return source.name === key;
  if (source.kind === "file") return source.path === key;
  return true;
}

export function CommandPalette() {
  const open = useStore((s) => s.paletteOpen);
  const mode = useStore((s) => s.paletteMode);
  const setOpen = useStore((s) => s.setPalette);
  const source = useStore((s) => s.source);
  const connections = useStore((s) => s.connections);
  const recents = useStore((s) => s.recents);
  const sourcesKey = useStore((s) => s.config?.keybindings.sources ?? "Shift-Mod-o");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open && mode === "all") void api.history(300).then(setHistory);
  }, [open, mode]);
  // Switching between the full palette and the sources list starts a fresh search.
  useEffect(() => setSearch(""), [open, mode]);
  const sourcesOnly = mode === "sources";

  const act = (f: () => void | Promise<unknown>) => () => {
    setOpen(false);
    void f();
  };
  const s = useStore.getState();
  const tab = s.tabs[s.active];

  // cmdk matches on `value`; the "source" prefix lets "source md" find a connection.
  const mark = (on: boolean) => (on ? <Check className="ml-auto size-3.5" /> : null);
  const sourceItems = () => (
    <CommandGroup heading="Sources">
      {connections.map((name) => (
        <CommandItem
          key={`c:${name}`}
          value={`source connection ${name}`}
          className="py-1 text-xs"
          onSelect={act(() => openSource({ kind: "configured", name }))}
        >
          <Database className="size-3.5" />
          {name}
          {mark(isCurrent(source, "configured", name))}
        </CommandItem>
      ))}
      {recents.map((path) => (
        <CommandItem
          key={`f:${path}`}
          value={`source file ${path}`}
          className="py-1 text-xs"
          title={path}
          onSelect={act(() => openSource({ kind: "file", path }))}
        >
          <HardDrive className="size-3.5" />
          <span className="shrink-0">{path.split("/").pop()}</span>
          <span className="min-w-0 truncate text-muted-foreground">{path}</span>
          {mark(isCurrent(source, "file", path))}
        </CommandItem>
      ))}
      <CommandItem value="source open duckdb file" className="py-1 text-xs" onSelect={act(openDuckdbFile)}>
        <FolderOpen className="size-3.5" />
        Open DuckDB file...
      </CommandItem>
      <CommandItem value="source no database files only memory" className="py-1 text-xs" onSelect={act(() => openSource({ kind: "memory" }))}>
        <FileText className="size-3.5" />
        No database (files only)
        {mark(isCurrent(source, "memory"))}
      </CommandItem>
    </CommandGroup>
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen} className="top-[15%] max-w-2xl translate-y-0 text-xs">
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder={sourcesOnly ? "Switch to a connection or database file..." : "Type a command or search history..."}
        className="h-8 text-xs"
      />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>No results.</CommandEmpty>
        {sourcesOnly && sourceItems()}
        {!sourcesOnly && (
          <CommandGroup heading="Actions">
            <CommandItem className="py-1 text-xs" onSelect={act(() => api.newTab())}>
              New tab<CommandShortcut>Cmd+T</CommandShortcut>
            </CommandItem>
            <CommandItem className="py-1 text-xs" onSelect={act(() => tab && api.closeTab(tab.id))}>
              Close tab<CommandShortcut>Cmd+W</CommandShortcut>
            </CommandItem>
            <CommandItem className="py-1 text-xs" onSelect={act(() => tab && api.setStatsOpen(tab.id, !tab.stats_open))}>
              Toggle column stats<CommandShortcut>Cmd+I</CommandShortcut>
            </CommandItem>
            <CommandItem className="py-1 text-xs" onSelect={act(toggleSidebar)}>
              Toggle sidebar<CommandShortcut>Cmd+B</CommandShortcut>
            </CommandItem>
            <CommandItem
              className="py-1 text-xs"
              onSelect={act(() => {
                expandSidebar();
                setTimeout(focusSchemaFilter, 50);
              })}
            >
              Filter schema<CommandShortcut>Cmd+P</CommandShortcut>
            </CommandItem>
            {(["system", "light", "dark"] as const).map((t) => (
              <CommandItem key={t} className="py-1 text-xs" onSelect={act(() => setThemePref(t))}>
                Theme: {THEME_LABEL[t]}
              </CommandItem>
            ))}
            <CommandItem className="py-1 text-xs" onSelect={act(() => setOpen(true, "sources"))}>
              Switch database...
              <CommandShortcut>{keyLabel(sourcesKey)}</CommandShortcut>
            </CommandItem>
            {tab?.executed_sql && (
              <CommandItem className="py-1 text-xs" onSelect={act(() => copyText(tab.executed_sql ?? ""))}>
                Copy executed SQL
              </CommandItem>
            )}
            {tab?.truncated && (
              <CommandItem className="py-1 text-xs" onSelect={act(() => api.countRows(tab.id))}>
                Count all rows
              </CommandItem>
            )}
            <CommandItem className="py-1 text-xs" onSelect={act(() => openPath(s.queryFile))}>
              Open query.sql
            </CommandItem>
          </CommandGroup>
        )}
        {!sourcesOnly && sourceItems()}
        {!sourcesOnly && history.length > 0 && (
          <CommandGroup heading="History (replaces the editor text; Cmd+Z undoes)">
            {history.map((h, i) => (
              <CommandItem key={i} value={`${h.sql} #${i}`} className="py-1 font-mono text-xs" onSelect={act(() => editorBridge.replaceAll(h.sql))}>
                <span className="truncate">{h.sql.replace(/\s+/g, " ").slice(0, 160)}</span>
                <CommandShortcut className="font-sans">
                  {h.origin !== "user" ? `${h.origin} ` : ""}
                  {ago(h.ts)}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
