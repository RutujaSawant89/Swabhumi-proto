// src/components/LeftPanel.jsx
import React, { useEffect, useState } from "react";

export default function LeftPanel({ onSelect }) {
  const [states, setStates] = useState([]); // if you have multi-state geojson; otherwise districts
  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");

  useEffect(() => {
    fetch("/data/odisha_districts.geojson")
      .then(r => r.json())
      .then(geojson => {
        // simple mapping: features -> districts array
        const ds = (geojson.features || []).map(f => ({
          id: f.properties?.id || f.properties?.NAME || f.properties?.name,
          name: f.properties?.name || f.properties?.NAME || f.properties?.DISTRICT || f.properties?.district,
          props: f.properties
        }));
        setDistricts(ds);
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <aside className="w-72 bg-slate-900 text-white p-4">
      <h2 className="text-orange-400 text-2xl font-bold mb-4">SWABHUMI</h2>

      <label className="block text-sm font-semibold mb-2">Select District</label>
      <select
        className="w-full bg-slate-800 text-white p-2 rounded mb-4"
        value={selectedDistrict}
        onChange={(e) => {
          const id = e.target.value;
          setSelectedDistrict(id);
          const sel = districts.find(d => d.id === id);
          if (sel && onSelect) onSelect({ id: sel.id, name: sel.name });
        }}
      >
        <option value="">Select District</option>
        {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>

      <div className="mt-6">
        <strong>Filters:</strong>
        <div><label><input type="checkbox" defaultChecked /> Green (Approved)</label></div>
        <div><label><input type="checkbox" defaultChecked /> Yellow (Pending)</label></div>
        <div><label><input type="checkbox" defaultChecked /> Red (Rejected)</label></div>
      </div>
    </aside>
  );
}
