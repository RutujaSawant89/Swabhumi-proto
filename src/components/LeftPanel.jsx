import React, { useEffect, useState } from "react";

/*
LeftPanel responsibilities:
 - load district list (from /data/odisha_districts.geojson or tripura)
 - load villages when district selected (from /data/odisha_villages.geojson)
 - call props callbacks:
     onSelectDistrict(name)
     onSelectVillage(vObj)
*/
export default function LeftPanel({ onSelectDistrict = ()=>{}, onSelectVillage = ()=>{} }) {
  const [stateKey, setStateKey] = useState("odisha");
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedVillage, setSelectedVillage] = useState("");

  useEffect(() => {
    const url = stateKey === "odisha" ? "/data/odisha_districts.geojson" : "/data/tripura_districts.geojson";
    fetch(url)
      .then(r => r.json())
      .then(geo => {
        const list = (geo.features || []).map(f => {
          const name = f.properties?.DTNAME || f.properties?.district || f.properties?.NAME_2 || f.properties?.NAME || "Unknown";
          return { id: name, name };
        });
        // dedupe and sort
        const uniq = Array.from(new Map(list.map(i => [i.id.toString().toUpperCase(), i])).values()).sort((a,b)=>a.name.localeCompare(b.name));
        setDistricts(uniq);
      })
      .catch(()=> setDistricts([]));

    setSelectedDistrict("");
    setSelectedVillage("");
    setVillages([]);
  }, [stateKey]);

  useEffect(() => {
    onSelectDistrict(selectedDistrict || null);

    if (!selectedDistrict) {
      setVillages([]);
      onSelectVillage(null);
      return;
    }

    // load combined villages and filter by district (adjust property name if needed)
    fetch("/data/odisha_villages.geojson")
      .then(r => r.json())
      .then(geo => {
        const filtered = (geo.features || []).filter(f => {
          const parent = (f.properties?.district || f.properties?.DTNAME || f.properties?.DISTRICT || "").toString();
          return parent && parent.toUpperCase().includes(selectedDistrict.toUpperCase());
        }).map((f, idx) => {
          const name = f.properties?.village || f.properties?.NAME || f.properties?.VILLAGE || `Village ${idx+1}`;
          // compute quick centroid for polygons if needed
          let coords = null;
          try {
            if (f.geometry?.type === "Point") coords = f.geometry.coordinates.slice();
            else if (Array.isArray(f.geometry?.coordinates?.[0])) {
              const ring = f.geometry.coordinates[0];
              const avg = ring.reduce((acc,p)=>[acc[0]+p[0], acc[1]+p[1]],[0,0]).map(v => v/ring.length);
              coords = avg;
            }
          } catch(e) {}
          return { id: f.properties?.id || `${selectedDistrict}-v-${idx}`, name, coords };
        }).sort((a,b)=> a.name.localeCompare(b.name));
        setVillages(filtered);
      })
      .catch(()=> setVillages([]));

  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedVillage) { onSelectVillage(null); return; }
    const v = villages.find(x=>x.id === selectedVillage);
    onSelectVillage(v || { id:selectedVillage, name:selectedVillage, coords:null });
  }, [selectedVillage, villages]);

  return (
    <aside className="w-80 bg-slate-900 text-white p-6 overflow-auto">
      <h1 className="text-3xl font-extrabold text-orange-400 mb-6">SWABHUMI</h1>

      <div className="mb-4">
        <label className="block text-sm mb-2 text-slate-300">Select State</label>
        <select className="w-full bg-slate-800 border border-slate-700 px-3 py-2 rounded"
                value={stateKey}
                onChange={e => setStateKey(e.target.value)}>
          <option value="odisha">Odisha</option>
          <option value="tripura">Tripura</option>
        </select>
      </div>

      <div className="mb-4">
        <label className="block text-sm mb-2 text-slate-300">Select District</label>
        <select className="w-full bg-slate-800 border border-slate-700 px-3 py-2 rounded"
                value={selectedDistrict}
                onChange={e=> setSelectedDistrict(e.target.value)}>
          <option value="">Select District</option>
          {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      <div className="mb-6">
        <label className="block text-sm mb-2 text-slate-300">Select Village</label>
        <select className="w-full bg-slate-800 border border-slate-700 px-3 py-2 rounded"
                value={selectedVillage}
                onChange={e=> setSelectedVillage(e.target.value)}>
          <option value="">Select Village</option>
          {villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>

      <div className="text-slate-400 text-sm mb-4">Upload Data</div>
      <input type="file" className="text-xs text-slate-300 mb-6" />

      <div className="text-slate-300 font-semibold mb-2">Filters:</div>
      <div className="mb-6 text-sm space-y-2">
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Green (Approved)</label>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Yellow (Pending)</label>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Red (Rejected)</label>
      </div>

      <div className="text-orange-300 font-semibold mb-2">Legend</div>
      <ul className="text-sm space-y-2">
        <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Approved</li>
        <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Pending</li>
        <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Rejected</li>
      </ul>
    </aside>
  );
}