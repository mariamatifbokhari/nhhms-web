"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const CITIES = {
  Lahore: { lat: 31.5204, lng: 74.3587 },
  Islamabad: { lat: 33.6844, lng: 73.0479 },
};

export default function CityMap({ selectedCity, hospitals, onSelectCity }) {
  const mapDiv = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  // Create the map once
  useEffect(() => {
    map.current = L.map(mapDiv.current).setView([32.6, 73.7], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);

    return () => {
      map.current.remove();
      map.current = null;
    };
  }, []);

  // Redraw markers whenever the city or hospitals change
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    layer.current.clearLayers();

    if (!selectedCity) {
      // Show the two city bubbles
      m.setView([32.6, 73.7], 6);
      Object.entries(CITIES).forEach(([name, c]) => {
        L.circleMarker([c.lat, c.lng], {
          radius: 16,
          color: "#1d4ed8",
          fillColor: "#3b82f6",
          fillOpacity: 0.85,
        })
          .addTo(layer.current)
          .bindTooltip(name, { permanent: true, direction: "top" })
          .on("click", () => onSelectCity(name));
      });
    } else {
      // Zoom into the city and show its hospitals
      const c = CITIES[selectedCity];
      m.flyTo([c.lat, c.lng], 12);
      hospitals.forEach((h) => {
        L.circleMarker([h.latitude, h.longitude], {
          radius: 10,
          color: "#b91c1c",
          fillColor: "#ef4444",
          fillOpacity: 0.9,
        })
          .addTo(layer.current)
          .bindPopup(`<b>${h.name}</b><br>${h.address}`);
      });
    }
  }, [selectedCity, hospitals, onSelectCity]);

  return <div ref={mapDiv} className="h-96 w-full rounded-lg z-0" />;
}