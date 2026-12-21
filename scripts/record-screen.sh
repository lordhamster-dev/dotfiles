#!/bin/bash
set -eu

unit=dotfiles-screen-recording.service

recording() {
    systemctl --user is-active --quiet "$unit"
}

start_recording() {
    # Cancelling the region picker must never start a full-screen capture.
    area=$(slurp) || return 0
    [[ -n $area ]] || return 0
    mkdir -p "$HOME/Videos"
    file="$HOME/Videos/recording_$(date +%Y%m%d_%H%M%S).mp4"
    if systemd-run --user --quiet --collect --unit="$unit" --service-type=exec \
        --setenv=WAYLAND_DISPLAY --property=KillSignal=SIGINT \
        wf-recorder -a -g "$area" -f "$file"; then
        notify-send "🔴 开始录屏" "$file"
    else
        notify-send -u critical "录屏启动失败" "请检查 $unit 的日志"
        return 1
    fi
}

stop_recording() {
    systemctl --user stop "$unit"
    notify-send "⏹️ 录屏已停止" "$HOME/Videos"
}

case "${1:-toggle}" in
    start) if ! recording; then start_recording; fi ;;
    stop) if recording; then stop_recording; fi ;;
    toggle) if recording; then stop_recording; else start_recording; fi ;;
    status) recording && echo recording ;;
    *) echo "Usage: $0 [start|stop|toggle|status]" >&2; exit 2 ;;
esac
