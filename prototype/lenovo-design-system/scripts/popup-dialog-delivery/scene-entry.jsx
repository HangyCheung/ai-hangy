import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import DevicePreviewPage from "../../src/device-preview-page.jsx";

function Scene() {
  const [revision, setRevision] = useState(0);
  React.useEffect(() => {
    const receive = (event) => {
      if (event.source !== window.parent || event.data?.type !== "popup-delivery-select") return;
      const query = new URLSearchParams(window.location.hash.split("?")[1]);
      query.set("popup", event.data.popup);
      query.set("theme", event.data.theme);
      window.location.hash = "popup-preview?" + query;
      setRevision((value) => value + 1);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  return <DevicePreviewPage key={revision} popupPreview />;
}
createRoot(document.getElementById("popup-delivery-root")).render(<Scene />);
