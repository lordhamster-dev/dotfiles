import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { agents, terminals, run, settings, theme, props, closeOverlay } from "herdr";

const labels = { blocked: "等待输入", working: "运行中", done: "已完成", idle: "空闲" };

function matches(query) {
  const words = query.toLowerCase().trim().split(/\s+/);
  const listed = new Map(agents().map(a => [a.address, a]));
  const live = new Map(terminals().filter(t => t.state === "live").map(t => [t.address, t]));
  const rows = [];

  function add(address, owner, agent) {
    const t = live.get(address);
    const raw = agent?.status || t?.status;
    const status = raw === "error" ? "blocked" : raw;
    const name = agent?.program?.name || agent?.app || t?.program?.name || t?.template || "Agent";
    const task = t?.report?.task || agent?.title || t?.title || t?.name || owner.tab_name;
    const context = [owner.space_name, owner.tab_name, agent?.pane_name || t?.name]
      .filter(Boolean).join(" / ");
    const text = [name, task, context, address, status, labels[status], agent?.app, t?.name]
      .join(" ").toLowerCase();
    if (words.every(w => text.includes(w))) {
      rows.push({ address, name, task, context, status, child: !agent || live.has(t?.parent) });
    }
  }

  for (const a of listed.values()) add(a.address, a, a);
  // Children without a pane inherit their nearest listed ancestor's space and tab.
  for (const t of live.values()) {
    if (listed.has(t.address)) continue;
    let parent = t.parent;
    while (parent && !listed.has(parent)) parent = live.get(parent)?.parent;
    if (parent) add(t.address, listed.get(parent));
  }
  return rows.sort((a, b) => Number(b.status === "blocked") - Number(a.status === "blocked"));
}

export default class AgentPicker extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "搜索 Agent、空间或任务…" });
    this.input.on("change", (_, cx) => {
      this.selected = null;
      cx.notify();
    });
    this.input.on("submit", () => this.go(this.selected));
    this.input.focus();
  }

  go(address) {
    if (!address || !matches(this.input.value()).some(r => r.address === address)) return;
    closeOverlay(props().overlay);
    run("agent.focus", { terminal: address });
  }

  render() {
    const t = theme();
    const rows = matches(this.input.value());
    const at = Math.max(0, rows.findIndex(r => r.address === this.selected));
    this.selected = rows[at]?.address;
    const count = this.pageSize || 6;
    const start = Math.max(0, Math.min(at - Math.floor(count / 2), rows.length - count));
    const move = (delta, cx) => {
      if (!rows.length) return;
      this.selected = rows[(at + delta + rows.length) % rows.length].address;
      cx.notify();
    };

    return v_flex().id("agent-picker").track_focus(this.handle)
      .w_full().min_h(0).p(16).gap(10).bg(t.popover).text_color(t.foreground)
      .on_key_down((e, cx) => {
        if (e.key === "escape") closeOverlay(props().overlay);
        else if (e.key === "down" || e.key === "up") move(e.key === "down" ? 1 : -1, cx);
        else return;
        cx.stop_propagation();
      })
      .child(h_flex().items_center()
        .child(div().flex_1().font_semibold().text_size(15).child("Agents"))
        .child(div().text_size(12).text_color(t.dim).child(rows.length ? `${at + 1} / ${rows.length}    ↑↓ 选择    Enter 跳转    Esc 关闭` : "Esc 关闭")))
      .child(h_flex().h(36).flex_none().items_center().px(10).rounded(8)
        .bg(t.background).border_1().border_color(t.accent)
        .child(Input.new(this.input).flex_1().h_full().text_size(13).text_color(t.foreground)))
      .child(v_flex().id("agent-results").min_h(0).overflow_hidden()
        .h(Math.max(1, Math.min(6, rows.length)) * 52)
        .on_size_change((size, cx) => {
          const n = Math.max(1, Math.floor(size.height / settings().zoom / 52));
          if (this.pageSize !== n) { this.pageSize = n; cx.notify(); }
        })
        .on_scroll_wheel((e, cx) => move(e.delta.y < 0 ? 1 : -1, cx))
        .when(!rows.length, el => el.child(div().p(12).text_size(13).text_color(t.dim)
          .child(this.input.value() ? "没有匹配的 Agent" : "暂无 Agent")))
        .children(rows.slice(start, start + count).map(r =>
          h_flex().id("agent-" + r.address).items_center().h(52).flex_none().px(10).gap(10)
            .rounded(7).cursor_pointer().when(r.address === this.selected, el => el.bg(t.hover))
            .hover(s => s.bg(t.hover)).on_click(() => this.go(r.address))
            .child(v_flex().flex_1().min_w(0).gap(3)
              .child(div().truncate().text_size(13).font_semibold()
                .child((r.child ? "↳ " : "") + [r.name, r.task].filter(Boolean).join(" · ")))
              .child(div().truncate().text_size(12).text_color(t.muted).child(r.context)))
            .child(div().text_size(11).text_color(t.dim).child(r.address))
            .child(div().text_size(12).text_color(t[r.status] || t.muted)
              .child(labels[r.status] || r.status || "在线"))
        )));
  }
}
