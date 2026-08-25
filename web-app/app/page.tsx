"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SHOW_WINDOW_TITLE_BAR } from "./nimbus-config";

type TabId = "foundations" | "controls" | "data" | "feedback" | "dialogs";
type DialogId = "info" | "confirm" | "file" | "color" | null;
type PreviewLanguage = "en" | "ko";
type SortKey = "component" | "status" | "owner" | "updated";
type ComponentRow = Record<SortKey, string>;
type ContextMenuPosition = { x: number; y: number };
type InternalWindowId = "inspector" | "preview";
type InternalWindowState = {
  closed: boolean;
  maximized: boolean;
  minimized: boolean;
  position: { x: number; y: number } | null;
};

const tabs: Array<{ id: TabId; label: string; shortcut: string }> = [
  { id: "foundations", label: "Foundations", shortcut: "F" },
  { id: "controls", label: "Controls", shortcut: "C" },
  { id: "data", label: "Data views", shortcut: "D" },
  { id: "feedback", label: "Feedback", shortcut: "B" },
  { id: "dialogs", label: "Dialogs", shortcut: "L" },
];

const appMenus = [
  { label: "File", items: ["New workspace", "Open…", "Save", "Exit"] },
  { label: "Edit", items: ["Undo", "Redo", "Preferences…"] },
  { label: "Help", items: ["Nimbus guide", "About"] },
] as const;

const palette = [
  ["Canvas", "#D6D9DF", "canvas"],
  ["Surface", "#FFFFFF", "surface"],
  ["Base", "#33628C", "base"],
  ["Focus", "#73A4D1", "focus"],
  ["Selection", "#39698A", "selection"],
  ["Progress", "#BF6204", "progress"],
  ["Blue grey", "#A9B0BE", "blue-grey"],
  ["Success", "#2A7849", "success"],
  ["Information", "#325B95", "information"],
  ["Warning", "#996D19", "warning"],
  ["Danger", "#9D3A3A", "danger"],
  ["Text", "#000000", "text"],
] as const;

const rows: ComponentRow[] = [
  { component: "Button hierarchy", status: "Ready", owner: "D. Kim", updated: "Today" },
  { component: "Form validation", status: "In review", owner: "A. Park", updated: "Yesterday" },
  { component: "Table styling", status: "Ready", owner: "M. Lee", updated: "Jul 28" },
  { component: "Empty states", status: "Draft", owner: "J. Choi", updated: "Jul 25" },
];

const notices = [
  { icon: "✓", title: "Success", detail: "All changes have been saved.", tone: "success" },
  { icon: "i", title: "Information", detail: "A new version is available.", tone: "information" },
  { icon: "!", title: "Warning", detail: "This is a visual design-system demo.", tone: "warning" },
  { icon: "×", title: "Error", detail: "Connection could not be verified.", tone: "danger" },
];

function NimbusButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`nimbus-button ${className}`} {...props}>
      {children}
    </button>
  );
}

function NimbusSelect({
  children,
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`nimbus-select-shell ${className}`}>
      <select className="nimbus-select" {...props}>
        {children}
      </select>
      <span className="nimbus-select-arrow" aria-hidden="true">▼</span>
    </span>
  );
}

function NimbusSpinner({ initialValue = 0 }: { initialValue?: number }) {
  const [value, setValue] = useState(String(initialValue));

  const stepValue = (amount: number) => {
    const currentValue = Number(value);
    setValue(String((Number.isFinite(currentValue) ? currentValue : 0) + amount));
  };

  return (
    <span className="nimbus-spinner">
      <input
        className="nimbus-spinner-input"
        type="number"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <span className="nimbus-spinner-buttons">
        <button className="nimbus-spinner-step" type="button" aria-label="Increase quantity" onClick={() => stepValue(1)}>▲</button>
        <button className="nimbus-spinner-step" type="button" aria-label="Decrease quantity" onClick={() => stepValue(-1)}>▼</button>
      </span>
    </span>
  );
}

function Fieldset({
  legend,
  children,
  className = "",
}: {
  legend: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={`nimbus-fieldset ${className}`}>
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("foundations");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogId>(null);
  const [dialogLanguage, setDialogLanguage] = useState<PreviewLanguage>("en");
  const [contextOpen, setContextOpen] = useState(false);
  const [contextLanguage, setContextLanguage] = useState<PreviewLanguage>("en");
  const [contextMenuPosition, setContextMenuPosition] = useState<ContextMenuPosition>({ x: 0, y: 0 });
  const [treeOpen, setTreeOpen] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("component");
  const [sortAscending, setSortAscending] = useState(true);
  const [accent, setAccent] = useState("#33628C");
  const [saved, setSaved] = useState(false);
  const [gridEnabled, setGridEnabled] = useState(true);
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [viewMode, setViewMode] = useState("Desktop");
  const [dialogOpener, setDialogOpener] = useState<HTMLElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const contextOpenerRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuOpenerRef = useRef<HTMLButtonElement | null>(null);

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      const result = a[sortKey].localeCompare(b[sortKey]);
      return sortAscending ? result : -result;
    });
  }, [sortKey, sortAscending]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setDialog(null);
        setContextOpen(false);
      }
      if (event.altKey) {
        const match = tabs.find((tab) => tab.shortcut.toLowerCase() === event.key.toLowerCase());
        if (match) {
          event.preventDefault();
          setActiveTab(match.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!contextOpen) return;
    contextOpenerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      const menu = contextMenuRef.current;
      if (!menu) return;
      const bounds = menu.getBoundingClientRect();
      setContextMenuPosition((position) => {
        const x = Math.min(Math.max(4, position.x), Math.max(4, window.innerWidth - bounds.width - 4));
        const y = Math.min(Math.max(4, position.y), Math.max(4, window.innerHeight - bounds.height - 4));
        return x === position.x && y === position.y ? position : { x, y };
      });
      menu.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      contextOpenerRef.current?.focus();
    };
  }, [contextOpen]);

  useEffect(() => {
    if (!openMenu) return;
    const frame = window.requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      menuOpenerRef.current?.focus();
    };
  }, [openMenu]);

  const chooseSort = (key: SortKey) => {
    if (sortKey === key) setSortAscending((value) => !value);
    else {
      setSortKey(key);
      setSortAscending(true);
    }
  };

  const showDialog = (id: Exclude<DialogId, null>, language: PreviewLanguage = "en") => {
    const activeElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDialogOpener(
      activeElement && menuRef.current?.contains(activeElement)
        ? menuOpenerRef.current
        : activeElement,
    );
    setDialogLanguage(language);
    setDialog(id);
  };

  const openContextAt = (event: React.MouseEvent<HTMLElement>, language: PreviewLanguage = "en") => {
    const hasPointerCoordinates = event.clientX !== 0 || event.clientY !== 0;
    const targetBounds = event.currentTarget.getBoundingClientRect();
    setContextMenuPosition({
      x: hasPointerCoordinates ? event.clientX : targetBounds.left,
      y: hasPointerCoordinates ? event.clientY : targetBounds.bottom,
    });
    setContextLanguage(language);
    setContextOpen(true);
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let targetIndex: number | null = null;
    if (event.key === "ArrowRight") targetIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") targetIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") targetIndex = 0;
    else if (event.key === "End") targetIndex = tabs.length - 1;
    if (targetIndex === null) return;
    event.preventDefault();
    setActiveTab(tabs[targetIndex].id);
    document.getElementById(`tab-${tabs[targetIndex].id}`)?.focus();
  };

  return (
    <main
      className={`desktop-stage ${gridEnabled ? "grid-enabled" : ""}`}
      style={{ "--nimbus-accent": accent } as React.CSSProperties}
    >
      <section
        className={`app-window view-${viewMode.toLowerCase()} ${SHOW_WINDOW_TITLE_BAR ? "" : "without-title-bar"} ${previewEnabled ? "preview-enabled" : ""}`}
        data-window-title-bar={SHOW_WINDOW_TITLE_BAR ? "visible" : "hidden"}
        aria-label="Nimbus Swing Design System web application"
        aria-hidden={dialog ? true : undefined}
        inert={dialog ? true : undefined}
      >
        {SHOW_WINDOW_TITLE_BAR && (
          <header className="title-bar">
            <div className="app-identity">
              <span className="java-mark" aria-hidden="true">N</span>
              <span>Nimbus Swing Design System</span>
            </div>
            <div className="window-controls" aria-hidden="true">
              <span>—</span><span>□</span><span>×</span>
            </div>
          </header>
        )}

        <nav className="menu-bar" aria-label="Application menu">
          {appMenus.map(({ label, items }) => (
            <div className="menu-wrap" key={label}>
              <button
                className="menu-trigger"
                id={`menu-trigger-${label.toLowerCase()}`}
                aria-haspopup="menu"
                aria-controls={`menu-${label.toLowerCase()}`}
                aria-expanded={openMenu === label}
                onClick={(event) => {
                  menuOpenerRef.current = event.currentTarget;
                  setOpenMenu(openMenu === label ? null : label);
                }}
              >
                {label}
              </button>
              {openMenu === label && (
                <div
                  id={`menu-${label.toLowerCase()}`}
                  ref={menuRef}
                  className="drop-menu"
                  role="menu"
                  aria-labelledby={`menu-trigger-${label.toLowerCase()}`}
                  onKeyDown={(event) => {
                    const menuItems = Array.from(
                      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
                    );
                    const current = menuItems.indexOf(document.activeElement as HTMLButtonElement);
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      menuItems[(current + 1 + menuItems.length) % menuItems.length]?.focus();
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      menuItems[(current - 1 + menuItems.length) % menuItems.length]?.focus();
                    } else if (event.key === "Home") {
                      event.preventDefault();
                      menuItems[0]?.focus();
                    } else if (event.key === "End") {
                      event.preventDefault();
                      menuItems.at(-1)?.focus();
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      setOpenMenu(null);
                    }
                  }}
                >
                  {items.map((item, index) => (
                    <button
                      role="menuitem"
                      key={item}
                      className={index === items.length - 1 ? "menu-last" : ""}
                      onClick={() => {
                        if (item === "Open…") showDialog("file");
                        if (item === "About") showDialog("info");
                        if (item === "Save") {
                          setSaved(true);
                          window.setTimeout(() => setSaved(false), 1600);
                        }
                        setOpenMenu(null);
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="tool-bar" role="toolbar" aria-label="Main tools">
          <NimbusButton className="tool-primary" title="Create a new workspace">New</NimbusButton>
          <NimbusButton onClick={() => showDialog("file")} title="Open file chooser">Open</NimbusButton>
          <NimbusButton onClick={() => setSaved(true)} title="Save this mock workspace">Save</NimbusButton>
          <span className="tool-separator" />
          <button
            className={`toggle-tool ${gridEnabled ? "active" : ""}`}
            aria-pressed={gridEnabled}
            onClick={() => setGridEnabled((value) => !value)}
          >
            Grid
          </button>
          <button
            className={`toggle-tool ${previewEnabled ? "active" : ""}`}
            aria-pressed={previewEnabled}
            onClick={() => setPreviewEnabled((value) => !value)}
          >
            Preview
          </button>
          <span className="tool-separator" />
          <label htmlFor="viewport-select">View:</label>
          <NimbusSelect
            id="viewport-select"
            value={viewMode}
            onChange={(event) => setViewMode(event.target.value)}
          >
            <option>Desktop</option>
            <option>Tablet</option>
            <option>Mobile</option>
          </NimbusSelect>
        </div>

        <section className="page-head">
          <div>
            <h1>Nimbus component showcase</h1>
            <p>A faithful web interpretation of Java Swing&apos;s Nimbus Look &amp; Feel.</p>
          </div>
          <NimbusButton className="hero-action" onClick={() => showDialog("info")}>
            Primary action
          </NimbusButton>
        </section>

        <div className="tab-strip">
          <div className="tab-scroller">
            <div className="tab-list" role="tablist" aria-label="Design system sections">
              {tabs.map((tab, index) => (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  role="tab"
                  data-testid={`tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <u>{tab.label.slice(0, 1)}</u>{tab.label.slice(1)}
                </button>
              ))}
              <div className="tab-divider" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="content-area">
          {activeTab === "foundations" && <FoundationsPanel />}
          {activeTab === "controls" && <ControlsPanel />}
          {activeTab === "data" && (
            <DataPanel
              treeOpen={treeOpen}
              setTreeOpen={setTreeOpen}
              rows={sortedRows}
              sortKey={sortKey}
              sortAscending={sortAscending}
              chooseSort={chooseSort}
              openContext={openContextAt}
            />
          )}
          {activeTab === "feedback" && (
            <FeedbackPanel />
          )}
          {activeTab === "dialogs" && (
            <DialogsPanel
              openDialog={(id) => showDialog(id, "ko")}
              openContext={(event) => openContextAt(event, "ko")}
            />
          )}
        </div>

        <footer className="status-bar">
          <span>Ready <b>•</b> Nimbus Look &amp; Feel</span>
          <span>React catalog <b>•</b> {activeTab} <b>•</b> {viewMode}</span>
        </footer>
      </section>

      {saved && <div className="save-toast" role="status">✓ Workspace saved</div>}

      {contextOpen && (
        <div className="context-shade" onClick={() => setContextOpen(false)}>
          <div
            id="context-menu"
            ref={contextMenuRef}
            className="context-menu"
            role="menu"
            aria-label={contextLanguage === "ko" ? "컴포넌트 작업" : "Component actions"}
            lang={contextLanguage}
            style={{ left: contextMenuPosition.x, top: contextMenuPosition.y }}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              const items = Array.from(
                contextMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
              );
              const current = items.indexOf(document.activeElement as HTMLButtonElement);
              if (event.key === "ArrowDown") {
                event.preventDefault();
                items[(current + 1 + items.length) % items.length]?.focus();
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                items[(current - 1 + items.length) % items.length]?.focus();
              } else if (event.key === "Home") {
                event.preventDefault();
                items[0]?.focus();
              } else if (event.key === "End") {
                event.preventDefault();
                items.at(-1)?.focus();
              } else if (event.key === "Escape") {
                event.preventDefault();
                setContextOpen(false);
              }
            }}
          >
            <button role="menuitem" onClick={() => setContextOpen(false)}>{contextLanguage === "ko" ? "컴포넌트 열기" : "Open component"}</button>
            <button role="menuitem" onClick={() => setContextOpen(false)}>{contextLanguage === "ko" ? "복제" : "Duplicate"}</button>
            <hr />
            <button role="menuitem" onClick={() => setContextOpen(false)}>{contextLanguage === "ko" ? "보관" : "Archive"}</button>
          </div>
        </div>
      )}

      {dialog && (
        <NimbusDialog
          type={dialog}
          language={dialogLanguage}
          accent={accent}
          setAccent={setAccent}
          restoreFocusTo={dialogOpener}
          onClose={() => setDialog(null)}
        />
      )}
    </main>
  );
}

function FoundationsPanel() {
  return (
    <section id="panel-foundations" role="tabpanel" aria-labelledby="tab-foundations" className="foundation-panel">
      <Fieldset legend="Color foundations" className="palette-fieldset">
        <div className="palette-grid">
          {palette.map(([name, value, tone]) => (
            <article className={`swatch swatch-${tone}`} key={name}>
              <strong>{name}</strong>
              <code>{value}</code>
            </article>
          ))}
        </div>
      </Fieldset>
      <div className="foundation-bottom">
        <Fieldset legend="Typography">
          <div className="type-specimens">
            <p className="type-page">Page title · 20 Bold</p>
            <p className="type-section">Section title · 14 Bold</p>
            <p className="type-strong">Body strong · 12 Bold</p>
            <p>Body · 12 Regular</p>
            <p className="type-caption">Caption · 11 Regular</p>
          </div>
        </Fieldset>
        <Fieldset legend="4 px spacing rhythm">
          <div className="spacing-list">
            {[4, 8, 12, 16, 24, 32].map((space, index) => (
              <div className="spacing-row" key={space}>
                <span>Space {index + 1} · {space} px</span>
                <i style={{ width: `${space * 4}px` }} />
              </div>
            ))}
          </div>
        </Fieldset>
        <Fieldset legend="Component states">
          <div className="state-stack">
            <NimbusButton>Default</NimbusButton>
            <NimbusButton disabled>Disabled</NimbusButton>
            <button className="nimbus-button selected-button" aria-pressed="true">Selected</button>
            <input className="nimbus-input" defaultValue="Editable input" aria-label="Editable input" />
            <input className="nimbus-input read-only" defaultValue="Read-only input" readOnly aria-label="Read-only input" />
            <label className="check-row disabled-control"><input type="checkbox" defaultChecked disabled /><span>Unavailable option</span></label>
          </div>
        </Fieldset>
      </div>
    </section>
  );
}

function ControlsPanel() {
  return (
    <section id="panel-controls" role="tabpanel" aria-labelledby="tab-controls" className="two-column">
      <Fieldset legend="Text input">
        <form className="input-form" onSubmit={(event) => event.preventDefault()}>
          <label><span>Name</span><input className="nimbus-input" data-testid="name-input" defaultValue="Morgan Lee" /></label>
          <label><span>Email</span><input className="nimbus-input" type="email" defaultValue="morgan@example.com" /></label>
          <label><span>Password</span><input className="nimbus-input" type="password" defaultValue="demopass" /></label>
          <label><span>Role</span><NimbusSelect data-testid="role-select" defaultValue="Designer"><option>Designer</option><option>Developer</option><option>Manager</option></NimbusSelect></label>
          <label><span>Date</span><input className="nimbus-input" type="text" defaultValue="2026-07-30" /></label>
          <label><span>Quantity</span><NimbusSpinner /></label>
          <label className="notes-field"><span>Notes</span><textarea className="nimbus-input" defaultValue={"Multiline text area\nwith scroll support."} /></label>
        </form>
      </Fieldset>
      <div className="selection-stack">
        <Fieldset legend="Options">
          <label className="check-row"><input type="checkbox" defaultChecked /><span>Enable notifications</span></label>
          <label className="check-row"><input type="checkbox" /><span>Keep workspace private</span></label>
          <label className="check-row disabled-control"><input type="checkbox" defaultChecked disabled /><span>Unavailable option</span></label>
        </Fieldset>
        <Fieldset legend="Plan">
          {["Starter", "Professional", "Enterprise"].map((plan) => (
            <label className="check-row" key={plan}>
              <input type="radio" name="plan" defaultChecked={plan === "Professional"} />
              <span>{plan}</span>
            </label>
          ))}
        </Fieldset>
        <Fieldset legend="Buttons & slider">
          <div className="button-row">
            <NimbusButton>Default</NimbusButton>
            <NimbusButton>Secondary</NimbusButton>
            <NimbusButton disabled>Disabled</NimbusButton>
          </div>
          <input className="nimbus-range" aria-label="Example slider" type="range" defaultValue="65" />
        </Fieldset>
      </div>
    </section>
  );
}

function DataPanel({
  treeOpen,
  setTreeOpen,
  rows,
  sortKey,
  sortAscending,
  chooseSort,
  openContext,
}: {
  treeOpen: boolean;
  setTreeOpen: (value: boolean) => void;
  rows: ComponentRow[];
  sortKey: SortKey;
  sortAscending: boolean;
  chooseSort: (key: SortKey) => void;
  openContext: (event: React.MouseEvent<HTMLElement>) => void;
}) {
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const activities = [
    ["saved", "✓", "Saved workspace settings", "2 min"],
    ["preview", "↗", "Updated preview device", "18 min"],
    ["imported", "+", "Imported sample data", "1 hr"],
  ] as const;

  return (
    <section id="panel-data" role="tabpanel" aria-labelledby="tab-data" className="data-layout">
      <aside className="tree-pane">
        <h2>Project explorer</h2>
        <div className="tree-surface" role="tree" aria-label="Project files">
          <button role="treeitem" aria-selected="false" aria-expanded={treeOpen} onClick={() => setTreeOpen(!treeOpen)}>
            <span className="disclosure">{treeOpen ? "▼" : "▶"}</span><span className="folder-icon" /> Workspace
          </button>
          {treeOpen && (
            <div role="group" className="tree-children">
              <div role="treeitem" aria-selected="false"><span className="disclosure">▶</span><span className="folder-icon" /> Nimbus web</div>
              <div role="treeitem" aria-selected="false"><span className="disclosure ghost">▶</span><span className="file-icon" /> Archived</div>
            </div>
          )}
        </div>
      </aside>
      <div className="splitter" aria-hidden="true"><i /></div>
      <div className="table-pane">
        <div className="table-scroll">
          <table
            data-testid="component-table"
            aria-label="Component status"
            tabIndex={0}
            onContextMenu={(event) => {
              event.preventDefault();
              event.currentTarget.focus();
              openContext(event);
            }}
          >
            <thead>
              <tr>
                {(["component", "status", "owner", "updated"] as SortKey[]).map((key) => (
                  <th
                    key={key}
                    aria-sort={sortKey === key ? (sortAscending ? "ascending" : "descending") : undefined}
                  >
                    <button onClick={() => chooseSort(key)}>
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                      {sortKey === key && <span aria-label={sortAscending ? "ascending" : "descending"}>{sortAscending ? " ▲" : " ▼"}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.component}
                  aria-selected={selectedRow === row.component}
                  tabIndex={0}
                  onClick={() => setSelectedRow(row.component)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedRow(row.component);
                    }
                  }}
                >
                  <td>{row.component}</td>
                  <td>{row.status}</td>
                  <td>{row.owner}</td>
                  <td>{row.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Fieldset legend="Recent activity" className="activity-panel">
          <ul role="listbox" aria-label="Recent activity">
            {activities.map(([id, icon, label, time]) => (
              <li
                key={id}
                role="option"
                aria-selected={selectedActivity === id}
                tabIndex={0}
                onClick={() => setSelectedActivity(id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedActivity(id);
                  }
                }}
              >
                <span>{icon}</span> {label} <time>{time}</time>
              </li>
            ))}
          </ul>
        </Fieldset>
      </div>
    </section>
  );
}

function FeedbackPanel() {
  const [scrollPosition, setScrollPosition] = useState(50);
  const [isScrollThumbDragging, setIsScrollThumbDragging] = useState(false);
  const [animationFps, setAnimationFps] = useState<number | null>(null);
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const scrollThumbRef = useRef<HTMLSpanElement>(null);
  const dragOffsetRef = useRef(0);

  useEffect(() => {
    let frameId = 0;
    let frameCount = 0;
    let sampleStarted = performance.now();
    const measureAnimationFrame = (timestamp: number) => {
      frameCount++;
      const elapsed = timestamp - sampleStarted;
      if (elapsed >= 1000) {
        setAnimationFps(Math.round((frameCount * 1000) / elapsed));
        frameCount = 0;
        sampleStarted = timestamp;
      }
      frameId = window.requestAnimationFrame(measureAnimationFrame);
    };
    frameId = window.requestAnimationFrame(measureAnimationFrame);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const clampScrollPosition = (value: number) => Math.min(100, Math.max(0, value));
  const moveScrollbar = (delta: number) => {
    setScrollPosition((current) => clampScrollPosition(current + delta));
  };
  const updateScrollbarFromPointer = (clientX: number, dragOffset: number) => {
    const track = scrollTrackRef.current;
    if (!track) return;
    const bounds = track.getBoundingClientRect();
    const thumbWidth = scrollThumbRef.current?.getBoundingClientRect().width ?? bounds.width * 0.27;
    const travel = bounds.width - thumbWidth;
    if (travel <= 0) return;
    setScrollPosition(clampScrollPosition(((clientX - bounds.left - dragOffset) / travel) * 100));
  };
  const handleScrollbarKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => {
    let nextPosition: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextPosition = scrollPosition - 10;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") nextPosition = scrollPosition + 10;
    else if (event.key === "PageDown") nextPosition = scrollPosition + 25;
    else if (event.key === "PageUp") nextPosition = scrollPosition - 25;
    else if (event.key === "Home") nextPosition = 0;
    else if (event.key === "End") nextPosition = 100;
    if (nextPosition === null) return;
    event.preventDefault();
    setScrollPosition(clampScrollPosition(nextPosition));
  };

  return (
    <section id="panel-feedback" role="tabpanel" aria-labelledby="tab-feedback" className="two-column">
      <Fieldset legend="Progress indicators">
        <div className="progress-stack">
          <label>Upload progress</label>
          <div className="progress-track" role="progressbar" aria-label="Upload progress" aria-valuenow={72} aria-valuemin={0} aria-valuemax={100}>
            <span className="progress-fill" style={{ width: "72%" }} />
            <span className="progress-value">72%</span>
          </div>
          <div className="progress-label-row">
            <label>Background task</label>
            <span className="animation-fps" aria-label="Background task animation frames per second">
              FPS: {animationFps ?? "--"}
            </span>
          </div>
          <div className="progress-track indeterminate" role="progressbar" aria-label="Background task in progress">
            <span className="progress-indeterminate-pattern" aria-hidden="true">
              {Array.from({ length: 24 }, (_, index) => <i key={index} />)}
            </span>
          </div>
          <label>Horizontal scroll bar</label>
          <div className="fake-scrollbar" role="group" aria-label="Horizontal scrollbar">
            <button
              className="scroll-arrow scroll-arrow-left"
              aria-label="Scroll left"
              disabled={scrollPosition === 0}
              onClick={() => moveScrollbar(-10)}
            >
              <span aria-hidden="true">◀</span>
            </button>
            <div
              className="scroll-track"
              ref={scrollTrackRef}
              onPointerDown={(event) => {
                event.preventDefault();
                const bounds = event.currentTarget.getBoundingClientRect();
                const thumbWidth = scrollThumbRef.current?.getBoundingClientRect().width ?? bounds.width * 0.27;
                updateScrollbarFromPointer(event.clientX, thumbWidth / 2);
              }}
            >
              <span
                className="scroll-thumb"
                ref={scrollThumbRef}
                role="slider"
                tabIndex={0}
                aria-label="Horizontal scroll position"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(scrollPosition)}
                data-dragging={isScrollThumbDragging ? "true" : undefined}
                style={{
                  left: `${scrollPosition}%`,
                  transform: `translateX(-${scrollPosition}%)`,
                }}
                onKeyDown={handleScrollbarKeyDown}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  dragOffsetRef.current = event.clientX - event.currentTarget.getBoundingClientRect().left;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setIsScrollThumbDragging(true);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    updateScrollbarFromPointer(event.clientX, dragOffsetRef.current);
                  }
                }}
                onPointerUp={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                  setIsScrollThumbDragging(false);
                }}
                onPointerCancel={() => setIsScrollThumbDragging(false)}
                onLostPointerCapture={() => setIsScrollThumbDragging(false)}
              />
            </div>
            <button
              className="scroll-arrow scroll-arrow-right"
              aria-label="Scroll right"
              disabled={scrollPosition === 100}
              onClick={() => moveScrollbar(10)}
            >
              <span aria-hidden="true">▶</span>
            </button>
          </div>
          <p className="muted-copy">Determinate, indeterminate and scroll feedback use the native Nimbus orange accent.</p>
        </div>
      </Fieldset>
      <Fieldset legend="Messages">
        <div className="notice-stack">
          {notices.map((notice) => (
            <article className={`notice notice-${notice.tone}`} key={notice.title}>
              <h3><span>{notice.icon}</span> {notice.title}</h3>
              <p>{notice.detail}</p>
            </article>
          ))}
        </div>
      </Fieldset>
    </section>
  );
}

function DialogsPanel({ openDialog, openContext }: { openDialog: (id: Exclude<DialogId, null>) => void; openContext: (event: React.MouseEvent<HTMLElement>) => void }) {
  return (
    <section id="panel-dialogs" role="tabpanel" aria-labelledby="tab-dialogs" className="two-column korean-preview" lang="ko">
      <Fieldset legend="대화상자 및 메뉴 예제">
        <p>각 버튼은 표준 Nimbus 대화상자의 웹 재현을 엽니다.</p>
        <div className="dialog-buttons">
          <NimbusButton onClick={() => openDialog("info")}>정보 메시지</NimbusButton>
          <NimbusButton onClick={() => openDialog("confirm")}>확인 메시지</NimbusButton>
          <NimbusButton onClick={() => openDialog("file")}>파일 선택기 열기</NimbusButton>
          <NimbusButton onClick={() => openDialog("color")}>색상 선택기 열기</NimbusButton>
          <NimbusButton onClick={openContext}>컨텍스트 메뉴 열기</NimbusButton>
        </div>
        <p className="muted-copy">도움말: 데이터 보기 탭의 표를 마우스 오른쪽 버튼으로 눌러도 같은 메뉴가 열립니다.</p>
      </Fieldset>
      <Fieldset legend="내부 창" className="desktop-fieldset">
        <InternalDesktop />
      </Fieldset>
    </section>
  );
}

function InternalDesktop() {
  const desktopRef = useRef<HTMLDivElement>(null);
  const windowRefs = useRef<Record<InternalWindowId, HTMLElement | null>>({ inspector: null, preview: null });
  const dragRef = useRef<{
    id: InternalWindowId;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [activeWindow, setActiveWindow] = useState<InternalWindowId>("preview");
  const [windows, setWindows] = useState<Record<InternalWindowId, InternalWindowState>>({
    inspector: { closed: false, maximized: false, minimized: false, position: null },
    preview: { closed: false, maximized: false, minimized: false, position: null },
  });

  const updateWindow = (id: InternalWindowId, update: Partial<InternalWindowState>) => {
    setWindows((current) => ({ ...current, [id]: { ...current[id], ...update } }));
  };

  const beginDrag = (event: React.PointerEvent<HTMLElement>, id: InternalWindowId) => {
    if (event.button !== 0 || windows[id].maximized) return;
    const desktop = desktopRef.current;
    const internalWindow = windowRefs.current[id];
    if (!desktop || !internalWindow) return;
    event.preventDefault();
    setActiveWindow(id);
    const desktopBounds = desktop.getBoundingClientRect();
    const windowBounds = internalWindow.getBoundingClientRect();
    dragRef.current = {
      id,
      pointerId: event.pointerId,
      offsetX: event.clientX - windowBounds.left,
      offsetY: event.clientY - windowBounds.top,
    };
    updateWindow(id, {
      position: { x: windowBounds.left - desktopBounds.left, y: windowBounds.top - desktopBounds.top },
    });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const dragWindow = (event: React.PointerEvent<HTMLElement>, id: InternalWindowId) => {
    const drag = dragRef.current;
    const desktop = desktopRef.current;
    const internalWindow = windowRefs.current[id];
    if (!drag || drag.id !== id || drag.pointerId !== event.pointerId || !desktop || !internalWindow) return;
    const desktopBounds = desktop.getBoundingClientRect();
    const maxX = Math.max(0, desktopBounds.width - internalWindow.offsetWidth);
    const visibleHeight = windows[id].minimized ? 27 : internalWindow.offsetHeight;
    const maxY = Math.max(0, desktopBounds.height - visibleHeight);
    updateWindow(id, {
      position: {
        x: Math.min(maxX, Math.max(0, event.clientX - desktopBounds.left - drag.offsetX)),
        y: Math.min(maxY, Math.max(0, event.clientY - desktopBounds.top - drag.offsetY)),
      },
    });
  };

  const endDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
  };

  const closeWindow = (id: InternalWindowId) => {
    updateWindow(id, { closed: true });
    setActiveWindow(id === "inspector" ? "preview" : "inspector");
  };

  const renderInternalWindow = (id: InternalWindowId, title: string, children: React.ReactNode) => {
    const state = windows[id];
    if (state.closed) return null;
    const windowStyle: React.CSSProperties = state.maximized
      ? { inset: 4, width: "auto", zIndex: activeWindow === id ? 3 : 1 }
      : {
          ...(state.position
            ? { left: state.position.x, top: state.position.y, right: "auto", bottom: "auto" }
            : {}),
          zIndex: activeWindow === id ? 3 : 1,
        };

    return (
      <article
        ref={(element) => { windowRefs.current[id] = element; }}
        className={`internal-window ${id}-window`}
        data-active={activeWindow === id}
        data-maximized={state.maximized}
        data-minimized={state.minimized}
        style={windowStyle}
        tabIndex={0}
        onFocusCapture={() => setActiveWindow(id)}
        onPointerDown={() => setActiveWindow(id)}
      >
        <header
          aria-label={`${title} 제목 표시줄`}
          onDoubleClick={() => updateWindow(id, { maximized: !state.maximized, minimized: false })}
          onPointerDown={(event) => beginDrag(event, id)}
          onPointerMove={(event) => dragWindow(event, id)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <button
            type="button"
            className="internal-window-menu"
            aria-label={`${title} 창 메뉴`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setActiveWindow(id)}
          >▼</button>
          <strong>{title}</strong>
          <span className="internal-window-controls">
            <button
              type="button"
              className="internal-minimize"
              aria-label={`${title} 최소화`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => updateWindow(id, { minimized: !state.minimized, maximized: false })}
            >−</button>
            <button
              type="button"
              className="internal-maximize"
              aria-label={`${title} ${state.maximized ? "복원" : "최대화"}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => updateWindow(id, { maximized: !state.maximized, minimized: false })}
            >□</button>
            <button
              type="button"
              className="internal-close"
              aria-label={`${title} 닫기`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => closeWindow(id)}
            >×</button>
          </span>
        </header>
        {!state.minimized && <div className="internal-window-body">{children}</div>}
      </article>
    );
  };

  return (
    <div className="internal-desktop" ref={desktopRef}>
      {renderInternalWindow("inspector", "검사기", (
        <><p>선택: <b>기본 동작</b></p><p>상태: 기본</p><label className="check-row"><input type="checkbox" defaultChecked /><span>표시</span></label></>
      ))}
      {renderInternalWindow("preview", "미리보기", (
        <><p>간단한 미리보기</p><div className="progress-track"><span className="progress-fill" style={{ width: "60%" }} /><span className="progress-value">60%</span></div></>
      ))}
    </div>
  );
}

function NimbusDialog({
  type,
  language,
  accent,
  setAccent,
  restoreFocusTo,
  onClose,
}: {
  type: Exclude<DialogId, null>;
  language: PreviewLanguage;
  accent: string;
  setAccent: (value: string) => void;
  restoreFocusTo: HTMLElement | null;
  onClose: () => void;
}) {
  const ko = language === "ko";
  const dialogRef = useRef<HTMLElement>(null);
  const [fileLocation, setFileLocation] = useState(ko ? "문서" : "Documents");
  const [fileView, setFileView] = useState<"list" | "details">("list");
  const [selectedFile, setSelectedFile] = useState("");
  const [fileEntries, setFileEntries] = useState(ko
    ? ["디자인 토큰", "Nimbus 참고 자료", "컴포넌트 명세", "보관함", "내보내기", "Java 소스", "웹 자산", "조사 노트"]
    : ["Design tokens", "Nimbus references", "Component specs", "Archived", "Exports", "Java sources", "Web assets", "Research notes"]);

  const changeFileLocation = (location: string) => {
    setFileLocation(location);
    setSelectedFile("");
  };

  const createFolder = () => {
    let suffix = 1;
    const folderLabel = ko ? "새 폴더" : "New Folder";
    let name = folderLabel;
    while (fileEntries.includes(name)) {
      suffix += 1;
      name = `${folderLabel} ${suffix}`;
    }
    setFileEntries((entries) => [...entries, name]);
    setSelectedFile(name);
  };

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const target =
        dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        dialogRef.current;
      target?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      restoreFocusTo?.focus();
    };
  }, [restoreFocusTo]);

  const trapFocus = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter((element) => !element.hasAttribute("hidden"));
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const titles = ko
    ? { info: "Nimbus 갤러리", confirm: "확인", file: "파일 열기", color: "강조 색상 선택" }
    : { info: "Nimbus Gallery", confirm: "Confirmation", file: "Open a mockup file", color: "Choose an accent color" };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        ref={dialogRef}
        className={`nimbus-dialog dialog-${type}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        lang={language}
        tabIndex={-1}
        data-testid={`dialog-${type}`}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={trapFocus}
      >
        <header><span id="dialog-title">{titles[type]}</span><button onClick={onClose} aria-label={ko ? "대화상자 닫기" : "Close dialog"}>×</button></header>
        {type === "info" && (
          <div className="message-dialog-body"><span className="info-orb">i</span><p>{ko ? "한글 정보 메시지의 렌더링 예제입니다." : "This is an information message."}</p></div>
        )}
        {type === "confirm" && (
          <div className="message-dialog-body"><span className="question-orb">?</span><p>{ko ? "이 디자인 시스템을 계속 살펴보시겠습니까?" : "Would you like to continue viewing this design system?"}</p></div>
        )}
        {type === "file" && (
          <div className="file-dialog-body">
            <div className="look-in">
              <label htmlFor="file-location">{ko ? "위치:" : "Look in:"}</label>
              <span className="file-location-shell">
                <span className="folder-icon" aria-hidden="true" />
                <select id="file-location" value={fileLocation} onChange={(event) => changeFileLocation(event.target.value)}>
                  <option>{ko ? "컴퓨터" : "Computer"}</option>
                  <option>{ko ? "홈" : "Home"}</option>
                  <option>{ko ? "문서" : "Documents"}</option>
                </select>
                <span className="file-location-arrow" aria-hidden="true">▼</span>
              </span>
              <div className="file-toolbar" role="toolbar" aria-label={ko ? "파일 선택기 탐색 및 보기" : "File chooser navigation and view"}>
                <button type="button" aria-label={ko ? "상위 폴더" : "Up one level"} title={ko ? "상위 폴더" : "Up one level"} onClick={() => changeFileLocation(fileLocation === (ko ? "문서" : "Documents") ? (ko ? "홈" : "Home") : (ko ? "컴퓨터" : "Computer"))}><span className="file-toolbar-icon icon-up" aria-hidden="true" /></button>
                <button type="button" aria-label={ko ? "홈 폴더" : "Home folder"} title={ko ? "홈 폴더" : "Home folder"} onClick={() => changeFileLocation(ko ? "홈" : "Home")}><span className="file-toolbar-icon icon-home" aria-hidden="true" /></button>
                <button type="button" aria-label={ko ? "새 폴더 만들기" : "Create new folder"} title={ko ? "새 폴더 만들기" : "Create new folder"} onClick={createFolder}><span className="file-toolbar-icon icon-new-folder" aria-hidden="true" /></button>
                <button type="button" aria-label={ko ? "목록" : "List"} title={ko ? "목록" : "List"} aria-pressed={fileView === "list"} onClick={() => setFileView("list")}><span className="file-toolbar-icon icon-list" aria-hidden="true" /></button>
                <button type="button" aria-label={ko ? "자세히" : "Details"} title={ko ? "자세히" : "Details"} aria-pressed={fileView === "details"} onClick={() => setFileView("details")}><span className="file-toolbar-icon icon-details" aria-hidden="true" /></button>
              </div>
            </div>
            <div className={`file-grid file-view-${fileView}`} role="listbox" aria-label={ko ? `${fileLocation} 폴더` : `${fileLocation} folders`}>
              {fileView === "details" && <div className="file-details-header"><span>{ko ? "이름" : "Name"}</span><span>{ko ? "유형" : "Type"}</span></div>}
              {fileEntries.map((folder) => (
                <button key={folder} type="button" role="option" aria-selected={selectedFile === folder} onClick={() => setSelectedFile(folder)}>
                  <span><span className="folder-icon" aria-hidden="true" />{folder}</span>
                  {fileView === "details" && <small>{ko ? "파일 폴더" : "File folder"}</small>}
                </button>
              ))}
            </div>
            <label className="file-field"><span>{ko ? "파일 이름:" : "File name:"}</span><input className="nimbus-input" value={selectedFile} onChange={(event) => setSelectedFile(event.target.value)} /></label>
            <label className="file-field"><span>{ko ? "파일 형식:" : "Files of type:"}</span><NimbusSelect><option>{ko ? "모든 파일" : "All files"}</option><option>{ko ? "PNG 이미지" : "PNG images"}</option><option>{ko ? "Java 소스" : "Java source"}</option></NimbusSelect></label>
          </div>
        )}
        {type === "color" && (
          <div className="color-dialog-body">
            <div className="color-preview" style={{ backgroundColor: accent }}><span>{accent.toUpperCase()}</span></div>
            <div className="color-options">
              {["#33628C", "#39698A", "#73A4D1", "#BF6204", "#2A7849", "#9D3A3A"].map((color) => (
                <button
                  key={color}
                  aria-label={ko ? `${color} 색상 선택` : `Choose ${color}`}
                  aria-pressed={accent === color}
                  style={{ backgroundColor: color }}
                  onClick={() => setAccent(color)}
                />
              ))}
            </div>
            <label>{ko ? "사용자 지정 색상" : "Custom color"} <input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /></label>
          </div>
        )}
        <footer>
          {type === "confirm" && <NimbusButton onClick={onClose}>{ko ? "아니요" : "No"}</NimbusButton>}
          {type === "file" && <NimbusButton onClick={onClose}>{ko ? "취소" : "Cancel"}</NimbusButton>}
          <NimbusButton data-autofocus className="dialog-default" onClick={onClose}>
            {type === "file" ? (ko ? "열기" : "Open") : type === "confirm" ? (ko ? "예" : "Yes") : (ko ? "확인" : "OK")}
          </NimbusButton>
        </footer>
      </section>
    </div>
  );
}
