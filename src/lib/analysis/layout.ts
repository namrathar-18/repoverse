// Deterministic treemap city layout. The same repo content always yields the
// same city (spatial memory). Directories become districts; files become
// buildings placed inside their district. Uses a squarified treemap so
// rectangles stay close to square and the map is readable.

import type { Building, CityLayout, District, FileNode } from "@/lib/types";

interface Rect {
  x: number;
  z: number;
  w: number;
  d: number;
}

interface WeightedItem {
  key: string;
  weight: number;
}

// Squarified treemap: lay weighted items into `rect`, return a rect per item.
function squarify(items: WeightedItem[], rect: Rect): Map<string, Rect> {
  const result = new Map<string, Rect>();
  const total = items.reduce((s, i) => s + i.weight, 0) || 1;
  const area = rect.w * rect.d;
  const scaled = items.map((i) => ({ key: i.key, area: (i.weight / total) * area }));

  let { x, z, w, d } = rect;
  let row: { key: string; area: number }[] = [];
  const remaining = [...scaled];

  const worst = (r: { area: number }[], length: number): number => {
    const s = r.reduce((a, b) => a + b.area, 0);
    const max = Math.max(...r.map((i) => i.area));
    const min = Math.min(...r.map((i) => i.area));
    const s2 = s * s;
    const l2 = length * length;
    return Math.max((l2 * max) / s2, s2 / (l2 * min));
  };

  const layoutRow = (r: { key: string; area: number }[], horizontal: boolean) => {
    const s = r.reduce((a, b) => a + b.area, 0);
    if (horizontal) {
      const rowH = s / w;
      let cx = x;
      for (const item of r) {
        const cw = item.area / rowH;
        result.set(item.key, { x: cx, z, w: cw, d: rowH });
        cx += cw;
      }
      z += rowH;
      d -= rowH;
    } else {
      const rowW = s / d;
      let cz = z;
      for (const item of r) {
        const cd = item.area / rowW;
        result.set(item.key, { x, z: cz, w: rowW, d: cd });
        cz += cd;
      }
      x += rowW;
      w -= rowW;
    }
  };

  while (remaining.length > 0) {
    const horizontal = w >= d;
    const length = horizontal ? w : d;
    const next = remaining[0];
    const withNext = [...row, next];
    if (row.length === 0 || worst(withNext, length) <= worst(row, length)) {
      row = withNext;
      remaining.shift();
    } else {
      layoutRow(row, horizontal);
      row = [];
    }
  }
  if (row.length > 0) layoutRow(row, w >= d);
  return result;
}

const GAP = 0.12; // gap between districts / buildings (world units)

function inset(rect: Rect, by: number): Rect {
  const w = Math.max(rect.w - by * 2, 0.01);
  const d = Math.max(rect.d - by * 2, 0.01);
  return { x: rect.x + by, z: rect.z + by, w, d };
}

export function buildLayout(files: FileNode[]): CityLayout {
  // Group by directory (top two levels for readable districts).
  const groups = new Map<string, FileNode[]>();
  for (const f of files) {
    const parts = f.dir.split("/").filter(Boolean);
    const district = parts.slice(0, 2).join("/") || "(root)";
    if (!groups.has(district)) groups.set(district, []);
    groups.get(district)!.push(f);
  }

  const SIZE = 100;
  const ground: Rect = { x: 0, z: 0, w: SIZE, d: SIZE };

  const districtItems: WeightedItem[] = [...groups.entries()]
    .map(([key, fs]) => ({
      key,
      weight: fs.reduce((s, f) => s + Math.max(f.loc, 1), 0),
    }))
    .sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));

  const districtRects = squarify(districtItems, ground);

  const districts: District[] = [];
  const buildings: Building[] = [];

  for (const [dir, fs] of groups) {
    const outer = districtRects.get(dir)!;
    const rect = inset(outer, GAP);
    districts.push({
      dir,
      x: rect.x - SIZE / 2,
      z: rect.z - SIZE / 2,
      w: rect.w,
      d: rect.d,
      depth: dir.split("/").length,
    });

    const fileItems: WeightedItem[] = fs
      .map((f) => ({ key: f.path, weight: Math.max(f.loc, 1) }))
      .sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));

    const fileRects = squarify(fileItems, rect);
    for (const f of fs) {
      const br = inset(fileRects.get(f.path)!, GAP / 2);
      buildings.push({
        path: f.path,
        x: br.x + br.w / 2 - SIZE / 2,
        z: br.z + br.d / 2 - SIZE / 2,
        w: br.w,
        d: br.d,
        height: 1 + Math.log2(f.complexity + 1) * 2.2,
        churn: f.churn,
        risk: f.risk,
        language: f.language,
      });
    }
  }

  return { buildings, districts, bounds: { w: SIZE, d: SIZE } };
}
