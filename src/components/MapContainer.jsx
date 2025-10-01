import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import * as turf from "@turf/turf";

export default function MapContainer({
  onSelect = ()=>{},
  selectedDistrictName = null,   // string (district name)
  selectedVillageId = null       // village id chosen in LeftPanel
}) {
  const mapRef = useRef(null);
  const districtLayerRef = useRef(null);
  const villagesLayerRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  // init map and load district layer
  useEffect(() => {
    if (mapRef.current) return;

    const map = L.map("map", { preferCanvas: true }).setView([20.3,85.8], 6);
    mapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 }).addTo(map);

    fetch("/data/odisha_districts.geojson")
      .then(r => r.json())
      .then(geo => {
        const layer = L.geoJSON(geo, {
          style: () => ({ weight: 1, color: "#334155", fillColor: "#2b6bff33", fillOpacity: 0.45 }),
          onEachFeature: (feature, lyr) => {
            const name = feature.properties?.DTNAME || feature.properties?.district || feature.properties?.NAME || "District";
            lyr.bindTooltip(name, { direction: "auto" });
            lyr.on("click", async () => {
              // compute area & assets etc
              let areaHa = null;
              try { areaHa = +(turf.area(feature) / 10000).toFixed(2); } catch(e){}
              const sel = {
                id: feature.properties?.DTNAME || feature.properties?.district || feature.properties?.id,
                name,
                areaHa,
                claims: feature.properties?.claims ?? Math.floor(Math.random()*300),
                rejRate: feature.properties?.rejRate ?? `${Math.floor(Math.random()*30)}%`,
                assetCounts: {}
              };
              onSelect(sel);

              // zoom
              try { map.fitBounds(lyr.getBounds(), { padding: [20,20] }); } catch(e){}
            });

            lyr.on("mouseover", ()=> lyr.setStyle({ weight: 2 }));
            lyr.on("mouseout", () => lyr.setStyle({ weight: 1, color: "#334155" }));
          }
        }).addTo(map);

        districtLayerRef.current = layer;
        map.fitBounds(layer.getBounds(), { padding: [20,20] });
        setMapReady(true);
      })
      .catch(err => {
        console.error("Could not load odisha_districts.geojson", err);
      });

    return () => {
      try { map.remove(); } catch(e){}
      mapRef.current = null;
    };
  }, [onSelect]);

  // When selectedDistrictName prop changes (user picked district in left panel)
  useEffect(() => {
    if (!selectedDistrictName || !districtLayerRef.current) return;

    // find layer for district by matching DTNAME/district property (case-insensitive)
    let found = null;
    districtLayerRef.current.eachLayer(lyr => {
      const f = lyr.feature;
      const name = (f.properties?.DTNAME || f.properties?.district || f.properties?.NAME || "").toString();
      if (name.toUpperCase() === selectedDistrictName.toString().toUpperCase()) {
        found = lyr;
      }
    });

    if (found) {
      // highlight + zoom
      found.setStyle({ weight: 3, color: "#111", fillOpacity: 0.6 });
      try { mapRef.current.fitBounds(found.getBounds(), { padding: [20,20] }); } catch(e){}
      setTimeout(() => {
        // reset style after short flash
        found.setStyle({ weight: 1, color: "#334155", fillOpacity: 0.45 });
      }, 3000);

      // load villages filtered by district: attempt combined villages file
      fetch("/data/odisha_villages.geojson")
        .then(r => r.json())
        .then(geo => {
          const filtered = (geo.features || []).filter(f => {
            const parent = f.properties?.district || f.properties?.DTNAME || f.properties?.parent_district || "";
            if (!parent) return false;
            return parent.toString().toUpperCase().includes(selectedDistrictName.toString().toUpperCase());
          });

          // create or replace villages layer
          if (villagesLayerRef.current) {
            villagesLayerRef.current.clearLayers();
            villagesLayerRef.current.addData(filtered);
          } else {
            villagesLayerRef.current = L.geoJSON(filtered, {
              style: () => ({ color: "#1e40af", weight: 0.6, fillOpacity: 0.6 }),
              pointToLayer: (feat, latlng) => L.circleMarker(latlng, { radius: 2, fillColor: "#1e3a8a", fillOpacity: 1 }),
              onEachFeature: (feat, lyr) => {
                const vname = feat.properties?.village || feat.properties?.NAME || feat.properties?.VILLAGE || "Village";
                lyr.bindTooltip(vname);
                lyr.on("click", () => {
                  // zoom to clicked village
                  try {
                    if (feat.geometry.type === "Point") {
                      const [lon, lat] = feat.geometry.coordinates;
                      mapRef.current.setView([lat, lon], 15, { animate: true });
                      onSelect({ id: feat.properties?.id || vname, name: vname });
                    } else {
                      mapRef.current.fitBounds(lyr.getBounds(), { padding: [20,20] });
                      onSelect({ id: feat.properties?.id || vname, name: vname });
                    }
                  } catch(e){}
                });
              }
            }).addTo(mapRef.current);
          }
        })
        .catch(err => {
          console.warn("No villages file or failed to load", err);
          // If you have per-district village files, fetch per-district here.
        });
    } else {
      console.warn("Selected district not found on map:", selectedDistrictName);
    }
  }, [selectedDistrictName, onSelect]);

  // When selectedVillageId prop changes: zoom to that village if present in villagesLayer
  useEffect(() => {
    if (!selectedVillageId || !villagesLayerRef.current) return;
    let found = null;
    villagesLayerRef.current.eachLayer(lyr => {
      const id = (lyr.feature?.properties?.id || lyr.feature?.properties?.VILLAGE_ID || lyr.feature?.properties?.NAME || lyr.feature?.properties?.village || "").toString();
      if (id === selectedVillageId || id.toUpperCase() === selectedVillageId.toString().toUpperCase()) found = lyr;
    });
    if (found) {
      try {
        if (found.feature.geometry.type === "Point") {
          const [lon, lat] = found.feature.geometry.coordinates;
          mapRef.current.setView([lat, lon], 16, { animate: true });
        } else {
          mapRef.current.fitBounds(found.getBounds(), { padding: [20,20] });
        }
        found.bindPopup(found.feature.properties?.village || found.feature.properties?.NAME || "Village").openPopup();
      } catch(e) { console.warn(e); }
    } else {
      console.warn("Village id not found in loaded villages:", selectedVillageId);
    }
  }, [selectedVillageId]);

  return (
    <div className="h-full relative">
      <div id="map" style={{ height: "100%", minHeight: 580 }} />
      {!mapReady && <div className="absolute inset-0 flex items-center justify-center bg-white/50">Loading map…</div>}
    </div>
  );
}
