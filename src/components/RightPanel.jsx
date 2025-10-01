import React from "react";

/*
RightPanel receives 'selection' object from App state:
 { id, name, areaHa, claims, rejRate, assetCounts }
*/
export default function RightPanel({ selection = null }) {
  const s = selection;
  return (
    <aside className="w-80 border-l bg-white p-6 overflow-auto">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Decision Support</h3>
          <div className="text-sm text-slate-500">FRA Atlas — Recommendations & KPIs</div>
        </div>
      </div>

      <div className="mt-6 bg-slate-50 rounded-lg p-4 border">
        <div className="text-sm text-slate-500 font-medium">Selection</div>
        <div className="mt-2 text-lg font-semibold text-slate-800">{s?.name ?? "No selection"}</div>

        <div className="mt-4 text-sm space-y-2 text-slate-700">
          <div>Area: <span className="font-medium">{s?.areaHa ? `${s.areaHa} ha` : "-"}</span></div>
          <div>Claims: <span className="font-medium">{s?.claims ?? "-"}</span></div>
          <div>Rejection rate: <span className="font-medium">{s?.rejRate ?? "-"}</span></div>
        </div>

        <div className="mt-4 flex gap-2">
          <button className="bg-sky-600 text-white px-3 py-1 rounded-md">Layer on Map</button>
          <button className="bg-emerald-500 text-white px-3 py-1 rounded-md">Apply</button>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-lg p-4 border">
        <div className="font-semibold text-slate-700">DSS Recommendations</div>
        <div className="mt-2 text-sm text-slate-500">No recommendations for selected area</div>
      </div>

      <div className="mt-6 text-sm text-slate-500">
        <div>Prototype: AI + rule-based DSS will use asset counts, water-index and FRA claims to prioritise schemes.</div>
      </div>
    </aside>
  );
}
