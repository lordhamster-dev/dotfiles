// Mounted in Main Glass's bottom margin. Track focus from every navigation path.
import { View } from "gpui-kit";
import { v_flex } from "gpui-base";
import { focused, setShared, shared } from "herdr";

const MRU_KEY = "tab-history.mru";
const MAX_HISTORY = 32;

function recordTab(current) {
  const saved = shared(MRU_KEY);
  const history = Array.isArray(saved) ? saved : [];
  // Remote spaces may still be loading. Check availability only when switching.
  const next = [...new Set([current, ...history])].slice(0, MAX_HISTORY);

  // setShared redraws every mod, so only persist a changed list.
  if (next.length !== history.length || next.some((id, i) => id !== history[i])) {
    setShared(MRU_KEY, next);
  }
}

export default class TabHistory extends View {
  render() {
    const current = focused()?.tab;
    if (current && current !== this.last) {
      this.last = current;
      recordTab(current);
    }
    return v_flex().id("tab-history").size_full();
  }
}
