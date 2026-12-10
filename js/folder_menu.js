// Folder Launcher – global "Folders" button in the ComfyUI top bar.
//
// Click the button -> dropdown with your folders (click one to open it in
// Explorer) and "Edit folders…" (dialog with the same rows as the node).
// The list is global and stored in the ComfyUI user settings
// (user/default/comfy.settings.json, id "FolderLauncher.Folders").
//
// To stay out of the way of other extensions (Crystools, ComfyUI-Manager, …)
// the button is added through the official extension API (actionBarButtons);
// nothing is injected into or moved inside ComfyUI's own DOM. The dropdown and
// dialog are separate elements on <body>, and keyboard events inside them are
// not passed on to ComfyUI's shortcuts.

import { app } from "../../scripts/app.js";
import {
  FolderListEditor, checkFolders, cleanPath, el, injectStyle, normalizeFolders, openFolder,
} from "./fl_common.js";

const SETTING_ID = "FolderLauncher.Folders";

// --------------------------------------------------------------------------
// Storage (ComfyUI user settings)
// --------------------------------------------------------------------------
function loadFolders() {
  try {
    const s = app.extensionManager?.setting;
    const v = s?.get ? s.get(SETTING_ID) : app.ui?.settings?.getSettingValue?.(SETTING_ID);
    return normalizeFolders(v);
  } catch {
    return [];
  }
}

async function saveFolders(list) {
  // Drop rows that are completely empty (e.g. the trailing input row).
  const value = normalizeFolders(list).filter((f) => cleanPath(f.path) || f.name.trim());
  try {
    const s = app.extensionManager?.setting;
    if (s?.set) await s.set(SETTING_ID, value);
    else await app.ui?.settings?.setSettingValueAsync?.(SETTING_ID, value);
  } catch (e) {
    console.error("[Folder Launcher] Could not save folders:", e);
  }
}

function displayName(f) {
  const name = (f.name ?? "").trim();
  if (name) return name;
  const p = cleanPath(f.path).replace(/[\\/]+$/, "");
  return p.split(/[\\/]/).pop() || p;
}

/** Keeps key presses inside our popups away from ComfyUI's shortcuts. */
function isolateKeys(node) {
  for (const type of ["keydown", "keyup", "keypress"]) {
    node.addEventListener(type, (e) => e.stopPropagation());
  }
}

// --------------------------------------------------------------------------
// Dropdown
// --------------------------------------------------------------------------
let menu = null; // { el, anchor, cleanup }

function closeMenu() {
  if (!menu) return;
  const m = menu;
  menu = null;
  m.cleanup();
  m.el.remove();
}

function toggleMenu(ev) {
  if (menu) {
    closeMenu();
    return;
  }
  const anchor = ev?.currentTarget instanceof Element
    ? ev.currentTarget
    : ev?.target?.closest?.("button") ?? null;
  openMenu(anchor, ev);
}

function openMenu(anchor, ev) {
  injectStyle();
  const folders = loadFolders().filter((f) => cleanPath(f.path));
  const box = el("div", { className: "fl-menu", role: "menu" });
  box.id = "folder-launcher-menu";
  isolateKeys(box);

  const items = [];
  if (!folders.length) {
    box.append(el("div", { className: "fl-menu-empty", textContent: "No folders yet." }));
  }
  for (const f of folders) {
    const item = el("button", { className: "fl-menu-item", role: "menuitem", title: f.path },
      el("span", { className: "fl-mi-icon", textContent: "📂" }),
      el("span", { className: "fl-mi-text" },
        el("span", { className: "fl-mi-name", textContent: displayName(f) }),
        el("span", { className: "fl-mi-path", textContent: f.path }),
      ),
    );
    item.addEventListener("click", () => {
      closeMenu();
      openFolder(f.path);
    });
    box.append(item);
    items.push(item);
  }

  box.append(el("div", { className: "fl-menu-sep" }));
  const edit = el("button", { className: "fl-menu-item", role: "menuitem" },
    el("span", { className: "fl-mi-icon", textContent: "⚙" }),
    el("span", { className: "fl-mi-text" }, el("span", { className: "fl-mi-name", textContent: "Edit folders…" })),
  );
  edit.addEventListener("click", () => {
    closeMenu();
    openDialog();
  });
  box.append(edit);

  document.body.append(box);
  positionMenu(box, anchor, ev);

  // Mark missing folders (red) without delaying the menu.
  if (folders.length) {
    checkFolders(folders.map((f) => f.path)).then((exists) => {
      if (!exists) return;
      exists.forEach((ok, i) => {
        if (ok) return;
        items[i].classList.add("fl-missing");
        items[i].title = `Folder not found: ${folders[i].path}`;
      });
    });
  }

  const onPointerDown = (e) => {
    if (box.contains(e.target) || anchor?.contains(e.target)) return;
    closeMenu();
  };
  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeMenu();
    }
  };
  const onWindowChange = () => closeMenu();
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("resize", onWindowChange);
  window.addEventListener("blur", onWindowChange);

  menu = {
    el: box,
    anchor,
    cleanup() {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onWindowChange);
      window.removeEventListener("blur", onWindowChange);
    },
  };
}

function positionMenu(box, anchor, ev) {
  const margin = 8;
  let top;
  let left;
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    top = r.bottom + 6;
    left = r.left;
  } else {
    top = (ev?.clientY ?? 40) + 6;
    left = ev?.clientX ?? 40;
  }
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  left = Math.max(margin, Math.min(left, window.innerWidth - w - margin));
  if (top + h > window.innerHeight - margin) top = Math.max(margin, window.innerHeight - h - margin);
  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
}

// --------------------------------------------------------------------------
// Edit dialog
// --------------------------------------------------------------------------
let dialog = null; // { close }

function openDialog() {
  if (dialog) return;
  injectStyle();

  let saveTimer = null;
  const editor = new FolderListEditor({
    onChange: () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = null;
        saveFolders(editor.getFolders());
      }, 400);
    },
  });
  editor.setFolders(loadFolders());

  const closeX = el("button", { className: "fl-btn fl-dialog-x", textContent: "✕", title: "Close" });
  const done = el("button", { className: "fl-btn", textContent: "Done" });
  const panel = el("div", { className: "fl-dialog", role: "dialog", ariaLabel: "Folder Launcher – folders" },
    el("div", { className: "fl-dialog-head" },
      el("span", { textContent: "📂 Folder Launcher – Folders" }), closeX),
    el("div", {
      className: "fl-dialog-hint",
      textContent: "These folders appear in the “Folders” menu of the top bar. Changes are saved automatically.",
    }),
    el("div", { className: "fl-dialog-body" }, editor.element),
    el("div", { className: "fl-dialog-foot" }, done),
  );
  const backdrop = el("div", { className: "fl-dialog-backdrop" }, panel);
  backdrop.id = "folder-launcher-dialog";
  isolateKeys(backdrop);

  const close = () => {
    if (!dialog) return;
    dialog = null;
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveFolders(editor.getFolders());
    }
    document.removeEventListener("keydown", onKey, true);
    backdrop.remove();
  };
  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };

  closeX.addEventListener("click", close);
  done.addEventListener("click", close);
  backdrop.addEventListener("pointerdown", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", onKey, true);

  document.body.append(backdrop);
  dialog = { close };
  // Focus the first empty path field so you can start typing right away.
  const firstEmpty = [...editor.element.querySelectorAll(".fl-path")].find((i) => !i.value);
  (firstEmpty ?? editor.element.querySelector(".fl-path"))?.focus();
}

// --------------------------------------------------------------------------
// Registration
// --------------------------------------------------------------------------
app.registerExtension({
  name: "FolderLauncher.TopBar",
  settings: [
    {
      id: SETTING_ID,
      name: "Folder Launcher: folders of the top-bar menu",
      type: "hidden",
      defaultValue: [],
    },
  ],
  commands: [
    {
      id: "FolderLauncher.EditFolders",
      label: "Folder Launcher: Edit folders",
      icon: "icon-[lucide--folder-open]",
      function: () => openDialog(),
    },
  ],
  actionBarButtons: [
    {
      icon: "icon-[lucide--folder-open]",
      label: "Folders",
      tooltip: "Folder Launcher – open your folders",
      class: "fl-topbar-btn",
      onClick: (e) => toggleMenu(e),
    },
  ],
  setup() {
    injectStyle(); // needed right away for the larger top-bar button
  },
});
