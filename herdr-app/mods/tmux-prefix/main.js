// tmux-style prefix for Herdr. Bind ctrl-s to `mod.open:tmux-prefix`.
// Press ctrl-s, then the tmux key: \ - h j k l z x c n p a f g v , & s 1-9 { }
// ctrl-s space toggles to the previously focused tab (MRU).
// The popup is invisible and only captures the second key.

import { View } from "gpui-kit";
import { v_flex } from "gpui-base";
import { run, props, closeOverlay, focused, spaces, terminals, appHome, home, hc, notify, shared } from "herdr";

function actionFor(e) {
  const key = String(e.key ?? "").toLowerCase();
  const ch = e.key_char ?? "";
  const candidates = new Set([key, ch.toLowerCase()]);
  // Ignore unrelated modifiers, but accept shift for symbols like { } &.
  const mods = e.modifiers ?? {};
  const extra = (mods.control ? 1 : 0) + (mods.alt ? 1 : 0) + (mods.super ? 1 : 0);
  if (extra > 0) return null;

  if (candidates.has(" ") || candidates.has("space")) return ["@toggle-tab", {}];
  if (candidates.has("\\")) return ["pane.split", { direction: "right" }];
  if (candidates.has("-")) return ["pane.split", { direction: "down" }];
  if (candidates.has("h")) return ["pane.go", { direction: "left" }];
  if (candidates.has("j")) return ["pane.go", { direction: "down" }];
  if (candidates.has("k")) return ["pane.go", { direction: "up" }];
  if (candidates.has("l")) return ["pane.go", { direction: "right" }];
  if (candidates.has("z")) return ["pane.zoom", {}];
  if (candidates.has("x")) return ["pane.close", {}];
  if (candidates.has("{")) return ["pane.swap", { direction: "up" }];
  if (candidates.has("}")) return ["pane.swap", { direction: "down" }];
  if (candidates.has("c")) return ["tab.new", {}];
  if (candidates.has("n")) return ["tab.next", {}];
  if (candidates.has("p")) return ["tab.prev", {}];
  if (candidates.has("f")) return ["@popup", { title: "Yazi", argv: ["yazi"] }];
  if (candidates.has("g")) return ["@popup", { title: "Lazygit", argv: ["lazygit"] }];
  if (candidates.has("v")) return ["@ssh-picker", {}];
  if (candidates.has(",")) return ["tab.rename", {}];
  if (candidates.has("&")) return ["tab.close", {}];
  if (candidates.has("a")) return ["mod.open", { name: "agent-picker" }];
  if (candidates.has("s")) return ["mod.open", { name: "picker" }];
  for (let i = 1; i <= 9; i++) {
    if (candidates.has(String(i))) return ["tab.select", { index: i }];
  }
  return null;
}

function toggleLastTab() {
  const current = focused()?.tab;
  const history = shared("tab-history.mru");
  if (!current || !Array.isArray(history) || history[0] !== current) return;

  // Closing or settling a background tab doesn't change focus.
  const live = new Set(spaces().flatMap(s => s.tabs.filter(t => !t.settled).map(t => t.id)));
  const target = history.find(id => id !== current && live.has(id));
  if (target) run("tab.select", { id: target });
}

export default class TmuxPrefix extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.busy = false;
  }

  key(e, cx) {
    const p = props();
    cx.stop_propagation();
    if (this.busy) return;
    if (e.key === "escape") {
      closeOverlay(p.overlay);
      return;
    }
    const action = actionFor(e);
    if (!action) {
      closeOverlay(p.overlay);
      return;
    }
    const [name, args] = action;
    if (name === "@popup") {
      const current = focused();
      const space = spaces().find((s) => s.id === current?.space);
      const cwd = space?.machine ? home() : current?.cwd || space?.folder || home();
      this.openPopup(cx, args.title, cwd, args.argv);
      return;
    }
    if (name === "@ssh-picker") {
      this.openPopup(cx, "SSH picker", home(), ["sh", `${appHome()}/mods/tmux-prefix/ssh-picker.sh`]);
      return;
    }
    closeOverlay(p.overlay);
    if (name === "@toggle-tab") toggleLastTab();
    else run(name, args);
  }

  openPopup(cx, title, cwd, argv) {
    this.busy = true;
    const p = props();
    const args = ["run", "--bg", "--json", "--no-parent", "--rm", "--cwd", cwd, "--", ...argv];
    cx.spawn(async (cx) => {
      let address;
      try {
        const r = await hc(args);
        if (r.code !== 0) throw new Error(r.stderr);
        address = JSON.parse(r.stdout).address;
        if (!address) throw new Error("Missing terminal address");
        // hc returns before the window has received the new terminal.
        for (let i = 0; !terminals().some((t) => t.address === address); i++) {
          if (i === 60) {
            await hc(["kill", address]);
            throw new Error("Herdr did not register the popup terminal");
          }
          await cx.sleep(50);
        }
      } catch (err) {
        notify({ title: `${title} failed`, body: String(err) });
        return;
      } finally {
        closeOverlay(p.overlay);
      }
      // Closing the prefix restores focus, so open the popup afterwards.
      run("terminal.peek", { terminal: address });
    });
  }

  render() {
    return v_flex()
      .id("tmux-prefix")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .size_full();
  }
}
