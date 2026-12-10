# ComfyUI – Folder Launcher

![Python](https://img.shields.io/badge/python-3.9%2B-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![ComfyUI](https://img.shields.io/badge/ComfyUI-custom%20node-purple)
![Windows](https://img.shields.io/badge/platform-Windows-0078D6)
![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)

A ComfyUI extension that **opens any number of your own folders in Windows Explorer with a single click**: from a global **📂 Folders** menu in the ComfyUI top bar, or from a node inside your workflow. As soon as a row is filled in, a new empty row appears below it automatically.

---

## Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [How it works](#how-it-works)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

- 🗂️ **Top-bar menu**: a **📂 Folders** button in the ComfyUI top bar opens a dropdown with your folders, available in every workflow
- 🧩 **Node**: the **Folder Launcher** node keeps its own folder list inside a workflow
- 📂 **Open folders with one click**: **Open** launches Windows Explorer in the given folder (or press **Enter** in the path field)
- ➕ **Grows automatically**: once the last path is filled in, a new empty row is added below
- 📁 **Pick a folder**: the button opens the standard Windows folder dialog; you can also type or paste a path
- 🏷️ **Optional name** per row, e.g. "Outputs" or "LoRAs"
- ↕️ **Reorder via drag & drop** using the `⠿` handle
- ✕ **Remove rows** with the ✕ button
- 🔴 **Missing folders are highlighted in red**; nothing is ever created
- 💾 **Saved automatically**: the top-bar list in your ComfyUI user settings, a node's list with its workflow
- 🧹 Quotes added by Windows **"Copy as path"** are stripped automatically
- ⚡ **No effect on generation**: the node is frontend-only (like "Note") and is ignored when the workflow runs
- 🤝 **Plays nicely with other extensions** such as Crystools and ComfyUI-Manager (see [How it works](#how-it-works))
- 📦 **No dependencies**: see [Installation](#installation)

---

## Installation

> ✅ **No requirements.** The node needs no extra packages and has no `requirements.txt`. It only uses the Python standard library (`os`, `ctypes`, …) and `aiohttp`, which ComfyUI itself already runs on. Even `tkinter` is not needed (it is missing from the ComfyUI portable build anyway).

### Option A – Git

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/Slartibart23/ComfyUI-FolderLauncher.git
```

### Option B – ZIP

1. Download the repository as a ZIP
2. Extract it to `ComfyUI/custom_nodes/ComfyUI-FolderLauncher`

Then **restart ComfyUI** and reload the browser. Nothing else to install.

---

## Usage

### Top-bar menu

1. Click **📂 Folders** in the ComfyUI top bar
2. Choose **⚙ Edit folders…** and add your folders (same rows as in the table below); changes are saved automatically
3. From now on: **📂 Folders** → click a folder → Explorer opens it

Missing folders are shown in red in the dropdown. The dialog can also be opened from the command palette: **Folder Launcher: Edit folders**.

### Node

1. Double-click the canvas and search for **Folder Launcher** (category `utils`)
2. Type or paste a path into the first row, or pick one with **📁**
3. Optionally give it a name on the left
4. Click **Open**: Explorer opens the folder

| Element | Function |
|---|---|
| `⠿` | Drag the row to change the order |
| Name | Optional label |
| Path | Folder path; red = folder does not exist |
| 📁 | Open the Windows folder picker |
| Open | Open the folder in Explorer (also via Enter) |
| ✕ | Remove the row |

---

## How it works

- **Frontend**:
  - `js/folder_menu.js`: the **📂 Folders** top-bar button, its dropdown and the edit dialog. The list is stored in the ComfyUI user settings (`user/default/comfy.settings.json`, key `FolderLauncher.Folders`), so it is the same in every workflow and survives updates of this extension.
  - `js/folder_launcher.js`: the node. Its list is stored in `node.properties.folders`, so it is saved with the workflow.
  - `js/fl_common.js`: shared styles, helpers and the row editor used by both.
- **Getting along with other extensions** (Crystools, ComfyUI-Manager, …):
  - The button is added through ComfyUI's official extension API (`actionBarButtons`); nothing is injected into or moved inside ComfyUI's own interface.
  - Dropdown and dialog are separate elements; key presses inside them are not passed on to ComfyUI shortcuts (e.g. Delete does not delete selected nodes).
  - All CSS classes and element ids are prefixed (`fl-…`, `folder-launcher-…`); no global shortcuts are registered.
- **Backend** (`folder_launcher.py`): three small API endpoints in the ComfyUI server:
  - `POST /folder_launcher/open`: opens an **existing folder** in Explorer (no files, no programs)
  - `POST /folder_launcher/pick`: shows the Windows folder picker (via the Windows API using `ctypes`)
  - `POST /folder_launcher/check`: checks whether folders exist (for the red highlighting)

> ⚠️ Explorer and the folder picker open on the machine **where ComfyUI is running**. The node is meant for **local use**.
>
> The folder picker (📁) is **Windows only**. On Linux/macOS, opening folders and typing paths still works.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Node or **📂 Folders** button does not show up | Restart ComfyUI and hard-reload the browser (Ctrl+F5) |
| **📂 Folders** shows only the icon | On narrow windows ComfyUI hides button labels; the icon still works |
| Folder picker does not appear | Check the taskbar in case it is behind another window; only one picker can be open at a time |
| Path is red although it exists | Is the network drive connected? The path must be reachable by the ComfyUI process |

---

## License

[MIT](LICENSE)
