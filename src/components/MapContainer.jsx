// src/components/MapContainer.jsx
import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import * as turf from "@turf/turf";
import { assetsGeoJSON } from "../data/assetsGeoJSON";

/**
 * MapContainer
 * Props:
 *  - onSelect(selectedDistrictProps)  // called when a district is clicked
 *  - selectedDistrictId               // optional string to programmatically highlight
 */
export default function MapContainer({ onSelect = () => {}, selectedDistrictId = null }) {
  const mapRef = useRef(null);
  const districtsLayerRef = useRef(null);
  const [year, setYear] = useState(2025);
  const [mapReady, setMapReady] = useState(false);

  // fallback getMockYearly (single declaration)
  function getMockYearly(id) {
    const y = {};
    for (let yr = 2017; yr <= 2025; yr++) y[yr] = Math.floor(Math.random() * 100);
    return y;
  }

  function baseStyle(feature) {
    const status = (feature.properties && feature.properties.status) || "unknown";
    const s = { weight: 1, color: "#334155", fillOpacity: 0.35 };
    if (status === "green") { s.fillColor = "#10b981"; s.color = "#047857"; }
    else if (status === "yellow") { s.fillColor = "#f59e0b"; s.color = "#92400e"; }
    else if (status === "red") { s.fillColor = "#ef4444"; s.color = "#7f1d1d"; }
    else s.fillColor = "#94a3b8";
    return s;
  }

  function choroplethStyle(_, yearVal) {
    const val = yearVal ?? 0;
    const max = 100;
    const r = Math.round(255 * Math.min(1, val / max));
    const g = Math.round(170 - 120 * Math.min(1, val / max));
    const b = 60;
    return { weight: 1, color: "#222", fillColor: `rgb(${r},${g},${b})`, fillOpacity: 0.6 };
  }

  function computeAssetCounts(districtFeature) {
    try {
      const poly = districtFeature.geometry ? turf.feature(districtFeature.geometry) : null;
      if (!poly) return { pond: 0, farm: 0, forest: 0 };
      const counts = { pond: 0, farm: 0, forest: 0 };
      (assetsGeoJSON.features || []).forEach(a => {
        try {
          if (a.geometry.type === "Point") {
            const pt = turf.point(a.geometry.coordinates);
            if (turf.booleanPointInPolygon(pt, poly)) counts[a.properties.type] = (counts[a.properties.type] || 0) + 1;
          } else {
            const aPoly = turf.feature(a.geometry);
            if (turf.booleanIntersects(aPoly, poly) || turf.booleanContains(aPoly, poly)) {
              counts[a.properties.type] = (counts[a.properties.type] || 0) + 1;
            }
          }
        } catch (e) { /* ignore per-feature errors */ }
      });
      return counts;
    } catch (e) {
      console.warn("asset count error", e);
      return { pond: 0, farm: 0, forest: 0 };
    }
  }

  useEffect(() => {
    if (mapRef.current) return; // already inited
    const map = L.map("map", { preferCanvas: true }).setView([20.3, 85.8], 6);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18
    }).addTo(map);

    // show assets (small demo layer)
    try {
      L.geoJSON(assetsGeoJSON, {
        pointToLayer: (feat, latlng) => {
          if (feat.properties.type === "pond") {
            return L.circleMarker(latlng, { radius: 6, fillColor: "#06b6d4", color: "#055e6e", fillOpacity: 1, weight: 1 });
          }
          return L.circleMarker(latlng, { radius: 4, fillColor: "#94a3b8", color: "#475569", fillOpacity: 0.9 });
        },
        style: (f) => {
          if (f.properties.type === "farm") return { color: "#b45309", fillColor: "#f59e0b", fillOpacity: 0.4 };
          if (f.properties.type === "forest") return { color: "#15803d", fillColor: "#10b981", fillOpacity: 0.25 };
          return {};
        },
        onEachFeature: (f, layer) => layer.bindTooltip(f.properties.name || f.properties.type)
      }).addTo(map);
    } catch (err) {
      console.warn("assets layer failed", err);
    }

    // fetch Odisha districts geojson from public/data/
    fetch("/data/odisha_districts.geojson")
      .then(res => {
        if (!res.ok) throw new Error(`GeoJSON fetch failed: ${res.status} ${res.statusText}`);
        return res.json();
      })
      .then(geojson => {
        if (!geojson || !Array.isArray(geojson.features)) {
          console.error("Invalid GeoJSON fetched:", geojson);
          return;
        }

        // ensure yearly exists
        geojson.features.forEach(f => {
          if (!f.properties) f.properties = {};
          if (!f.properties.yearly) f.properties.yearly = getMockYearly(f.properties.id || f.properties.district || "X");
        });

        const districtsLayer = L.geoJSON(geojson, {
          style: baseStyle,
          onEachFeature: (feature, layer) => {
            const name = feature.properties.district || feature.properties.NAME_2 || feature.properties.name || "District";
            layer.bindPopup(`<div style="font-weight:700">${name}</div>`);

            layer.on("click", () => {
              // compute area
              let areaHa = null;
              try {
                const poly = turf.feature(feature.geometry);
                const areaSqM = turf.area(poly);
                areaHa = +(areaSqM / 10000).toFixed(2);
              } catch (e) { /* ignore */ }

              const assets = computeAssetCounts(feature);
              const selected = {
                id: feature.properties.id || name,
                name,
                claims: feature.properties.claims ?? Math.floor(Math.random() * 300),
                rejRate: feature.properties.rejRate ?? `${Math.floor(Math.random() * 30)}%`,
                titles: feature.properties.titles ?? Math.floor(Math.random() * 150),
                areaHa,
                assetCounts: assets,
                yearly: feature.properties.yearly
              };
              onSelect(selected);

              layer.setStyle({ weight: 3, fillOpacity: 0.6 });
              setTimeout(() => layer.setStyle(baseStyle(feature)), 3500);
            });

            layer.on("mouseover", () => layer.setStyle({ weight: 2 }));
            layer.on("mouseout", () => layer.setStyle(baseStyle(feature)));
          }
        }).addTo(map);

        districtsLayerRef.current = districtsLayer;
        try {
          const b = districtsLayer.getBounds();
          if (b && b.isValid && b.isValid()) map.fitBounds(b, { padding: [20, 20] });
        } catch (e) {
          console.warn("fitBounds failed, using default view", e);
        }
        setMapReady(true);
      })
      .catch(err => {
        console.error("Failed to load GeoJSON (public/data/odisha_districts.geojson):", err);
      });

    // cleanup
    return () => { try { map.remove(); } catch (e) {} mapRef.current = null; districtsLayerRef.current = null; };
  }, [onSelect]);

  // recolor when slider year changes
  useEffect(() => {
    if (!districtsLayerRef.current) return;
    districtsLayerRef.current.eachLayer(layer => {
      const f = layer.feature;
      const val = (f && f.properties && f.properties.yearly) ? (f.properties.yearly[year] ?? 0) : 0;
      layer.setStyle(choroplethStyle(f, val));
    });
  }, [year]);

  // programmatic highlight
  useEffect(() => {
    if (!districtsLayerRef.current || !selectedDistrictId) return;
    districtsLayerRef.current.eachLayer(layer => {
      const id = (layer.feature?.properties?.id || layer.feature?.properties?.district || "").toString();
      if (id && id.toUpperCase() === selectedDistrictId.toString().toUpperCase()) {
        layer.setStyle({ weight: 3, fillOpacity: 0.7, color: "#111" });
        try { mapRef.current.fitBounds(layer.getBounds(), { padding: [20, 20] }); } catch {}
        setTimeout(() => layer.setStyle(baseStyle(layer.feature)), 4000);
      }
    });
  }, [selectedDistrictId]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 bg-white border-b">
        <div className="flex items-center gap-3">
          <div className="text-sm font-medium">Choropleth year</div>
          <input
            type="range"
            min="2017"
            max="2025"
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="flex-1"
          />
          <div className="w-16 text-right text-sm font-medium">{year}</div>
        </div>
      </div>

      <div id="map" style={{ flex: 1, minHeight: 600 }} />
      {!mapReady && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 py-2 rounded shadow">
          Loading map…
        </div>
      )}
    </div>
  );
}
