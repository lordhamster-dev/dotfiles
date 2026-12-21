#!/bin/bash

# Detect operating system
OS="$(uname -s)"

# Existing files are moved here instead of being deleted.
BACKUP_DIR="${DOTFILES_BACKUP_DIR:-$HOME/.local/state/dotfiles/backups/$(date +%Y%m%d-%H%M%S)-$$}"

backup_existing() {
    local dest=$1
    local relative_path=${dest#"$HOME"/}
    local backup_path="$BACKUP_DIR/$relative_path"

    mkdir -p "$(dirname "$backup_path")"
    echo "Backing up existing path: $dest -> $backup_path"
    mv "$dest" "$backup_path"
}

# Common symlinks for both systems
create_symlink() {
    local src=$1
    local dest=$2

    # 检查目标是否已经是正确的符号链接
    if [ -L "$dest" ] && [ "$(readlink "$dest")" = "$src" ]; then
        echo "Symlink already exists: $dest -> $src"
        return 0
    fi

    # 如果目标存在，先备份，再创建符号链接
    if [ -e "$dest" ] || [ -L "$dest" ]; then
        backup_existing "$dest"
    fi

    # 创建新的符号链接
    mkdir -p "$(dirname "$dest")"
    echo "Creating symlink: $dest -> $src"
    ln -s "$src" "$dest"
}

create_child_symlinks() {
    local src_dir=$1
    local dest_dir=$2
    local src dest target

    mkdir -p "$dest_dir"

    for dest in "$dest_dir"/*; do
        [ -L "$dest" ] || continue

        target=$(readlink "$dest")

        case "$target" in
            "$src_dir"/*)
                if [ ! -e "$target" ]; then
                    backup_existing "$dest"
                fi
                ;;
        esac
    done

    for src in "$src_dir"/*; do
        [ -e "$src" ] || continue
        create_symlink "$src" "$dest_dir/$(basename "$src")"
    done
}

install_herdr() {
    local src="$HOME/dotfiles/herdr-app"
    local dest="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
    local keys="$dest/keys.json"
    local file tmp

    # Herdr writes generated files into each mod directory. Link only our files.
    for file in "$src"/mods/*/{main.js,mod.json} "$src"/mods/tmux-prefix/ssh-picker.sh; do
        create_symlink "$file" "$dest/${file#"$src"/}" || return 1
    done
    create_symlink "$src/layouts/main-glass.json" "$dest/layouts/main-glass.json" || return 1

    # Seed the first launch only. Herdr owns subsequent layout choices and history.
    if [ ! -e "$dest/shared.json" ] && [ ! -L "$dest/shared.json" ]; then
        printf '%s\n' '{"layout":"main-glass"}' > "$dest/shared.json" || return 1
    fi

    # A new installation needs a complete keymap. Merge only the prefix on upgrades.
    if [ ! -e "$keys" ] && [ ! -L "$keys" ]; then
        cp "$src/keys.json" "$keys"
        return
    fi
    if ! command -v jq >/dev/null; then
        echo "Herdr modules installed. Install jq and rerun to merge Ctrl+S." >&2
        return 0
    fi
    if jq -e '.global["ctrl-s"] == "mod.open:tmux-prefix"' "$keys" >/dev/null; then
        return 0
    fi

    tmp=$(mktemp "$dest/keys.json.XXXXXX") || return 1
    if ! jq -e '.global["ctrl-s"] = "mod.open:tmux-prefix"' "$keys" > "$tmp"; then
        rm -f "$tmp"
        return 1
    fi
    backup_existing "$keys" && mv "$tmp" "$keys"
}

common_links() {
    create_symlink ~/dotfiles/.gitconfig ~/.gitconfig
    create_symlink ~/dotfiles/zsh/.zshrc ~/.zshrc
    create_symlink ~/dotfiles/starship/starship.toml ~/.config/starship.toml
    create_symlink ~/dotfiles/nvim ~/.config/nvim
    create_symlink ~/dotfiles/yazi ~/.config/yazi
    create_child_symlinks ~/dotfiles/agent/skills ~/.agents/skills
    create_symlink ~/dotfiles/agent/pi/extensions ~/.pi/agent/extensions
    create_symlink ~/dotfiles/agent/pi/keybindings.json ~/.pi/agent/keybindings.json
    create_symlink ~/dotfiles/agent/pi/web-search.json ~/.pi/agent/web-search.json
}

sync_links() {
    create_symlink ~/Sync/.zshrc_private ~/.zshrc_private
}

# Mac specific symlinks
mac_links() {
    mkdir -p ~/.config/kitty
    create_symlink ~/dotfiles/kitty/current-theme.conf ~/.config/kitty/current-theme.conf
    create_symlink ~/dotfiles/kitty/macos-kitty.conf ~/.config/kitty/kitty.conf
    create_symlink ~/dotfiles/mac/karabiner/complex_modifications ~/.config/karabiner/assets/complex_modifications
}

# Linux specific symlinks
linux_links() {
    create_symlink ~/dotfiles/zsh/.zprofile ~/.zprofile
    create_symlink ~/dotfiles/fontconfig ~/.config/fontconfig
    create_symlink ~/dotfiles/kitty ~/.config/kitty
    create_symlink ~/dotfiles/niri/config.kdl ~/.config/niri/config.kdl
    # Prefer Dolphin for "Show in folder" when Nautilus is also installed.
    local dolphin_service=/usr/share/dbus-1/services/org.kde.dolphin.FileManager1.service
    if [ -f "$dolphin_service" ]; then
        create_symlink "$dolphin_service" "${XDG_DATA_HOME:-$HOME/.local/share}/dbus-1/services/org.freedesktop.FileManager1.service"
    fi
    create_symlink ~/dotfiles/satty ~/.config/satty
}

# Main installation
echo "Detected OS: $OS"
echo "Creating symlinks..."

# Create common links
common_links
install_herdr || exit 1

# Create sync links
sync_links

# OS-specific links
case "$OS" in
    Darwin*)
        echo "Setting up Mac configuration..."
        mac_links
        ;;
    Linux*)
        echo "Setting up Linux configuration..."
        linux_links
        ;;
    *)
        echo "Unsupported operating system: $OS"
        exit 1
        ;;
esac

if [ -d "$BACKUP_DIR" ]; then
    echo "Existing files were backed up to: $BACKUP_DIR"
fi

echo "Installation complete!"
