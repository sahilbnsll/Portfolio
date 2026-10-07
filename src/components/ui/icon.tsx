import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Glyphs available in the self-hosted Material Symbols Rounded subset
 * (`src/fonts/material-symbols-rounded.woff2`, taken from Reactive Resume). An icon missing from
 * this list would render nothing, so the type only allows these names.
 *
 * Material Symbols: Apache License 2.0, Google. Subset and Icon pattern: Reactive Resume (MIT).
 */
export const ICON_NAMES = [
  "account_circle",
  "add",
  "add_a_photo",
  "add_circle",
  "arrow_back",
  "arrow_downward",
  "arrow_forward",
  "arrow_outward",
  "arrow_upward",
  "attach_file",
  "auto_awesome",
  "auto_fix_high",
  "bolt",
  "bookmark",
  "bug_report",
  "calendar_add_on",
  "calendar_month",
  "calendar_today",
  "call",
  "chat",
  "check",
  "check_box",
  "check_box_outline_blank",
  "check_circle",
  "chevron_left",
  "chevron_right",
  "circle",
  "close",
  "close_fullscreen",
  "cloud_done",
  "cloud_off",
  "code",
  "compress",
  "content_copy",
  "content_cut",
  "contrast",
  "dark_mode",
  "data_object",
  "delete",
  "delete_forever",
  "description",
  "desktop_windows",
  "download",
  "draft",
  "drag_indicator",
  "edit",
  "edit_square",
  "error",
  "event",
  "expand_less",
  "expand_more",
  "fact_check",
  "fingerprint",
  "format_align_center",
  "format_align_justify",
  "format_align_left",
  "format_align_right",
  "format_bold",
  "format_clear",
  "format_indent_decrease",
  "format_indent_increase",
  "format_italic",
  "format_list_bulleted",
  "format_list_numbered",
  "format_paragraph",
  "format_size",
  "format_strikethrough",
  "format_underlined",
  "grid_view",
  "history",
  "home",
  "horizontal_rule",
  "hourglass_empty",
  "hub",
  "import_export",
  "info",
  "ink_highlighter",
  "insights",
  "ios_share",
  "key",
  "keyboard_return",
  "language",
  "left_panel_close",
  "left_panel_open",
  "light_mode",
  "link",
  "link_off",
  "location_on",
  "lock",
  "lock_open",
  "logout",
  "mail",
  "menu",
  "menu_book",
  "more_horiz",
  "more_vert",
  "motion_mode",
  "note_add",
  "notes",
  "open_in_full",
  "open_in_new",
  "palette",
  "passkey",
  "password",
  "pause",
  "picture_as_pdf",
  "play_arrow",
  "print",
  "public",
  "radio_button_unchecked",
  "redo",
  "refresh",
  "remove",
  "restart_alt",
  "restore_from_trash",
  "scan_delete",
  "schedule",
  "school",
  "search",
  "search_off",
  "sell",
  "settings",
  "short_text",
  "star",
  "stop",
  "stop_circle",
  "sync",
  "sync_problem",
  "text_fields",
  "title",
  "translate",
  "trending_up",
  "tune",
  "undo",
  "upload",
  "upload_file",
  "verified",
  "vertical_align_center",
  "vertical_split",
  "view_agenda",
  "view_kanban",
  "view_list",
  "visibility",
  "visibility_off",
  "volunteer_activism",
  "warning",
  "wifi_off",
  "work",
  "zoom_in",
  "zoom_out",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

type IconProps = Omit<React.ComponentProps<"span">, "children"> & {
  name: IconName;
  /** The filled glyph, for a selected state. */
  filled?: boolean;
  /** Glyph size in CSS pixels (20 desktop, 24 touch in the source system). */
  size?: number;
};

/**
 * A Material Symbols Rounded glyph at weight 300, drawn from `data-icon` by CSS so the
 * ligature name never becomes text (copy, find-in-page and screen readers see nothing).
 * Decorative: the control it sits in carries the accessible name.
 */
export function Icon({ name, filled = false, size = 20, className, style, ...props }: IconProps) {
  return (
    <span
      aria-hidden="true"
      translate="no"
      {...props}
      data-icon={name}
      className={cn("material-symbol", className)}
      style={{
        fontSize: size,
        fontVariationSettings: `"FILL" ${filled ? 1 : 0}, "wght" 300, "GRAD" 0, "opsz" ${size >= 24 ? 24 : 20}`,
        ...style,
      }}
    />
  );
}
