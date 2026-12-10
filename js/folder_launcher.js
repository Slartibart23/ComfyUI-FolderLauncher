// Folder Launcher – frontend-only node (like "Note").
// Any number of folder rows; each row opens its folder in Windows Explorer.
// The list is stored in node.properties.folders and is therefore saved with the workflow.
// (The global top-bar "Folders" menu lives in folder_menu.js.)

import { app } from "../../scripts/app.js";
import { FolderListEditor, PAD, el, normalizeFolders } from "./fl_common.js";

const NODE_TYPE = "FolderLauncher";
const WIDGET_MARGIN = 4;
const DEFAULT_WIDTH = 580;
const MIN_WIDTH = 380;

class FolderLauncherNode extends LGraphNode {
  static category;
  static collapsable;

  constructor(title) {
    super(title ?? "Folder Launcher");
    this.isVirtualNode = true;
    this.serialize_widgets = false;
    this.properties = this.properties || {};
    this.properties.folders = [];

    this._editor = new FolderListEditor({
      onChange: () => this._markChanged(),
      onLayout: () => this._fitHeight(),
    });
    this._buildWidget();
    this._sync();
    this.size = [DEFAULT_WIDTH, this.size?.[1] ?? 80];
    requestAnimationFrame(() => this._fitHeight());
  }

  /** Writes a plain copy of the list to node.properties (-> workflow). */
  _sync() {
    this.properties.folders = this._editor.getFolders();
  }

  _markChanged() {
    this._sync();
    this.setDirtyCanvas(true, true);
    app.graph?.change?.();
  }

  _buildWidget() {
    this._root = el("div", { className: "fl-root" }, this._editor.element);
    // ComfyUI subtracts "margin" at the top and bottom from the widget height.
    const h = () => this._contentHeight() + WIDGET_MARGIN * 2;
    this._widget = this.addDOMWidget("folders", "folder_launcher", this._root, {
      serialize: false,
      hideOnZoom: false,
      margin: WIDGET_MARGIN,
      getMinHeight: h,
      getMaxHeight: h,
      getHeight: h,
    });
  }

  _contentHeight() {
    return PAD * 2 + this._editor.contentHeight();
  }

  // Own minimum size: exactly as tall as the rows (the default calculation is too generous).
  computeSize() {
    const top = this._widget?.y || 2;
    return [MIN_WIDTH, top + this._contentHeight() + WIDGET_MARGIN * 2 + 6];
  }

  _fitHeight() {
    const [minW, h] = this.computeSize();
    this.setSize([Math.max(this.size[0], minW), h]);
    this.setDirtyCanvas(true, true);
  }

  onConfigure() {
    // properties.folders was loaded from the workflow -> rebuild the rows.
    this._editor.setFolders(normalizeFolders(this.properties.folders));
    this._sync();
    requestAnimationFrame(() => this._fitHeight());
  }
}

app.registerExtension({
  name: "FolderLauncher",
  registerCustomNodes() {
    LiteGraph.registerNodeType(
      NODE_TYPE,
      Object.assign(FolderLauncherNode, { title: "Folder Launcher", collapsable: true }),
    );
    FolderLauncherNode.category = "utils";
  },
});
