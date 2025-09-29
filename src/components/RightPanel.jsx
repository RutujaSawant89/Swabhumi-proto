// src/components/RightPanel.jsx
import React from "react";

export default function RightPanel({ selected }) {
  const assets = selected?.assetCounts || { pond: 0, farm: 0, forest: 0 };
  return (
    <aside className="w-80 bg-white border-l border-gray-100 p-6">
      <h3 className="text-lg font-semibold">Decision Support</h3>
      <p className="text-xs text-gray-500 mb-4">FRA Atlas — Recommendations & KPIs</p>

      <div className="bg-gray-50 rounded-lg p-4 mb-4 shadow-sm">
        <div className="font-semibold">{selected?.name ?? "No selection"}</div>
        <div className="mt-2 text-sm text-gray-600">
          <div>Claims: {selected?.claims ?? "-"}</div>
          <div>Rejection rate: {selected?.rejRate ?? "-"}</div>
          <div>Titles: {selected?.titles ?? "-"}</div>
          <div>Area: {selected?.areaHa ? `${selected.areaHa} ha` : "- ha"}</div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-xs text-gray-500">Ponds</div>
            <div className="font-bold text-lg">{assets.pond ?? 0}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Farms</div>
            <div className="font-bold text-lg">{assets.farm ?? 0}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Forest</div>
            <div className="font-bold text-lg">{assets.forest ?? 0}</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="font-semibold mb-2">DSS Recommendations</div>
        <div className="text-sm text-gray-500">Prototype: AI + rule-based DSS will use asset counts, water-index and FRA claims to prioritise schemes.</div>
      </div>
    </aside>
  );
}
