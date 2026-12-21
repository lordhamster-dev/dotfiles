# Leave the desktop and session type to Ly.
if [ -z "$WAYLAND_DISPLAY" ] && [ "$XDG_VTNR" = 1 ]; then
  export XIM=fcitx
  export XIM_PROGRAM=fcitx
  export INPUT_METHOD=fcitx
  # Keep this unset so GTK applications can use Wayland's native input method.
  # export GTK_IM_MODULE=fcitx
  export QT_IM_MODULE=fcitx
  export XMODIFIERS=@im=fcitx
  export SDL_IM_MODULE=fcitx
  export QT_QPA_PLATFORMTHEME=qt6ct
fi
