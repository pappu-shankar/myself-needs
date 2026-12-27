import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const addRoom = vi.fn();
const setGeometry = vi.fn();
const addFurniture = vi.fn();
vi.mock("@/modules/house/actions/rooms", () => ({
  addRoomAction: (_: unknown, data: FormData) => addRoom(data),
  setRoomGeometryAction: (input: unknown) => setGeometry(input),
}));
vi.mock("@/modules/house/actions/furniture", () => ({
  addFurnitureAction: (_: unknown, data: FormData) => addFurniture(data),
}));

import { FloorPlan2D } from "./floor-plan-2d";

const room = {
  id: 1,
  name: "Den",
  type: "other" as const,
  x: 0,
  z: 0,
  width: 4,
  depth: 4,
  wallHeight: null,
  color: null,
  material: null,
  notes: null,
};

// jsdom has no pointer capture or SVG geometry. One client pixel is one metre
// here, and the plan covers 100×100 of them.
beforeAll(() => {
  Element.prototype.setPointerCapture = () => {};
  const svg = SVGSVGElement.prototype as unknown as Record<string, unknown>;
  svg.getScreenCTM = () => ({ inverse: () => null });
  svg.createSVGPoint = () => ({
    x: 0,
    y: 0,
    matrixTransform() {
      return { x: this.x, y: this.y };
    },
  });
  SVGSVGElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
});

const onSelect = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  addRoom.mockResolvedValue({ ok: true, data: { id: 9 } });
  setGeometry.mockResolvedValue({ ok: true });
  addFurniture.mockResolvedValue({ ok: true, data: { id: 7 } });
});

function setup() {
  return render(
    <FloorPlan2D
      floorId={5}
      rooms={[room]}
      openingsByRoom={{}}
      furnitureByRoom={{}}
      onSelect={onSelect}
    />,
  );
}

const pointer = (clientX: number, clientY: number, extra: object = {}) => ({
  pointerId: 1,
  pointerType: "touch",
  isPrimary: true,
  button: 0,
  clientX,
  clientY,
  ...extra,
});

function drag(target: Element, from: [number, number], to: [number, number]) {
  fireEvent.pointerDown(target, pointer(...from));
  fireEvent.pointerMove(target, pointer(...to));
  fireEvent.pointerUp(target, pointer(...to));
}

describe("dragging from the furniture catalog", () => {
  it("places the item in the room it is let go over, by touch", async () => {
    setup();
    const chip = screen.getByText("Chair");

    fireEvent.pointerDown(chip, pointer(200, 200));
    expect(screen.getByTestId("furniture-ghost").textContent).toBe("Chair");
    fireEvent.pointerUp(chip, pointer(2, 2));

    expect(screen.queryByTestId("furniture-ghost")).toBeNull();
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith({ kind: "furniture", id: 7 }));
    const sent = addFurniture.mock.calls[0][0] as FormData;
    expect(sent.get("roomId")).toBe("1");
    expect(sent.get("category")).toBe("chair");
  });

  it("does nothing outside the plan, outside a room, or when cancelled", () => {
    setup();
    const chip = screen.getByText("Chair");

    drag(chip, [200, 200], [200, 2]);
    drag(chip, [200, 200], [50, 50]);
    fireEvent.pointerDown(chip, pointer(200, 200));
    fireEvent.pointerCancel(chip, pointer(2, 2));
    fireEvent.pointerUp(chip, pointer(2, 2));

    expect(screen.queryByTestId("furniture-ghost")).toBeNull();
    expect(addFurniture).not.toHaveBeenCalled();
  });

  it("shows the notice when the app cannot be reached", async () => {
    addFurniture.mockRejectedValue(new TypeError("Failed to fetch"));
    setup();

    drag(screen.getByText("Chair"), [200, 200], [2, 2]);

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't reach the app");
    expect(screen.getByText("Den")).toBeTruthy();
  });
});

describe("dragging on the plan", () => {
  it("resizes from the corner handle and moves from the body", async () => {
    const { container } = setup();

    drag(screen.getByTestId("resize-1"), [4, 4], [5, 6]);
    await waitFor(() =>
      expect(setGeometry).toHaveBeenCalledWith({ id: 1, x: 0, z: 0, width: 5, depth: 6 }),
    );

    drag(container.querySelector("rect.cursor-move")!, [1, 1], [3, 2]);
    await waitFor(() =>
      expect(setGeometry).toHaveBeenCalledWith({ id: 1, x: 2, z: 1, width: 4, depth: 4 }),
    );
    expect(addRoom).not.toHaveBeenCalled();
  });

  it("forgets a cancelled drag and ignores a second finger", () => {
    const { container } = setup();
    const svg = container.querySelector("svg.bg-background")!;

    fireEvent.pointerDown(svg, pointer(10, 10));
    fireEvent.pointerCancel(svg, pointer(20, 20));
    fireEvent.pointerUp(svg, pointer(20, 20));
    drag(screen.getByTestId("resize-1"), [4, 4], [4, 4]);
    fireEvent.pointerDown(svg, pointer(10, 10, { isPrimary: false }));
    fireEvent.pointerUp(svg, pointer(20, 20, { isPrimary: false }));

    expect(addRoom).not.toHaveBeenCalled();
    expect(setGeometry).not.toHaveBeenCalled();
  });

  it("draws a new room and keeps the page when the connection is lost", async () => {
    addRoom.mockRejectedValue(new TypeError("Failed to fetch"));
    const { container } = setup();

    drag(container.querySelector("svg.bg-background")!, [10, 10], [13, 14]);

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't reach the app");
  });
});
