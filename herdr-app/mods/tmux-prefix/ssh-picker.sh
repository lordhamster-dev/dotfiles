#!/bin/sh
host=$(
    awk '
        tolower($1) == "host" {
            for (i = 2; i <= NF; i++) {
                if ($i ~ /^#/) break
                if ($i !~ /[*?]/ && $i !~ /^[!-]/ && !seen[$i]++) print $i
            }
        }
    ' "$HOME/.ssh/config" | fzf --reverse --no-multi --prompt='SSH Host: '
) || exit 0
[ -n "$host" ] || exit 0

argv=$(jq -cn --arg host "$host" '["ssh", "--", $host]') || exit 1
exec herdr-app do terminal.open --name "ssh-$host" --argv "$argv"
