import React, { useState } from "react";
import Header from "./components/Header";
import LeftPanel from "./components/LeftPanel";
import MapContainer from "./components/MapContainer";
import RightPanel from "./components/RightPanel";

export default function App() {
  const [selected, setSelected] = useState(null);
  const [highlightId, setHighlightId] = useState(null);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex flex-1">
        <LeftPanel
          districts={["PURI","KHORDHA","GANJAM"]}
          onDistrictChange={(d) => setHighlightId(d)}
        />
        <div className="flex-1">
          <MapContainer
            onSelect={(s) => setSelected(s)}
            selectedDistrictId={highlightId}
          />
        </div>
        <RightPanel selected={selected} />
      </div>
    </div>
  );
}
