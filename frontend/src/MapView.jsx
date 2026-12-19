import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
export default function MapView({ places }) {
  const el = useRef();
  useEffect(() => {
    const map = L.map(el.current).setView([13.8, 100.17], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    places.forEach(p => {
      const box = document.createElement('a');
      box.textContent = p.name + ' (นำทาง)';
      box.href = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
      box.target = '_blank';
      L.circleMarker([p.lat, p.lng], { radius: 9, color: '#1f4d38' }).addTo(map).bindPopup(box);
    });
    return () => map.remove();
  }, [places]);
  return <div ref={el} className="map" />;
}
