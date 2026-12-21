# Dotfiles Configuration

This repository contains my personal dotfiles and configuration for various tools and applications. It's designed to work seamlessly on both macOS and Arch Linux systems.

## Features

- Cross-platform support (macOS & Arch Linux)
- Consistent development environment setup
- Easy installation and configuration
- Customized shell, editor, and system settings

## Requirements

- macOS or Arch Linux
- Homebrew (macOS)
- pacman/yay (Arch Linux)
- Git

## Included Configurations

- Shell: Zsh with custom prompt and aliases
- Editor: Neovim 0.13+ with plugins and custom settings. Use `:packupdate` and `:packdel` to manage plugins.
- Terminal: Kitty with themes and keybindings
- Linux desktop: Niri with Dux Shell
- System Utilities: Various productivity tools

## Niri on Arch Linux

Install the session and desktop tools before running `./install.sh` on a new machine.

```sh
sudo pacman -S --needed niri dux-shell xwayland-satellite xdg-desktop-portal-gnome xdg-desktop-portal-gtk kitty polkit-kde-agent fcitx5
sudo pacman -S --needed gnome-calculator grim slurp satty wf-recorder libnotify playerctl brightnessctl
sudo pacman -S --needed dolphin kio-extras smbclient kio-fuse ffmpegthumbs kdegraphics-thumbnailers ark konsole
xdg-mime default org.kde.dolphin.desktop inode/directory
kwriteconfig6 --file dolphinrc --group IconsMode --key PreviewSize 128
```

Select **Niri** in Ly. Niri starts Dux Shell for this session only.
Each machine can override the shared layout, colors, displays, keybindings
and input settings through DMS files in `~/.config/niri/dms/`.
Run `niri validate` after editing `niri/config.kdl`.

Press Super+Space for the DMS launcher, Super+Shift+/ for help,
Super+T for Kitty and
Super+Z for the overview. Super+Tab cycles recent windows and Super+Shift+Tab cycles in reverse.
Super+R cycles column widths. Super+W closes a window.
Super+Shift+W toggles tabbed display for the current column.

| Super + key | Action |
| --- | --- |
| F / M / Shift+F | Toggle floating / fullscreen / maximize |
| V / Shift+V | Clipboard / switch focus between floating and tiled windows |
| Grave / E / C | Quick terminal / Dolphin / calculator |
| S / Shift+S / Ctrl+S | Toggle scratchpad / park focused window / remove focused window from scratchpad |
| Comma | DMS settings |
| Ctrl+Comma / Ctrl+Period | Pull a window into the current column / move the focused window into its own column |
| B / Shift+N | Wallpaper / notifications |
| P / Alt+I | Power menu / toggle idle inhibition |
| A / Shift+A | Annotate a region in Satty / screenshot window |
| Q | Start or stop recording a region with audio to `~/Videos` |

Press Escape to cancel region selection. Run `scripts/record-screen.sh status`
to check for an active recording.

### Dolphin

Super+E opens Dolphin floating at half width. Super+F toggles floating.
F3 toggles split view and F4 toggles the embedded Konsole terminal.
Ctrl+L accepts paths such as `smb://server/share/` and `sftp://user@server/`.

## Archived configurations

The installer skips everything under `archive/`.

- Sway, Waybar, Mako and Fuzzel use the old scripts and wallpapers.
  To restore the desktop, copy `archive/scripts/` and `archive/wallpapers/`
  back to the repository root and link the four configuration directories
  under `~/.config/`.
- The archived tmux configuration is independent of the Herdr prefix module.
- MPD and ncmpcpp settings live in `archive/mpd/` and `archive/ncmpcpp/`.
- Unloaded Copilot and SQL modules retain their paths under `archive/nvim/`.

## Contributing

While this is primarily a personal configuration repository, suggestions and improvements are welcome. Please open an issue or submit a pull request.

## Acknowledgments

- Inspired by various dotfiles repositories in the community
- Special thanks to the open source community for creating these amazing tools
