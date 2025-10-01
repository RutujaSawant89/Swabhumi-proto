// src/App.jsx
// src/App.jsx
// Full updated single-file React prototype with:
// - GeoJSON-driven Odisha FRA atlas (client-side demo)
// - Explainable DSS recommendations
// - Each recommendation is collapsible AND has an "Explain" transparent modal
// - Right column scrollable; map layout fixed
//
// Drop this file into your project (replace existing App.jsx). Requires:
// react, react-dom, react-leaflet, leaflet, recharts
//
// NOTE: This file uses the same heuristics/fallbacks as the previous prototype.
// It shows explainability by showing which resource values and feature properties
// contributed to the recommendation.

import React, { useEffect, useState, useMemo, useRef } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

/* ---------------- Header ---------------- */
// Replace your existing Header() with this version
function Header() {
  const titleStyle = {
    // text gradient: saffron -> transparent (white background shows through) -> green
    background: "linear-gradient(90deg, #ff7f2a 0%, #9ad68a 50%, #138808 100%)",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    fontSize: 30,
    fontWeight: 900,
    letterSpacing: "0.8px",
    lineHeight: 1.10
  };

  return (
    <header style={{ width: "100%", background: "#fff", borderBottom: "1px solid rgba(14,20,30,0.06)" }}>
      <div style={{ maxWidth: 1260, margin: "0 auto", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 84 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img src="/MotaLogo.png" alt="Government crest" style={{ height: 56, width: 56, objectFit: "contain", borderRadius: 6, background: "rgba(15,23,42,0.03)", padding: 6 }} onError={(e)=>e.target.style.display='none'} />
          <div style={{ lineHeight: 1 }}>
            <div style={{ fontSize: 12, color: "#475569", fontWeight: 600 }}>Ministry of Tribal Affairs</div>
            <div style={{ fontSize: 14, color: "#6b7280", fontWeight: 500 }}>Government of India</div>
          </div>
        </div>

        <div style={{ textAlign: "center" }}>
          <div style={titleStyle}>SWABHUMI — <span style={{ color: "#0b5fa6", fontWeight: 600 }}>FRA ATLAS</span></div>
          <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>A digital platform for tribal welfare</div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#ecfdf5", border: "1px solid #bbf7d0", padding: "6px 10px", borderRadius: 999, color: "#047857", fontSize: 13, fontWeight: 600 }}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            System Online
          </div>
          <button title="हिन्दी" style={{ fontSize: 13, border: "1px solid #e6eef8", padding: "6px 10px", borderRadius: 8, background: "white", cursor: "pointer" }} onClick={()=>alert('Switch language (demo)')}>हिन्दी</button>
        </div>
      </div>
    </header>
  );
}


/* ---------- Leaflet icon fix ---------- */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png"
});

/* ---------- FitBounds helper ---------- */
function FitBounds({ geojson }) {
  const map = useMap();
  useEffect(() => {
    if (!geojson) return;
    try {
      const layer = L.geoJSON(geojson);
      const b = layer.getBounds();
      if (b && b.isValid && b.isValid()) map.fitBounds(b, { padding: [20, 20] });
    } catch (e) {}
  }, [geojson, map]);
  return null;
}

/* ---------- Static KPI stats (from your PDF) ---------- */
const odishaStats = {
  claims_received_total: 768373,
  titles_distributed_total: 472119,
  claims_rejected: 146340,
  total_disposed: 618459,
  forest_acres: 3832988.68
};

/* ---------- Area + resource extraction + DSS ---------- */
function approxAreaHa(geometry) {
  try {
    const coords = geometry && geometry.coordinates && geometry.coordinates[0];
    if (!coords || !coords.length) return 0;
    let area = 0;
    for (let i = 0; i < coords.length; i++) {
      const [x1, y1] = coords[i];
      const [x2, y2] = coords[(i + 1) % coords.length];
      const latAvg = (y1 + y2) * 0.5 * (Math.PI/180);
      const mx1 = x1 * 111320 * Math.cos(latAvg);
      const my1 = y1 * 110540;
      const mx2 = x2 * 111320 * Math.cos(latAvg);
      const my2 = y2 * 110540;
      area += (mx1 * my2 - mx2 * my1);
    }
    area = Math.abs(area) / 2.0;
    return area / 10000.0;
  } catch (e) {
    return 0;
  }
}

function extractResources(properties = {}, geometry = null) {
  const forestKeys = ["forest_pct","forest_cover_pct","forestcover","forest_pct_","FORST_PER","forestpc"];
  const waterKeys = ["water_index","waterIndex","water_pct","water_pc","water_score"];
  const agriKeys = ["agri_pct","agriculture_pct","agri_pc","crop_pct","cultivated_pct"];
  const homesteadKeys = ["homestead_count","homesteads","households","hh_count","families"];
  const readKey = (keys) => {
    for (const k of keys) {
      if (properties[k] !== undefined && properties[k] !== null && properties[k] !== "") {
        const v = Number(properties[k]);
        if (!Number.isNaN(v)) return v;
        const parsed = parseFloat(String(properties[k]).replace(/[^0-9.]/g,""));
        if (!Number.isNaN(parsed)) return parsed;
      }
      const ku = k.toUpperCase();
      if (properties[ku] !== undefined && properties[ku] !== null && properties[ku] !== "") {
        const v = Number(properties[ku]);
        if (!Number.isNaN(v)) return v;
      }
    }
    return null;
  };
  let forest = readKey(forestKeys);
  let water = readKey(waterKeys);
  let agri = readKey(agriKeys);
  let homestead = readKey(homesteadKeys);
  const areaHa = geometry ? approxAreaHa(geometry) : 0;
  const fallbackSeed = (properties.objectid || properties.OBJECTID || properties.id || properties.fid || properties.patta_id || properties.PATTA_ID || JSON.stringify(properties)).toString();
  function seededVal(min, max) {
    let h = 2166136261 >>> 0;
    for (let i=0;i<fallbackSeed.length;i++) h = Math.imul(h ^ fallbackSeed.charCodeAt(i), 16777619);
    const r = (h >>> 0) / 4294967295;
    return min + r * (max - min);
  }
  if (forest === null) forest = Math.round(seededVal(10,80));
  if (water === null) water = Math.round(seededVal(5,80));
  if (agri === null) agri = Math.round(seededVal(0,70));
  if (homestead === null) homestead = Math.max(1, Math.round(seededVal(0,120)));
  const waterIndex = Math.max(0, Math.min(100, Number(water)));
  return {
    forestPct: Math.round(Number(forest)),
    waterIndex: Math.round(Number(waterIndex)),
    agriPct: Math.round(Number(agri)),
    homesteadCount: Math.round(Number(homestead)),
    areaHa: Math.round(Number(areaHa) * 100)/100
  };
}

// Enhanced DSS: include drivers and explanation triggers (list of property names + resource values)
function generateDSSRecommendationsWithTriggers(resources, properties = {}) {
  const recs = [];

  // helper to build trigger detail
  const mkTriggers = (drivers) => {
    const triggers = [];
    for (const d of drivers) {
      if (d === "waterIndex") {
        triggers.push({ name: "waterIndex", value: resources.waterIndex, source: "derived resource" });
      } else if (d === "forestPct") {
        triggers.push({ name: "forestPct", value: resources.forestPct, source: "derived resource" });
      } else if (d === "agriPct") {
        triggers.push({ name: "agriPct", value: resources.agriPct, source: "derived resource" });
      } else if (d === "homesteadCount") {
        triggers.push({ name: "homesteadCount", value: resources.homesteadCount, source: "derived resource" });
      } else {
        // fallback attempt: if there's a property with similar name, show it
        if (properties[d] !== undefined) triggers.push({ name: d, value: properties[d], source: "raw property" });
      }
    }
    // also add a short sample of key properties to explain context
    const sampleProps = ["objectid","VILLAGE","vilname11","dtname","patta_id","status"];
    for (const sp of sampleProps) {
      if (properties[sp] !== undefined && !triggers.some(t => t.name === sp)) triggers.push({ name: sp, value: properties[sp], source: "raw property (context)" });
    }
    return triggers;
  };

  // Rule 1
  if (resources.waterIndex < 35) {
    const confidence = Math.min(95, 60 + Math.round((35 - resources.waterIndex) * 1.2));
    recs.push({
      scheme: "Jal Shakti - Borewell / Watershed (and MGNREGA water works)",
      reason: `Low water index (${resources.waterIndex}) indicates water scarcity; prioritize groundwater interventions and watershed structures.`,
      confidence,
      drivers: ["waterIndex"],
      triggers: mkTriggers(["waterIndex"])
    });
  } else if (resources.waterIndex < 55) {
    const confidence = 45 + Math.round((55 - resources.waterIndex) * 0.8);
    recs.push({
      scheme: "Water Harvesting & Minor Irrigation (MGNREGA / Jal Shakti)",
      reason: `Moderate water stress (${resources.waterIndex}) — recommend water-harvesting and storage interventions.`,
      confidence,
      drivers: ["waterIndex"],
      triggers: mkTriggers(["waterIndex"])
    });
  }

  // Rule 2
  if (resources.forestPct >= 55) {
    const confidence = Math.min(95, 50 + Math.round((resources.forestPct - 55) * 1.5));
    recs.push({
      scheme: "Van Dhan / Forest-Based Livelihoods & NTFP Value Chain",
      reason: `High forest cover (${resources.forestPct}%) — prioritise forest produce livelihoods, value-chain support and capacity building.`,
      confidence,
      drivers: ["forestPct"],
      triggers: mkTriggers(["forestPct"])
    });
    recs.push({
      scheme: "National Afforestation Programme / Assisted Natural Regeneration",
      reason: `Forest area available for conservation & sustainable regeneration.`,
      confidence: Math.min(90, 30 + Math.round(resources.forestPct * 0.8)),
      drivers: ["forestPct"],
      triggers: mkTriggers(["forestPct"])
    });
  } else if (resources.forestPct >= 30) {
    recs.push({
      scheme: "Forest-Conservation linked livelihood programmes",
      reason: `Moderate forest cover (${resources.forestPct}%) — combine livelihoods with conservation.`,
      confidence: 50,
      drivers: ["forestPct"],
      triggers: mkTriggers(["forestPct"])
    });
  }

  // Rule 3
  if (resources.agriPct >= 20) {
    const confidence = Math.min(90, 40 + Math.round(resources.agriPct * 0.8));
    recs.push({
      scheme: "Agricultural Support / PM-KISAN / Input Subsidy & Extension",
      reason: `Significant agricultural area (${resources.agriPct}%) — recommend farmer support, seeds, extension services.`,
      confidence,
      drivers: ["agriPct"],
      triggers: mkTriggers(["agriPct"])
    });
  }

  // Rule 4
  if (resources.homesteadCount <= 5 && resources.areaHa > 5) {
    recs.push({
      scheme: "Land Records Regularisation & Re-Verification Drive",
      reason: `Very few homesteads (${resources.homesteadCount}) across ${resources.areaHa} ha — prioritise boundary verification and community consultations.`,
      confidence: 70,
      drivers: ["homesteadCount","areaHa"],
      triggers: mkTriggers(["homesteadCount","areaHa"])
    });
  }

  // Rule 5 combined
  if (resources.waterIndex < 40 && resources.forestPct >= 45) {
    recs.push({
      scheme: "Integrated Water-Forest Livelihood Package (Jal + Vanbands)",
      reason: `Combined water stress and strong forest presence — implement integrated interventions (water storage + forest livelihoods).`,
      confidence: 80,
      drivers: ["waterIndex","forestPct"],
      triggers: mkTriggers(["waterIndex","forestPct"])
    });
  }

  // fallback
  recs.push({
    scheme: "Digitization & Verification Drive (FRA)",
    reason: "Field verification, boundary consolidation and digitization to reduce pending claims and boundary disputes.",
    confidence: 60,
    drivers: [],
    triggers: mkTriggers([])
  });

  recs.sort((a,b) => b.confidence - a.confidence);
  return recs;
}

/* ---------------- Main App UI ---------------- */
export default function App() {
  // data paths (put your geojsons into public/data/)
  const VILLAGES_PATH = "/data/odisha_villages.geojson";
  const DISTRICTS_PATH = "/data/odisha_districts.geojson";
  const STATE_PATH = "/data/odisha_state.geojson";

  const [stateGeo, setStateGeo] = useState(null);
  const [districtsGeo, setDistrictsGeo] = useState(null);
  const [villagesGeo, setVillagesGeo] = useState(null);

  const [stateSelected, setStateSelected] = useState("Odisha");
  const [districtList, setDistrictList] = useState([]);
  const [districtSelected, setDistrictSelected] = useState("");
  const [villageList, setVillageList] = useState([]);
  const [villageSelected, setVillageSelected] = useState("");
  const [tribalAreaList, setTribalAreaList] = useState([]);
  const [tribalAreaSelected, setTribalAreaSelected] = useState("");

  const [visibleVillages, setVisibleVillages] = useState(null);
  const [activeFeature, setActiveFeature] = useState(null);

  const [schemeLayers, setSchemeLayers] = useState({});
  const [loading, setLoading] = useState(true);
  const mapRef = useRef(null);

  // UI: which rec items are expanded
  const [expandedRecIndex, setExpandedRecIndex] = useState(null);
  // explain modal
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explainContent, setExplainContent] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(STATE_PATH).then(r => r.ok ? r.json() : null).catch(()=>null),
      fetch(DISTRICTS_PATH).then(r => r.ok ? r.json() : null).catch(()=>null),
      fetch(VILLAGES_PATH).then(r => r.ok ? r.json() : null).catch(()=>null)
    ]).then(([st, dist, vil]) => {
      if (st) setStateGeo(st);
      if (dist) setDistrictsGeo(dist);
      if (vil && vil.type === "FeatureCollection") {
        setVillagesGeo(vil);
        // derive district list
        const names = new Set();
        for (const f of vil.features) {
          const p = f.properties || {};
          const name = p.dtname || p.dt_name || p.district || p.DISTRICT || p.Dist_Name || null;
          if (name) names.add(String(name).trim());
        }
        const arr = Array.from(names).sort((a,b) => a.localeCompare(b));
        setDistrictList(arr);
        if (arr.length && !districtSelected) setDistrictSelected(arr[0]);
      }
    }).finally(()=>setLoading(false));
  }, []);

  useEffect(() => {
    setVillageList([]);
    setVillageSelected("");
    setTribalAreaList([]);
    setTribalAreaSelected("");
    setActiveFeature(null);
    if (!villagesGeo || !districtSelected) { setVisibleVillages(null); return; }

    const feats = villagesGeo.features.filter(f => {
      const p = f.properties || {};
      const name = (p.dtname || p.dt_name || p.district || p.DISTRICT || p.Dist_Name || "").toString().trim();
      return name.toLowerCase() === districtSelected.toLowerCase();
    }).map((f,i) => {
      const props = {...(f.properties || {})};
      const statusKeys = ["status","claim_status","CLAIM_STATUS","claimst","claimStatus"];
      let status = null;
      for (const k of statusKeys) if (props[k] !== undefined && props[k] !== null) { status = String(props[k]).toLowerCase(); break; }
      if (!status) {
        const pick = i % 5;
        status = pick === 0 ? "approved" : (pick <= 2 ? "pending" : "rejected");
      }
      props.__status = status;
      return {...f, properties: props};
    });

    // unique village names
    const vnames = new Set();
    for (const f of feats) {
      const p = f.properties || {};
      const v = p.vilname_soi || p.vilname11 || p.VILLAGE || p.name || p.villagename;
      if (v) vnames.add(String(v).trim());
    }
    const varr = Array.from(vnames).sort((a,b) => a.localeCompare(b));
    setVillageList(varr);
    if (varr.length) setVillageSelected(varr[0]);
    setVisibleVillages({ type: "FeatureCollection", features: feats });
  }, [districtSelected, villagesGeo]);

  useEffect(() => {
    setTribalAreaList([]);
    setTribalAreaSelected("");
    setActiveFeature(null);
    if (!visibleVillages || !villageSelected) return;

    const feats = visibleVillages.features.filter(f => {
      const p = f.properties || {};
      const v = p.vilname_soi || p.vilname11 || p.VILLAGE || p.name || p.villagename || "";
      return String(v).trim().toLowerCase() === villageSelected.trim().toLowerCase();
    });

    const areas = feats.map((f, idx) => {
      const p = f.properties || {};
      const id = p.objectid || p.OBJECTID || p.patta_id || p.pattaId || p.fid || p.id || null;
      if (id) return String(id);
      return `Area #${idx + 1}`;
    });

    setTribalAreaList(areas);
    if (areas.length) setTribalAreaSelected(areas[0]);
  }, [villageSelected, visibleVillages]);

  // selection -> set activeFeature & recs
  function handleTribalAreaSelection(val) {
    setTribalAreaSelected(val);
    if (!visibleVillages || !val) { setActiveFeature(null); return; }

    let found = null;
    for (const f of visibleVillages.features) {
      const p = f.properties || {};
      const idCandidates = [p.objectid, p.OBJECTID, p.patta_id, p.pattaId, p.fid, p.id];
      if (idCandidates.some(c => c !== undefined && c !== null && String(c) === String(val))) { found = f; break; }
    }
    if (!found && String(val).startsWith("Area #")) {
      const idx = parseInt(String(val).replace("Area #",""),10) - 1;
      const featsForVillage = visibleVillages.features.filter(ff => {
        const pv = ff.properties || {};
        const v = pv.vilname_soi || pv.vilname11 || pv.VILLAGE || pv.name || pv.villagename || "";
        return String(v).trim().toLowerCase() === (villageSelected||"").trim().toLowerCase();
      });
      if (featsForVillage[idx]) found = featsForVillage[idx];
    }
    if (!found) { setActiveFeature(null); return; }

    const p = found.properties || {};
    const villageName = p.vilname_soi || p.vilname11 || p.VILLAGE || p.name || p.villagename || "Village";
    const districtName = p.dtname || p.dt_name || p.district || p.DISTRICT || p.Dist_Name || "District";
    const resources = extractResources(p, found.geometry);
    const recs = generateDSSRecommendationsWithTriggers(resources, p);

    setActiveFeature({ name: villageName, district: districtName, properties: p, geometry: found.geometry, resources, recs });

    // auto-pan & popup
    try {
      const layer = L.geoJSON(found);
      const b = layer.getBounds();
      const map = mapRef.current;
      if (b && b.isValid && b.isValid() && map) {
        map.fitBounds(b, { padding: [20, 20] });
        const center = b.getCenter();
        const popupHtml = `<div style="font-weight:700">${villageName}</div><div style="font-size:12px">${districtName}</div>`;
        L.popup({ maxWidth: 280 }).setLatLng(center).setContent(popupHtml).openOn(map);
      } else if (map) {
        const coords = (found.geometry && found.geometry.coordinates && found.geometry.coordinates[0] && found.geometry.coordinates[0][0]) ? found.geometry.coordinates[0][0] : null;
        if (coords) {
          const [lon, lat] = coords;
          map.flyTo([lat, lon], 15);
          L.popup({ maxWidth: 280 }).setLatLng([lat, lon]).setContent(`<div style="font-weight:700">${villageName}</div>`).openOn(map);
        }
      }
    } catch (err) {
      console.warn("Pan error", err);
    }
  }

  function toggleSchemeLayer(schemeKey, enabled) {
    if (!activeFeature || !activeFeature.geometry) return;
    if (enabled) {
      const colorMap = {
        "Jal Shakti - Borewell / Watershed (and MGNREGA water works)": "rgba(14,165,233,0.35)",
        "Water Harvesting & Minor Irrigation (MGNREGA / Jal Shakti)": "rgba(6,182,212,0.24)",
        "Van Dhan / Forest-Based Livelihoods & NTFP Value Chain": "rgba(16,185,129,0.28)",
        "National Afforestation Programme / Assisted Natural Regeneration": "rgba(34,197,94,0.24)",
        "Agricultural Support / PM-KISAN / Input Subsidy & Extension": "rgba(59,130,246,0.22)",
        "Land Records Regularisation & Re-Verification Drive": "rgba(250,204,21,0.25)",
        "Integrated Water-Forest Livelihood Package (Jal + Vanbands)": "rgba(236,72,153,0.25)",
        "Digitization & Verification Drive (FRA)": "rgba(120,113,108,0.2)"
      };
      const color = colorMap[schemeKey] || "rgba(37,99,235,0.25)";
      setSchemeLayers(s => ({ ...s, [schemeKey]: { type: "FeatureCollection", features: [{ type: "Feature", properties: { schemeKey, color }, geometry: activeFeature.geometry }] } }));
    } else {
      setSchemeLayers(s => {
        const n = { ...s };
        delete n[schemeKey];
        return n;
      });
    }
  }

  function exportRecommendation(rec) {
    if (!activeFeature) { alert("Select an area first"); return; }
    const out = {
      generatedAt: new Date().toISOString(),
      area: { name: activeFeature.name, district: activeFeature.district, properties: activeFeature.properties, geometry: activeFeature.geometry },
      resources: activeFeature.resources,
      recommendation: rec
    };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeId = activeFeature.properties && (activeFeature.properties.objectid || activeFeature.properties.OBJECTID || activeFeature.properties.patta_id || activeFeature.properties.fid) ? String(activeFeature.properties.objectid || activeFeature.properties.OBJECTID || activeFeature.properties.patta_id || activeFeature.properties.fid) : "area";
    a.download = `dss-recommendation-${safeId}.json`;
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  }

  function villageStyle(feature) {
    const s = (feature.properties && feature.properties.__status) || "pending";
    if (s === "approved") return { color: "#064e3b", weight: 1, fillColor: "rgba(16,185,129,0.6)", fillOpacity: 0.7 };
    if (s === "pending") return { color: "#92400e", weight: 1, fillColor: "rgba(245,158,11,0.6)", fillOpacity: 0.7 };
    if (s === "rejected") return { color: "#7f1d1d", weight: 1, fillColor: "rgba(239,68,68,0.6)", fillOpacity: 0.7 };
    return { color: "#2563eb", weight: 1, fillColor: "rgba(59,130,246,0.4)", fillOpacity: 0.5 };
  }

  function onEachVillage(feature, layer) {
    const p = feature.properties || {};
    const villageName = p.vilname_soi || p.vilname11 || p.VILLAGE || p.name || p.villagename || "Village";
    const districtName = p.dtname || p.dt_name || p.district || p.DISTRICT || p.Dist_Name || "District";
    layer.bindPopup(`<div style="font-size:13px"><strong>${villageName}</strong><div style="font-size:12px;color:#444">District: ${districtName}</div></div>`);
    layer.on("click", () => {
      const idVal = p.objectid || p.OBJECTID || p.patta_id || p.pattaId || p.fid || p.id;
      if (idVal) setTribalAreaSelected(String(idVal));
      const res = extractResources(p, feature.geometry);
      const recs = generateDSSRecommendationsWithTriggers(res, p);
      setActiveFeature({ name: villageName, district: districtName, properties: p, geometry: feature.geometry, resources: res, recs });
    });
  }

  const kpiChartData = [
    { name: "Claims Received", value: odishaStats.claims_received_total },
    { name: "Titles Distributed", value: odishaStats.titles_distributed_total },
    { name: "Claims Rejected", value: odishaStats.claims_rejected }
  ];

  /* ---------------- Explain modal helpers ---------------- */
  function openExplainModal(rec) {
    // show rec.reason, rec.confidence, rec.triggers (array)
    setExplainContent(rec);
    setExplainModalOpen(true);
  }
  function closeExplainModal() {
    setExplainModalOpen(false);
    setExplainContent(null);
  }

  /* ---------------- Render ---------------- */
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", fontFamily: "Inter, Noto Sans Devanagari, system-ui" }}>
      <Header />

      <div style={{ display: "flex", flex: 1 }}>
        {/* LEFT PANEL */}
        <aside style={{ width: 360, background: "#e6f7ff", color: "#072244", padding: 20, display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#0b5fa6" }}>Dashboard</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#073358" }}>Select</div>

          <div>
            <label style={{ fontSize: 13, color: "#0b5fa6", display: "block", marginBottom: 6 }}>State</label>
            <select value={stateSelected} onChange={(e)=>{ setStateSelected(e.target.value); setDistrictSelected(""); setVillageSelected(""); setTribalAreaSelected(""); if (e.target.value !== "Odisha") setDistrictList([]); }} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid rgba(11,95,166,0.12)", background: "white" }}>
              <option>Madhya Pradesh</option>
              <option>Odisha</option>
              <option>Tripura</option>
              <option>Telangana</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, color: "#0b5fa6", display: "block", marginBottom: 6 }}>District</label>
            <select value={districtSelected} onChange={(e)=>setDistrictSelected(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid rgba(11,95,166,0.12)", background: "white" }}>
              <option value="">-- Select district --</option>
              { stateSelected === "Odisha" ? districtList.map(d => <option key={d} value={d}>{d}</option>) :
                (stateSelected === "Madhya Pradesh" ? ["Balaghat","Kanha","Jabalpur"].map(x => <option key={x} value={x}>{x}</option>) :
                 stateSelected === "Tripura" ? ["Gomati","South Tripura"].map(x => <option key={x} value={x}>{x}</option>) :
                 stateSelected === "Telangana" ? ["Warangal","Adilabad"].map(x => <option key={x} value={x}>{x}</option>) : null
                )
              }
            </select>
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <label style={{ fontSize: 13, color: "#0b5fa6" }}>Village</label>
              <div style={{ background: "#0b5fa6", color: "white", padding: "3px 8px", borderRadius: 999, fontSize: 12 }}>
                {tribalAreaList.length || (visibleVillages ? visibleVillages.features.filter(f => {
                  const p = f.properties || {};
                  const v = p.vilname_soi || p.vilname11 || p.VILLAGE || p.name || p.villagename || "";
                  return String(v).trim().toLowerCase() === (villageSelected || "").trim().toLowerCase();
                }).length : 0)}
                <span style={{ marginLeft: 6, opacity: 0.9 }}>areas</span>
              </div>
            </div>
            <select value={villageSelected} onChange={(e)=>setVillageSelected(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid rgba(11,95,166,0.12)", background: "white" }}>
              <option value="">-- Select village --</option>
              {villageList.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, color: "#0b5fa6", display: "block", marginBottom: 6 }}>Tribal Area</label>
            <select value={tribalAreaSelected} onChange={(e)=>handleTribalAreaSelection(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid rgba(11,95,166,0.12)", background: "white" }}>
              <option value="">-- Select tribal area --</option>
              {tribalAreaList.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div style={{ background: "rgba(11,95,166,0.06)", padding: 12, borderRadius: 8 }}>
            <div style={{ fontWeight: 700, color: "#0b5fa6" }}>Upload Data </div>
            <input type="file" accept=".geojson,.json" onChange={(e)=> {
              const f = e.target.files && e.target.files[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = (ev) => {
                try {
                  const json = JSON.parse(ev.target.result);
                  if (json.type === "FeatureCollection" && json.features && json.features.length) {
                    const p = json.features[0].properties || {};
                    if (p.vilname11 || p.vilnam_soi || p.VILLAGE) {
                      setVillagesGeo(json);
                      const names = new Set();
                      for (const feat of json.features) {
                        const nm = feat.properties && (feat.properties.dtname || feat.properties.dt_name || feat.properties.district || feat.properties.DISTRICT);
                        if (nm) names.add(String(nm).trim());
                      }
                      const arr = Array.from(names).sort((a,b)=>a.localeCompare(b));
                      setDistrictList(arr);
                      alert('Villages GeoJSON loaded. Choose a district.');
                    } else if (p.DISTRICT || p.dtname || p.Dist_LGD) {
                      setDistrictsGeo(json);
                      alert('District GeoJSON loaded.');
                    } else {
                      setVillagesGeo(json);
                      alert('GeoJSON loaded (preview as villages).');
                    }
                  } else {
                    alert('Uploaded file is not a FeatureCollection or has no features.');
                  }
                } catch (err) {
                  alert('Invalid GeoJSON file');
                }
              };
              r.readAsText(f);
              e.target.value = '';
            }} style={{ marginTop: 8 }} />
          </div>
              <div style={{ background: "white", padding: 10, borderRadius: 10, boxShadow: "0 6px 20px rgba(2,6,23,0.06)", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontWeight: 800, color: "#0f172a" }}>Phygital Field Kit</div>
                <div style={{ fontSize: 13, color: "#475569" }}>PWA for offline GPS tagging, photo capture, and local sync for field teams.</div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button style={{ flex: 1, padding: "8px 10px", borderRadius: 8, background: "#0ea5e9", color: "white", border: "none" }} onClick={()=>alert('Open Mobile PWA demo')}>Mobile Demo</button>
                  <button style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e2e8f0", background: "white" }} onClick={()=>alert('Download checklist')}>Checklist</button>
                </div>
              </div>
          <div style={{ marginTop: "auto", color: "#07486b", fontSize: 13 }}>
            {loading ? "Loading geodata…" : (villagesGeo ? `${villagesGeo.features.length.toLocaleString()} village features available (select district)` : "No village GeoJSON loaded")}
          </div>
        </aside>

        {/* MAIN */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {/* KPI ribbon */}
          <div style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "linear-gradient(90deg,#e6f3ff,#f8fbff)" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>Odisha</div>{/* 
              <div style={{ color: "#475569" }}>AI Mentor • Explainable DSS</div> */}
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ background: "#fff", padding: 12, borderRadius: 10, boxShadow: "0 6px 18px rgba(2,6,23,0.06)" }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{odishaStats.claims_received_total.toLocaleString()}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Claims Received</div>
              </div>

              <div style={{ background: "#fff", padding: 12, borderRadius: 10, boxShadow: "0 6px 18px rgba(2,6,23,0.06)" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#059669" }}>{odishaStats.titles_distributed_total.toLocaleString()}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Titles Distributed</div>
              </div>

              <div style={{ background: "#fff", padding: 12, borderRadius: 10, boxShadow: "0 6px 18px rgba(2,6,23,0.06)" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#ef4444" }}>{odishaStats.claims_rejected.toLocaleString()}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Claims Rejected</div>
              </div>
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", gap: 12, padding: 18 }}>
            {/* Map */}
            <section style={{ flex: 2, background: "white", borderRadius: 12, boxShadow: "0 6px 30px rgba(2,6,23,0.06)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <div style={{ flex: 1, minHeight: 0 }}>
                <MapContainer whenCreated={map => (mapRef.current = map)} center={[20.9517, 85.0985]} zoom={7} style={{ height: "100%", width: "100%" }}>
                  <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {stateGeo && <GeoJSON data={stateGeo} style={{ color: "#0f766e", weight: 2, fillOpacity: 0 }} />}
                  {districtsGeo && <GeoJSON data={districtsGeo} style={{ color: "#2563eb", weight: 1, fillOpacity: 0.02 }} />}
                  {visibleVillages && <GeoJSON data={visibleVillages} style={villageStyle} onEachFeature={onEachVillage} />}
                  {Object.keys(schemeLayers).map(key => (
                    <GeoJSON key={key} data={schemeLayers[key]} style={(f) => ({ fillColor: (f.properties && f.properties.color) || "rgba(37,99,235,0.25)", color: "rgba(0,0,0,0.2)", weight: 1, fillOpacity: 0.6 })} />
                  ))}
                </MapContainer>
              </div>
            </section>

            {/* Right column (scrollable) */}
            <aside style={{ width: 420, display: "flex", flexDirection: "column", gap: 12, maxHeight: "calc(100vh - 170px)", overflowY: "auto", paddingRight: 8 }}>
              {/* Decision Support card */}
              <div style={{ background: "white", padding: 12, borderRadius: 12, boxShadow: "0 6px 20px rgba(2,6,23,0.06)", display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontWeight: 800, color: "#0f172a" }}>Decision Support — Selected Area</div>
                {!activeFeature && <div style={{ marginTop: 8, color: "#475569" }}>Select a tribal area (left) or click a polygon to inspect resources and recommended schemes.</div>}

                {activeFeature && (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{activeFeature.name}</div>
                        <div style={{ fontSize: 13, color: "#475569", marginTop: 6 }}>District: {activeFeature.district}</div>
                      </div>
                      <div style={{ textAlign: "right", fontSize: 12, color: "#475569" }}>
                        Area: <strong>{activeFeature.resources.areaHa} ha</strong>
                      </div>
                    </div>

                    {/* resource badges */}
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <div style={{ background: "#f1f5f9", padding: "6px 8px", borderRadius: 8 }}>
                        <div style={{ fontSize: 12, color: "#0f172a", fontWeight: 700 }}>Forest</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>{activeFeature.resources.forestPct}%</div>
                      </div>
                      <div style={{ background: "#fff7ed", padding: "6px 8px", borderRadius: 8 }}>
                        <div style={{ fontSize: 12, color: "#92400e", fontWeight: 700 }}>Water Index</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>{activeFeature.resources.waterIndex}</div>
                      </div>
                      <div style={{ background: "#eef2ff", padding: "6px 8px", borderRadius: 8 }}>
                        <div style={{ fontSize: 12, color: "#3730a3", fontWeight: 700 }}>Agriculture</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>{activeFeature.resources.agriPct}%</div>
                      </div>
                      <div style={{ background: "#ecfdf5", padding: "6px 8px", borderRadius: 8 }}>
                        <div style={{ fontSize: 12, color: "#047857", fontWeight: 700 }}>Households</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>{activeFeature.resources.homesteadCount}</div>
                      </div>
                    </div>

                    {/* Recommendations: collapsible list */}
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>Recommended Schemes</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>Rule-based suggestions with human-readable reasons and confidence score. Click a card to expand details.</div>

                      <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                        {activeFeature.recs.map((r, idx) => {
                          const expanded = expandedRecIndex === idx;
                          return (
                            <div key={idx} style={{ borderRadius: 10, padding: 10, background: "#f8fafc", display: "flex", flexDirection: "column", gap: 8 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ fontWeight: 700 }}>{r.scheme}</div>
                                    <div style={{ fontSize: 12, color: "#475569" }}>{r.confidence}%</div>
                                  </div>
                                  <div style={{ fontSize: 13, color: "#334155", marginTop: 6 }}>{r.reason}</div>
                                </div>

                                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                  <button onClick={() => setExpandedRecIndex(expanded ? null : idx)} style={{ padding: 6, borderRadius: 8, border: "1px solid #e2e8f0", background: "white", cursor: "pointer" }}>{expanded ? "Collapse" : "Expand"}</button>
                                  <button onClick={() => openExplainModal(r)} style={{ padding: 6, borderRadius: 8, background: "#2563eb", color: "white", border: "none", cursor: "pointer" }}>Explain</button>
                                </div>
                              </div>

                              {expanded && (
                                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, marginBottom: 6 }}>What triggered this recommendation</div>

                                    {/* show triggers list (resource values + sampled properties) */}
                                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                                      {r.triggers.map((t, ti) => (
                                        <li key={ti} style={{ fontSize: 13, color: "#334155", marginBottom: 4 }}>
                                          <strong>{t.name}</strong>: <span style={{ color: "#475569" }}>{String(t.value)}</span> <span style={{ fontSize: 12, color: "#94a3b8" }}>({t.source})</span>
                                        </li>
                                      ))}
                                    </ul>

                                    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                                      <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                        <input type="checkbox" checked={Boolean(schemeLayers[r.scheme])} onChange={(e)=>toggleSchemeLayer(r.scheme, e.target.checked)} />
                                        <span style={{ fontSize: 13 }}>Layer on map</span>
                                      </label>
                                      <button onClick={() => exportRecommendation(r)} style={{ marginLeft: "auto", padding: "6px 10px", borderRadius: 8, background: "#fff", border: "1px solid #e2e8f0", cursor: "pointer" }}>Export recommendation</button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Claims / Titles Overview */}
              <div style={{ background: "white", padding: 12, borderRadius: 12, boxShadow: "0 6px 20px rgba(2,6,23,0.06)" }}>
                <div style={{ fontWeight: 800, color: "#0f172a" }}>Claims / Titles Overview</div>
                <div style={{ height: 160, marginTop: 8 }}>
                  <ResponsiveContainer width="100%" height={140}>
                    <BarChart data={kpiChartData}>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#2563eb" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ marginTop: 6, fontSize: 12, color: "#475569" }}>
                  Total disposed: <strong>{odishaStats.total_disposed.toLocaleString()}</strong> • Forest area recognized: <strong>{Number(odishaStats.forest_acres).toLocaleString()}</strong> ha
                </div>
              </div>

              {/* Compact Phygital Field Kit */}
              

            </aside>
          </div>
        </main>
      </div>

      {/* Transparent Explain Modal */}
      {explainModalOpen && explainContent && (
        <div onClick={closeExplainModal} style={{
          position: "fixed", inset: 0, background: "rgba(4,8,23,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 20
        }}>
          <div onClick={(e)=>e.stopPropagation()} style={{ width: "min(900px, 96%)", maxHeight: "90vh", overflowY: "auto", background: "rgba(255,255,255,0.98)", borderRadius: 12, padding: 20, boxShadow: "0 12px 40px rgba(2,6,23,0.5)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{explainContent.scheme}</div>
                <div style={{ color: "#475569", marginTop: 6 }}>{explainContent.reason}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 800, color: "#0f172a" }}>{explainContent.confidence}%</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>confidence</div>
              </div>
            </div>

            <hr style={{ margin: "12px 0", border: "none", borderTop: "1px solid #eef2f7" }} />

            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Explainability & Triggers</div>
              <div style={{ color: "#475569", marginTop: 8 }}>These are the resource values and feature properties that contributed to this recommendation. This provides an audit trail for officers.</div>

              <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {explainContent.triggers.map((t, i) => (
                  <div key={i} style={{ background: "#f8fafc", padding: 12, borderRadius: 8 }}>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{t.source}</div>
                    <div style={{ fontWeight: 700, marginTop: 6 }}>{t.name}</div>
                    <div style={{ color: "#334155", marginTop: 6 }}>{String(t.value)}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
                <button onClick={()=>{ navigator.clipboard?.writeText(JSON.stringify({ scheme: explainContent.scheme, triggers: explainContent.triggers, reason: explainContent.reason }, null, 2)); alert('Copied explanation to clipboard.'); }} style={{ padding: "8px 12px", borderRadius: 8, background: "#0ea5e9", color: "white", border: "none" }}>Copy explanation</button>
                <button onClick={()=>{ const blob = new Blob([JSON.stringify({ scheme: explainContent.scheme, triggers: explainContent.triggers, reason: explainContent.reason }, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`explain-${(explainContent.scheme||'scheme').slice(0,40)}.json`; a.click(); URL.revokeObjectURL(url); }} style={{ padding: "8px 12px", borderRadius: 8, background: "white", border: "1px solid #e2e8f0" }}>Download JSON</button>
                <div style={{ marginLeft: "auto" }}>
                  <button onClick={closeExplainModal} style={{ padding: "8px 12px", borderRadius: 8, background: "#ef4444", color: "white", border: "none" }}>Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
