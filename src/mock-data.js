// src/mock-data.js
export const adminBoundaries = {
  type: "FeatureCollection",
  features: [
    // Odisha (sample, one district polygon)
    {
      type: "Feature",
      properties: { id: "ODISHA", name: "Odisha", status: "yellow", level: "state" },
      geometry: {
        type: "Polygon",
        coordinates: [[[85.0,20.0],[87.5,20.0],[87.5,21.8],[85.0,21.8],[85.0,20.0]]]
      }
    },
    // Tripura (sample)
    {
      type: "Feature",
      properties: { id: "TRIPURA", name: "Tripura", status: "green", level: "state" },
      geometry: {
        type: "Polygon",
        coordinates: [[[91.0,23.7],[92.8,23.7],[92.8,24.6],[91.0,24.6],[91.0,23.7]]]
      }
    },
    // Madhya Pradesh sample
    {
      type: "Feature",
      properties: { id: "MADHYA_PRADESH", name: "Madhya Pradesh", status: "red", level: "state" },
      geometry: {
        type: "Polygon",
        coordinates: [[[74.0,21.0],[82.0,21.0],[82.0,26.0],[74.0,26.0],[74.0,21.0]]]
      }
    },

    // small district polygons inside Odisha for demo:
    {
      type: "Feature",
      properties: { id: "KENDRAPARA", name: "Kendrapara (dist)", status: "green", level: "district", parent: "ODISHA" },
      geometry: { type: "Polygon", coordinates: [[[86.2,20.3],[86.5,20.3],[86.5,20.6],[86.2,20.6],[86.2,20.3]]] }
    },
    {
      type: "Feature",
      properties: { id: "KESINGA", name: "Kesinga (village-area)", status: "yellow", level: "village", parent: "ODISHA", parentDistrict: "KENDRAPARA" },
      geometry: { type: "Polygon", coordinates: [[[86.3,20.35],[86.42,20.35],[86.42,20.45],[86.3,20.45],[86.3,20.35]]] }
    },

    // Tripura district/village samples
    {
      type: "Feature",
      properties: { id: "WEST_TRIPURA", name: "West Tripura (dist)", status: "yellow", level: "district", parent:"TRIPURA" },
      geometry: { type: "Polygon", coordinates: [[[91.3,23.9],[91.9,23.9],[91.9,24.2],[91.3,24.2],[91.3,23.9]]] }
    },
    {
      type: "Feature",
      properties: { id: "TRI_VILL_1", name: "Trp Village 1", status: "red", level: "village", parent:"TRIPURA", parentDistrict:"WEST_TRIPURA" },
      geometry: { type: "Polygon", coordinates: [[[91.45,24.0],[91.6,24.0],[91.6,24.12],[91.45,24.12],[91.45,24.0]]] }
    }
  ]
};

export const assetsGeoJSON = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { type: "pond" }, geometry: { type: "Point", coordinates: [86.35,20.39] } },
    { type: "Feature", properties: { type: "farm" }, geometry: { type: "Polygon", coordinates: [[[86.33,20.36],[86.34,20.36],[86.34,20.37],[86.33,20.37],[86.33,20.36]]] } },
    { type: "Feature", properties: { type: "forest" }, geometry: { type: "Polygon", coordinates: [[[91.5,24.02],[91.55,24.02],[91.55,24.06],[91.5,24.06],[91.5,24.02]]] } }
  ]
};

export function getYearlyStats(id) {
  return Array.from({ length: 9 }).map((_, i) => ({ year: 2017 + i, titles: Math.floor(Math.random() * 100) }));
}
