// src/pages/Dashboard.jsx
import React, { useState } from "react";
import Header from "../components/Header";
import LeftPanel from "../components/LeftPanel";
import RightPanel from "../components/RightPanel";
import MapComp from "../components/MapContainer";

export default function Dashboard() {
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [highlightRequest, setHighlightRequest] = useState(null);

  // left panel will call setHighlightRequest by manipulating DOM? Better: update LeftPanel to accept props
  // For now we'll simulate: when LeftPanel selects a state, it should call setHighlightRequest({id: 'ODISHA'})

  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex flex-1">
        <div>
          {/* pass a prop or convert LeftPanel to accept callbacks; for now you're using the existing LeftPanel file -
              edit LeftPanel.jsx to accept onSelectState prop and call it with the id.
              See below I show a small quick LeftPanel update if you want. */}
          <LeftPanel onSelect={(id)=> setHighlightRequest({ id })} />
        </div>

        <MapComp onFeatureSelect={(payload) => setSelectedFeature(payload)} highlightRequest={highlightRequest} />

        <RightPanel selected={selectedFeature} />
      </div>
    </div>
  );
}
