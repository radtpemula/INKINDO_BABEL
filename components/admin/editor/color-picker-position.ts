export type ColorPanelKind = "text" | "highlight";

export interface PopoverPosition {
  readonly top: number;
  readonly left: number;
}

export interface TriggerRectLike {
  readonly left: number;
  readonly top: number;
  readonly bottom: number;
}

export const PANEL_ESTIMATED_WIDTH: Readonly<Record<ColorPanelKind, number>> = {
  text: 224,
  highlight: 324,
};

export const PANEL_ESTIMATED_HEIGHT: Readonly<Record<ColorPanelKind, number>> = {
  text: 185,
  highlight: 195,
};

export function computePopoverPosition(
  rect: TriggerRectLike,
  panelWidth: number,
  panelHeight: number,
  viewportWidth: number,
  viewportHeight: number
): PopoverPosition {
  const margin = 8;
  const effectiveWidth = Math.min(panelWidth, Math.max(200, viewportWidth - margin * 2));
  const left = Math.max(margin, Math.min(rect.left, viewportWidth - effectiveWidth - margin));

  let top = rect.bottom + 6;
  if (top + panelHeight > viewportHeight - margin && rect.top - panelHeight - 6 >= margin) {
    top = rect.top - panelHeight - 6;
  } else {
    top = Math.max(margin, Math.min(top, viewportHeight - panelHeight - margin));
  }

  return { top, left };
}
