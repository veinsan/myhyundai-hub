import type { CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";

export interface PlacedCargoItem {
  item: CargoItemSpec;
  instanceIndex: number;
  position: [number, number, number];
  overflows: boolean;
}

/**
 * Deterministic 3D shelf-packing algorithm placing millimeter-scaled cargo items
 * inside the active cargo bay behind the furthest upright seat row.
 */
export function computeCargoPlacement(
  vehicle: VehicleSpec,
  seatConfig: SeatConfiguration,
  selectedCargoIds: string[],
  cargoCatalog: CargoItemSpec[]
): { placed: PlacedCargoItem[]; usedLiters: number; capacityLiters: number; hasOverflow: boolean } {
  const profile = vehicle.cabin3D;
  const capacityLiters =
    seatConfig === "all-up"
      ? vehicle.cargoLiters.allUp
      : seatConfig === "row3-folded"
        ? vehicle.cargoLiters.row3Folded
        : vehicle.cargoLiters.row23Folded;

  if (!profile) {
    return { placed: [], usedLiters: 0, capacityLiters, hasOverflow: false };
  }

  const [bayWmm, , bayDmm] = profile.bayMmByConfig[seatConfig];
  const bayW = bayWmm / 1000;
  const bayD = bayDmm / 1000;
  const halfLen = vehicle.dimensionsMm.length / 2000;
  const rearEdgeZ = halfLen - 0.28;
  const frontEdgeZ = rearEdgeZ - bayD;
  const floorY = vehicle.dimensionsMm.groundClearance / 1000 + 0.17;

  const items: CargoItemSpec[] = [];
  for (const id of selectedCargoIds) {
    const found = cargoCatalog.find((c) => c.id === id);
    if (found) items.push(found);
  }

  let cursorX = -bayW / 2 + 0.04;
  let cursorZ = rearEdgeZ - 0.04;
  let currentRowDepth = 0;
  let usedLiters = 0;
  let hasOverflow = false;

  const placed: PlacedCargoItem[] = items.map((item, idx) => {
    const w = item.dimensionsMm.width / 1000;
    const h = item.dimensionsMm.height / 1000;
    const d = item.dimensionsMm.depth / 1000;

    if (cursorX + w > bayW / 2 - 0.02) {
      cursorX = -bayW / 2 + 0.04;
      cursorZ -= currentRowDepth + 0.05;
      currentRowDepth = 0;
    }

    const posX = cursorX + w / 2;
    const posZ = cursorZ - d / 2;
    const posY = floorY + h / 2;

    cursorX += w + 0.05;
    currentRowDepth = Math.max(currentRowDepth, d);
    usedLiters += item.volumeLiters;

    const exceedsDepth = posZ - d / 2 < frontEdgeZ - 0.04;
    const exceedsVolume = usedLiters > capacityLiters;
    const overflows = exceedsDepth || exceedsVolume;
    if (overflows) hasOverflow = true;

    return {
      item,
      instanceIndex: idx,
      position: [posX, posY, posZ],
      overflows,
    };
  });

  return { placed, usedLiters, capacityLiters, hasOverflow };
}
