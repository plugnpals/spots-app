"use client";

import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Spot } from "@/lib/types";

// Standard Leaflet-ikonet peger på filer der ikke bundles korrekt med Next.js —
// dette fixer det ved at pege direkte på CDN-ikonerne.
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const COPENHAGEN_CENTER: [number, number] = [55.6761, 12.5683];

function ClickCatcher({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function Map({
  spots,
  onSelectSpot,
  onMapClick,
  pendingPin,
}: {
  spots: Spot[];
  onSelectSpot: (spot: Spot) => void;
  onMapClick: (lat: number, lng: number) => void;
  pendingPin: { lat: number; lng: number } | null;
}) {
  return (
    <MapContainer
      center={COPENHAGEN_CENTER}
      zoom={13}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickCatcher onMapClick={onMapClick} />

      {spots.map((spot) => (
        <Marker
          key={spot.id}
          position={[spot.lat, spot.lng]}
          icon={icon}
          eventHandlers={{ click: () => onSelectSpot(spot) }}
        >
          <Popup>{spot.name}</Popup>
        </Marker>
      ))}

      {pendingPin && (
        <Marker position={[pendingPin.lat, pendingPin.lng]} icon={icon}>
          <Popup>Nyt spot her</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
