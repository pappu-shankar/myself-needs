import type { ThreeEvent } from "@react-three/fiber";
import type { HouseSelection } from "./selection";

/**
 * Click-to-select handlers for a mesh representing one house entity — a
 * pointer cursor on hover plus a click (a tap on a phone) reported up to
 * `HouseWorkspace`, which opens that entity's own edit dialog. The hover
 * cursor is decoration only; selecting never depends on it. Omitted entirely
 * when the viewer has no `onSelect`.
 */
export function selectableProps(
  onSelect: ((selection: HouseSelection) => void) | undefined,
  selection: HouseSelection,
) {
  if (!onSelect) return {};
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelect(selection);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto";
    },
  };
}
