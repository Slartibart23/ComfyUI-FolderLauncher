// Folder Launcher – shared code: styles, helpers and the folder list editor
// (the rows "⠿ | Name | Path | 📁 | Open | ✕"). Used by the node and by the
// top-bar "Folders" dialog.
//
// Everything here is namespaced (CSS classes "fl-…", element ids
// "folder-launcher-…") so it cannot clash with other extensions such as
// Crystools or ComfyUI-Manager.

import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

export const ROW_H = 26;
export const ROW_GAP = 4;
export const PAD = 6;

// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------
const STYLE = `
.fl-root { box-sizing: border-box; width: 100%; height: 100%; padding: ${PAD}px;
  font: 12px system-ui, sans-serif; color: var(--input-text, #ddd); overflow: hidden; }
.fl-list { display: flex; flex-direction: column; gap: ${ROW_GAP}px;
  font: 12px system-ui, sans-serif; color: var(--input-text, #ddd); }
.fl-row { display: grid; align-items: center; gap: 4px; height: ${ROW_H}px;
  grid-template-columns: 14px minmax(70px, 0.3fr) minmax(100px, 1fr) 30px 58px 24px; }
.fl-row input { box-sizing: border-box; height: 24px; min-width: 0; width: 100%; margin: 0;
  padding: 0 6px; font-size: 12px; outline: none; border-radius: 4px;
  background: var(--comfy-input-bg, #222); color: var(--input-text, #ddd);
  border: 1px solid var(--border-color, #444); }
.fl-row input:focus { border-color: var(--p-primary-color, #4a90e2); }
.fl-row input::placeholder { color: var(--descrip-text, #888); opacity: .8; }
.fl-row.fl-invalid .fl-path { border-color: #d9534f; background: rgba(217, 83, 79, .14); }
.fl-btn { box-sizing: border-box; height: 24px; margin: 0; padding: 0; font-size: 12px;
  cursor: pointer; border-radius: 4px; color: var(--input-text, #ddd);
  background: var(--comfy-menu-bg, #333); border: 1px solid var(--border-color, #444); }
.fl-btn:hover:not(:disabled) { filter: brightness(1.35); }
.fl-btn:disabled { opacity: .35; cursor: default; }
.fl-handle { cursor: grab; user-select: none; text-align: center; opacity: .55; font-size: 13px;
  touch-action: none; }
.fl-handle:hover { opacity: 1; }
.fl-row.fl-blank .fl-handle, .fl-row.fl-blank .fl-del { visibility: hidden; }
.fl-row.fl-dragging { opacity: .55; }
body.fl-drag-active, body.fl-drag-active * { cursor: grabbing !important; user-select: none !important; }
.fl-flash { animation: fl-flash .7s ease-out; }
@keyframes fl-flash { 0% { background: rgba(217, 83, 79, .7); } 100% { } }

/* ---- Top-bar button (only our own button; doubled class beats ComfyUI's size utilities) ---- */
.fl-topbar-btn.fl-topbar-btn { height: 36px; padding: 0 16px; gap: 8px;
  font-size: 14px; font-weight: 600; border-radius: 9999px; color: #fff;
  background: #ff00ff; border: 1px solid #ff00ff; }
.fl-topbar-btn.fl-topbar-btn:hover { background: #ff00ff; filter: brightness(1.15); }
.fl-topbar-btn.fl-topbar-btn > i { width: 20px; height: 20px; font-size: 20px; }

/* ---- Top-bar dropdown ---- */
.fl-menu { position: fixed; z-index: 10000; min-width: 220px; max-width: min(460px, 90vw);
  max-height: 70vh; overflow-y: auto; box-sizing: border-box; padding: 4px;
  font: 13px system-ui, sans-serif; color: var(--input-text, #ddd);
  background: var(--comfy-menu-bg, #2b2b2b); border: 1px solid var(--border-color, #444);
  border-radius: 8px; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); }
.fl-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  padding: 6px 8px; margin: 0; border: 0; border-radius: 5px; background: transparent;
  color: inherit; font: inherit; text-align: left; cursor: pointer; }
.fl-menu-item:hover, .fl-menu-item:focus-visible { background: var(--comfy-input-bg, #3a3a3a); outline: none; }
.fl-menu-item .fl-mi-icon { flex: 0 0 auto; width: 16px; text-align: center; opacity: .85; }
.fl-menu-item .fl-mi-text { display: flex; flex-direction: column; min-width: 0; }
.fl-menu-item .fl-mi-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fl-menu-item .fl-mi-path { font-size: 11px; color: var(--descrip-text, #999);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fl-menu-item.fl-missing .fl-mi-name { color: #e06c6c; }
.fl-menu-empty { padding: 8px 10px; color: var(--descrip-text, #999); }
.fl-menu-sep { height: 1px; margin: 4px 2px; background: var(--border-color, #444); }

/* ---- Edit dialog ---- */
.fl-dialog-backdrop { position: fixed; inset: 0; z-index: 10000; display: flex;
  align-items: center; justify-content: center; background: rgba(0, 0, 0, .5); }
.fl-dialog { box-sizing: border-box; width: min(760px, 94vw); max-height: 86vh; display: flex;
  flex-direction: column; font: 13px system-ui, sans-serif; color: var(--input-text, #ddd);
  background: var(--comfy-menu-bg, #2b2b2b); border: 1px solid var(--border-color, #444);
  border-radius: 10px; box-shadow: 0 12px 40px rgba(0, 0, 0, .55); }
.fl-dialog-head { display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px 8px; font-size: 15px; font-weight: 600; }
.fl-dialog-hint { padding: 0 14px 8px; font-size: 12px; color: var(--descrip-text, #999); }
.fl-dialog-body { padding: 4px 14px; overflow-y: auto; }
.fl-dialog-foot { display: flex; justify-content: flex-end; padding: 10px 14px 12px; }
.fl-dialog-foot .fl-btn { height: 28px; padding: 0 16px; font-size: 13px; }
.fl-dialog-x { width: 28px; height: 28px; }
`;

export function injectStyle() {
  if (document.getElementById("folder-launcher-style")) return;
  const s = document.createElement("style");
  s.id = "folder-launcher-style";
  s.textContent = STYLE;
  document.head.appendChild(s);
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------
export async function post(url, body) {
  try {
    const res = await api.fetchApi(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: String(e) } };
  }
}

export function cleanPath(s) {
  return (s ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

export function toast(severity, summary, detail) {
  const t = app.extensionManager?.toast;
  if (t?.add) t.add({ severity, summary, detail, life: 3500 });
  else console[severity === "error" ? "error" : "log"](`[Folder Launcher] ${summary}: ${detail ?? ""}`);
}

export function flash(node) {
  node.classList.remove("fl-flash");
  void node.offsetWidth; // restart the animation
  node.classList.add("fl-flash");
}

export function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const c of children) e.append(c);
  return e;
}

/** Normalizes saved data into a plain [{name, path}] list. */
export function normalizeFolders(list) {
  if (!Array.isArray(list)) return [];
  return list.map((x) => ({
    name: typeof x?.name === "string" ? x.name : "",
    path: typeof x?.path === "string" ? x.path : "",
  }));
}

/** Opens a folder; shows a toast on failure. Returns true/false/404. */
export async function openFolder(path) {
  const p = cleanPath(path);
  if (!p) return false;
  const res = await post("/folder_launcher/open", { path: p });
  if (res.ok) return true;
  toast("error", res.status === 404 ? "Folder not found" : "Failed to open folder",
    res.status === 404 ? p : res.data?.error);
  return res.status === 404 ? 404 : false;
}

/** Shows the Windows folder picker. Returns the chosen path or null. */
export async function pickFolder(start) {
  const res = await post("/folder_launcher/pick", { start: cleanPath(start) });
  if (res.data?.busy) {
    toast("info", "Folder Launcher", "A folder picker is already open.");
    return null;
  }
  if (!res.ok) {
    toast("error", "Folder picker failed", res.data?.error);
    return null;
  }
  return res.data?.path || null;
}

/** Checks which paths exist. Returns an array of booleans (or null on error). */
export async function checkFolders(paths) {
  const res = await post("/folder_launcher/check", { paths: paths.map(cleanPath) });
  return res.ok && Array.isArray(res.data?.exists) ? res.data.exists : null;
}

// --------------------------------------------------------------------------
// Folder list editor (rows with name, path, pick, open, remove, drag & drop)
// --------------------------------------------------------------------------
export class FolderListEditor {
  /**
   * @param {object} opts
   * @param {() => void} [opts.onChange]  called after every data change
   * @param {() => void} [opts.onLayout]  called when the number of rows changes
   */
  constructor({ onChange, onLayout } = {}) {
    injectStyle();
    this._onChange = onChange || (() => {});
    this._onLayout = onLayout || (() => {});
    // Own list of plain objects (never store these in a reactive proxy:
    // identity comparisons would break).
    this._entries = [];
    this._rowFor = new Map();   // entry -> row element
    this._checkTimers = new Map();
    this.element = el("div", { className: "fl-list" });
    this.setFolders([]);
  }

  // ---- Data -------------------------------------------------------------
  /** Replaces the list and rebuilds all rows. */
  setFolders(list) {
    this._entries = normalizeFolders(list);
    this._ensureTrailingBlank();
    this._render();
  }

  /** Plain copy of all rows (including the trailing empty one). */
  getFolders() {
    return this._entries.map((e) => ({ name: e.name ?? "", path: e.path ?? "" }));
  }

  get rowCount() {
    return this._entries.length;
  }

  contentHeight() {
    const n = Math.max(1, this._entries.length);
    return n * ROW_H + (n - 1) * ROW_GAP;
  }

  _isBlank(entry) {
    return !cleanPath(entry.path);
  }

  /** Makes sure there is always exactly one empty row at the bottom. */
  _ensureTrailingBlank() {
    const f = this._entries;
    const last = f[f.length - 1];
    if (!last || !this._isBlank(last)) {
      const entry = { name: "", path: "" };
      f.push(entry);
      return entry;
    }
    return null;
  }

  _isTrailingBlank(entry) {
    const f = this._entries;
    return entry === f[f.length - 1] && this._isBlank(entry);
  }

  // ---- UI ---------------------------------------------------------------
  _render() {
    this.element.replaceChildren();
    this._rowFor.clear();
    for (const entry of this._entries) this.element.append(this._createRow(entry));
    this._refreshBlankState();
  }

  _refreshBlankState() {
    for (const [entry, row] of this._rowFor) {
      row.classList.toggle("fl-blank", this._isTrailingBlank(entry));
      row._open.disabled = this._isBlank(entry);
    }
  }

  _createRow(entry) {
    const handle = el("span", { className: "fl-handle", textContent: "⠿", title: "Drag to reorder" });
    const name = el("input", {
      className: "fl-name", type: "text", value: entry.name ?? "",
      placeholder: "Name (opt.)", spellcheck: false,
    });
    const path = el("input", {
      className: "fl-path", type: "text", value: entry.path ?? "",
      placeholder: "Type a path or pick one with 📁 …", spellcheck: false,
      title: entry.path ?? "",
    });
    const pick = el("button", { className: "fl-btn fl-pick", textContent: "📁", title: "Select folder …" });
    const open = el("button", { className: "fl-btn fl-open", textContent: "Open", title: "Open in Explorer" });
    const del = el("button", { className: "fl-btn fl-del", textContent: "✕", title: "Remove row" });

    const row = el("div", { className: "fl-row" }, handle, name, path, pick, open, del);
    row._entry = entry;
    row._path = path;
    row._open = open;
    this._rowFor.set(entry, row);

    name.addEventListener("input", () => {
      entry.name = name.value;
      this._onChange();
    });

    path.addEventListener("input", () => {
      entry.path = path.value;
      path.title = path.value;
      this._afterPathChanged(entry);
    });

    // Windows "Copy as path" adds quotes – strip them when leaving the field.
    path.addEventListener("change", () => {
      const cleaned = cleanPath(path.value);
      if (cleaned !== path.value) {
        path.value = cleaned;
        entry.path = cleaned;
        path.title = cleaned;
        this._afterPathChanged(entry);
      }
    });

    path.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this._openEntry(entry);
      }
    });

    pick.addEventListener("click", () => this._pickEntry(entry));
    open.addEventListener("click", () => this._openEntry(entry));
    del.addEventListener("click", () => this._removeEntry(entry));
    handle.addEventListener("pointerdown", (e) => this._startDrag(e, entry));

    if (cleanPath(entry.path)) this._scheduleCheck(entry, 0);
    return row;
  }

  // ---- Actions ----------------------------------------------------------
  _afterPathChanged(entry) {
    const added = this._ensureTrailingBlank();
    if (added) this.element.append(this._createRow(added));
    this._refreshBlankState();
    this._scheduleCheck(entry);
    this._onChange();
    if (added) this._onLayout();
  }

  async _pickEntry(entry) {
    const chosen = await pickFolder(entry.path);
    if (!chosen) return; // cancelled or failed
    const row = this._rowFor.get(entry);
    entry.path = chosen;
    if (row) {
      row._path.value = chosen;
      row._path.title = chosen;
    }
    this._afterPathChanged(entry);
  }

  async _openEntry(entry) {
    const row = this._rowFor.get(entry);
    if (!cleanPath(entry.path)) {
      if (row) flash(row._path);
      return;
    }
    const result = await openFolder(entry.path);
    if (result === true || !row) return;
    if (result === 404) this._setValid(entry, false);
    flash(row._path);
  }

  _removeEntry(entry) {
    const i = this._entries.indexOf(entry);
    if (i < 0 || this._isTrailingBlank(entry)) return;
    this._entries.splice(i, 1);
    this._rowFor.get(entry)?.remove();
    this._rowFor.delete(entry);
    clearTimeout(this._checkTimers.get(entry));
    this._checkTimers.delete(entry);
    const added = this._ensureTrailingBlank();
    if (added) this.element.append(this._createRow(added));
    this._refreshBlankState();
    this._onChange();
    this._onLayout();
  }

  // ---- Folder check (red highlight) -------------------------------------
  _scheduleCheck(entry, delay = 350) {
    clearTimeout(this._checkTimers.get(entry));
    this._checkTimers.set(entry, setTimeout(async () => {
      this._checkTimers.delete(entry);
      const p = cleanPath(entry.path);
      if (!p) {
        this._setValid(entry, true);
        return;
      }
      const exists = await checkFolders([p]);
      // Only apply if the path has not changed in the meantime.
      if (exists && cleanPath(entry.path) === p) this._setValid(entry, !!exists[0]);
    }, delay));
  }

  _setValid(entry, valid) {
    const row = this._rowFor.get(entry);
    if (!row) return;
    row.classList.toggle("fl-invalid", !valid);
    row._path.title = valid ? (entry.path ?? "") : `Folder not found: ${entry.path}`;
  }

  // ---- Reorder via drag & drop ------------------------------------------
  _startDrag(e, entry) {
    if (e.button !== 0 || this._isTrailingBlank(entry)) return;
    e.preventDefault();
    e.stopPropagation();
    const row = this._rowFor.get(entry);
    if (!row) return;
    const list = this.element;
    row.classList.add("fl-dragging");
    document.body.classList.add("fl-drag-active");

    const onMove = (ev) => {
      ev.preventDefault();
      const children = [...list.children];
      const last = children[children.length - 1];
      const blankRow = last && this._isTrailingBlank(last._entry) ? last : null;
      let before = blankRow; // never move below the empty row
      for (const c of children) {
        if (c === row || c === blankRow) continue;
        const r = c.getBoundingClientRect();
        if (ev.clientY < r.top + r.height / 2) { before = c; break; }
      }
      if (before !== row && before !== row.nextSibling) {
        if (before) list.insertBefore(row, before);
        else list.append(row);
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      row.classList.remove("fl-dragging");
      document.body.classList.remove("fl-drag-active");
      const order = [...list.children].map((c) => c._entry);
      const changed = order.some((x, i) => x !== this._entries[i]);
      if (changed) {
        this._entries = order;
        this._refreshBlankState();
        this._onChange();
      }
    };

    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
  }
}
