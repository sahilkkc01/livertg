import React, { useEffect, useRef, useState, useCallback } from "react";
import { GoogleMap, LoadScript, Marker, Polyline } from "@react-google-maps/api";
import { io } from "socket.io-client";

const containerStyle = { width: "100%", height: "100%" };
const defaultCenter = { lat: 28.6139, lng: 77.209 };

const MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#0d1117" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0d1117" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4a5568" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1a2332" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#0d1117" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#3a4a5c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#1e3a5f" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#0d1117" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#2d6a9f" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#050d18" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#1a3a5c" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#0d1a26" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#2d4a6a" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#0d1a26" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#1a2d44" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#4a7a9b" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#3d6a8a" }] },
  { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#0d1520" }] },
];

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;600;900&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: #060b12;
    font-family: 'Share Tech Mono', monospace;
    color: #c9d1d9;
    overflow: hidden;
  }

  .app-shell {
    display: grid;
    grid-template-rows: 56px 1fr;
    grid-template-columns: 280px 1fr;
    height: 100vh;
    width: 100vw;
    background: #060b12;
  }

  /* ── TOPBAR ── */
  .topbar {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    background: #0d1117;
    border-bottom: 1px solid #1a2d44;
    z-index: 10;
  }

  .topbar-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .topbar-brand .logo-icon {
    width: 28px; height: 28px;
    border: 2px solid #00d4ff;
    border-radius: 4px;
    display: flex; align-items: center; justify-content: center;
    position: relative;
    flex-shrink: 0;
  }

  .topbar-brand .logo-icon::before {
    content: '';
    width: 8px; height: 8px;
    background: #00d4ff;
    border-radius: 50%;
    box-shadow: 0 0 8px #00d4ff;
  }

  .topbar-brand h1 {
    font-family: 'Orbitron', sans-serif;
    font-size: 14px;
    font-weight: 900;
    letter-spacing: 3px;
    color: #e6edf3;
    text-transform: uppercase;
  }

  .topbar-brand span {
    font-size: 10px;
    letter-spacing: 2px;
    color: #4a7a9b;
    text-transform: uppercase;
  }

  .topbar-status {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  .status-chip {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    letter-spacing: 1.5px;
    color: #4a7a9b;
    text-transform: uppercase;
  }

  .status-chip .dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: #4a7a9b;
  }

  .status-chip.live .dot {
    background: #00d4ff;
    box-shadow: 0 0 6px #00d4ff;
    animation: blink 1.2s ease-in-out infinite;
  }

  .status-chip.live { color: #00d4ff; }

  /* hide vehicle count chip on mobile */
  .status-chip.vehicle-count {}

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  .topbar-clock {
    font-family: 'Orbitron', sans-serif;
    font-size: 12px;
    color: #c9d1d9;
    letter-spacing: 2px;
  }

  /* ── SIDEBAR ── */
  .sidebar {
    background: #0d1117;
    border-right: 1px solid #1a2d44;
    display: flex;
    flex-direction: column;
    gap: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .sidebar::-webkit-scrollbar { width: 3px; }
  .sidebar::-webkit-scrollbar-track { background: transparent; }
  .sidebar::-webkit-scrollbar-thumb { background: #1a2d44; border-radius: 2px; }

  .sidebar-section {
    padding: 16px 16px 12px;
    border-bottom: 1px solid #1a2d44;
  }

  .sidebar-section-label {
    font-size: 9px;
    letter-spacing: 3px;
    color: #3d6a8a;
    text-transform: uppercase;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .sidebar-section-label::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #1a2d44;
  }

  /* VEHICLE CARD */
  .vehicle-card {
    background: #0a1520;
    border: 1px solid #1a2d44;
    border-radius: 6px;
    padding: 12px;
    position: relative;
    overflow: hidden;
  }

  .vehicle-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, #00d4ff, transparent);
  }

  .vehicle-id {
    font-family: 'Orbitron', sans-serif;
    font-size: 16px;
    font-weight: 900;
    color: #e6edf3;
    letter-spacing: 2px;
  }

  .vehicle-type {
    font-size: 9px;
    color: #3d6a8a;
    letter-spacing: 2px;
    text-transform: uppercase;
    margin-top: 2px;
  }

  .vehicle-status-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
  }

  .badge {
    font-size: 9px;
    letter-spacing: 1.5px;
    padding: 3px 8px;
    border-radius: 3px;
    text-transform: uppercase;
  }

  .badge-active {
    background: rgba(0, 212, 255, 0.1);
    color: #00d4ff;
    border: 1px solid rgba(0, 212, 255, 0.3);
  }

  .badge-idle {
    background: rgba(74, 122, 155, 0.1);
    color: #4a7a9b;
    border: 1px solid rgba(74, 122, 155, 0.3);
  }

  /* TELEMETRY GRID */
  .telemetry-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .telem-cell {
    background: #0a1520;
    border: 1px solid #1a2d44;
    border-radius: 4px;
    padding: 10px 10px 8px;
  }

  .telem-label {
    font-size: 8px;
    letter-spacing: 2px;
    color: #3d6a8a;
    text-transform: uppercase;
    margin-bottom: 4px;
  }

  .telem-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 15px;
    font-weight: 600;
    color: #e6edf3;
  }

  .telem-value.highlight { color: #00d4ff; }
  .telem-unit { font-size: 8px; color: #4a7a9b; margin-left: 2px; }

  /* COORDS */
  .coord-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .coord-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #0a1520;
    border: 1px solid #1a2d44;
    border-radius: 4px;
    padding: 8px 10px;
  }

  .coord-label {
    font-size: 8px;
    letter-spacing: 2px;
    color: #3d6a8a;
    text-transform: uppercase;
    width: 24px;
  }

  .coord-val {
    font-family: 'Orbitron', sans-serif;
    font-size: 11px;
    color: #c9d1d9;
    letter-spacing: 1px;
  }

  /* ACTIVITY LOG */
  .log-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 160px;
    overflow-y: auto;
  }

  .log-list::-webkit-scrollbar { width: 2px; }
  .log-list::-webkit-scrollbar-thumb { background: #1a2d44; }

  .log-entry {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 10px;
    line-height: 1.4;
  }

  .log-time {
    color: #3d6a8a;
    white-space: nowrap;
    font-size: 9px;
    padding-top: 1px;
  }

  .log-msg { color: #8b949e; }
  .log-msg.new { color: #c9d1d9; }

  /* CONTROLS */
  .control-row {
    display: flex;
    gap: 8px;
  }

  .ctrl-btn {
    flex: 1;
    padding: 8px 6px;
    border-radius: 4px;
    border: 1px solid #1a2d44;
    background: transparent;
    color: #4a7a9b;
    font-family: 'Share Tech Mono', monospace;
    font-size: 9px;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.15s;
    -webkit-tap-highlight-color: transparent;
  }

  .ctrl-btn:hover, .ctrl-btn:active {
    background: rgba(0, 212, 255, 0.05);
    border-color: #00d4ff;
    color: #00d4ff;
  }

  .ctrl-btn.active {
    background: rgba(0, 212, 255, 0.1);
    border-color: rgba(0, 212, 255, 0.5);
    color: #00d4ff;
  }

  /* MAP AREA */
  .map-area {
    position: relative;
    overflow: hidden;
  }

  .map-corner {
    position: absolute;
    width: 20px; height: 20px;
    z-index: 5;
    pointer-events: none;
  }

  .map-corner.tl { top: 12px; left: 12px; border-top: 2px solid #00d4ff; border-left: 2px solid #00d4ff; }
  .map-corner.tr { top: 12px; right: 12px; border-top: 2px solid #00d4ff; border-right: 2px solid #00d4ff; }
  .map-corner.bl { bottom: 12px; left: 12px; border-bottom: 2px solid #00d4ff; border-left: 2px solid #00d4ff; }
  .map-corner.br { bottom: 12px; right: 12px; border-bottom: 2px solid #00d4ff; border-right: 2px solid #00d4ff; }

  .map-label {
    position: absolute;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 5;
    pointer-events: none;
    font-size: 9px;
    letter-spacing: 3px;
    color: rgba(0, 212, 255, 0.5);
    text-transform: uppercase;
    text-align: center;
    white-space: nowrap;
  }

  .scan-line {
    position: absolute;
    left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent);
    animation: scan 4s linear infinite;
    pointer-events: none;
    z-index: 4;
  }

  @keyframes scan {
    from { top: 0; opacity: 1; }
    to { top: 100%; opacity: 0; }
  }

  .speed-meter {
    position: absolute;
    bottom: 20px;
    right: 20px;
    z-index: 5;
    background: rgba(10, 17, 30, 0.85);
    backdrop-filter: blur(8px);
    border: 1px solid #1a2d44;
    border-radius: 6px;
    padding: 12px 14px;
    min-width: 110px;
    text-align: center;
  }

  .speed-meter-label {
    font-size: 8px;
    letter-spacing: 2px;
    color: #3d6a8a;
    text-transform: uppercase;
    margin-bottom: 6px;
  }

  .speed-meter-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 32px;
    font-weight: 900;
    color: #00d4ff;
    line-height: 1;
  }

  .speed-meter-unit {
    font-size: 9px;
    color: #4a7a9b;
    letter-spacing: 1px;
  }

  .distance-meter {
    position: absolute;
    bottom: 20px;
    left: 20px;
    z-index: 5;
    background: rgba(10, 17, 30, 0.85);
    backdrop-filter: blur(8px);
    border: 1px solid #1a2d44;
    border-radius: 6px;
    padding: 10px 14px;
  }

  .distance-label {
    font-size: 8px;
    letter-spacing: 2px;
    color: #3d6a8a;
    text-transform: uppercase;
    margin-bottom: 4px;
  }

  .distance-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 15px;
    color: #c9d1d9;
  }

  .no-signal {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(6, 11, 18, 0.7);
    backdrop-filter: blur(4px);
    z-index: 6;
    gap: 12px;
    font-size: 11px;
    letter-spacing: 3px;
    color: #3d6a8a;
    text-transform: uppercase;
  }

  .no-signal-ring {
    width: 48px; height: 48px;
    border: 2px solid #1a2d44;
    border-top-color: #00d4ff;
    border-radius: 50%;
    animation: spin 1.2s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* ── BOTTOM DRAWER (mobile only) ── */
  .bottom-drawer {
    display: none;
  }

  .drawer-handle-btn {
    display: none;
  }

  /* ── MOBILE RESPONSIVE ── */
  @media (max-width: 768px) {
    .app-shell {
      grid-template-columns: 1fr;
      grid-template-rows: 52px 1fr;
    }

    .topbar {
      padding: 0 16px;
    }

    .topbar-brand h1 {
      font-size: 12px;
      letter-spacing: 2px;
    }

    .topbar-brand span {
      display: none;
    }

    .topbar-status {
      gap: 12px;
    }

    .status-chip.vehicle-count {
      display: none;
    }

    .topbar-clock {
      font-size: 11px;
    }

    /* Hide desktop sidebar completely */
    .sidebar {
      display: none;
    }

    .map-area {
      grid-column: 1;
    }

    /* Speed/distance meters: smaller on mobile */
    .speed-meter {
      bottom: auto;
      top: 52px;
      right: 12px;
      padding: 8px 10px;
      min-width: 80px;
    }

    .speed-meter-value {
      font-size: 22px;
    }

    .distance-meter {
      bottom: auto;
      top: 52px;
      left: 12px;
      padding: 8px 10px;
    }

    .distance-value {
      font-size: 13px;
    }

    /* Bottom drawer visible on mobile */
    .bottom-drawer {
      display: flex;
      flex-direction: column;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 50;
      background: #0d1117;
      border-top: 1px solid #1a2d44;
      border-radius: 14px 14px 0 0;
      transition: transform 0.32s cubic-bezier(0.4, 0, 0.2, 1);
      max-height: 75vh;
      overflow: hidden;
    }

    .bottom-drawer.collapsed {
      transform: translateY(calc(100% - 52px));
    }

    .bottom-drawer.expanded {
      transform: translateY(0);
    }

    .drawer-handle {
      flex-shrink: 0;
      height: 52px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
      border-bottom: 1px solid #1a2d44;
    }

    .drawer-handle-pill {
      width: 36px;
      height: 4px;
      background: #1a2d44;
      border-radius: 2px;
      position: absolute;
      left: 50%;
      top: 10px;
      transform: translateX(-50%);
    }

    .drawer-handle-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 10px;
      letter-spacing: 2px;
      color: #4a7a9b;
      text-transform: uppercase;
    }

    .drawer-handle-stats {
      display: flex;
      gap: 16px;
      align-items: center;
    }

    .drawer-stat {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }

    .drawer-stat-val {
      font-family: 'Orbitron', sans-serif;
      font-size: 13px;
      font-weight: 600;
      color: #00d4ff;
      line-height: 1;
    }

    .drawer-stat-lbl {
      font-size: 8px;
      letter-spacing: 1px;
      color: #3d6a8a;
      text-transform: uppercase;
      margin-top: 2px;
    }

    .drawer-chevron {
      font-size: 10px;
      color: #3d6a8a;
      transition: transform 0.3s;
    }

    .bottom-drawer.expanded .drawer-chevron {
      transform: rotate(180deg);
    }

    .drawer-body {
      overflow-y: auto;
      flex: 1;
      padding: 12px 16px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .drawer-body::-webkit-scrollbar { width: 2px; }
    .drawer-body::-webkit-scrollbar-thumb { background: #1a2d44; }

    .drawer-section-label {
      font-size: 9px;
      letter-spacing: 3px;
      color: #3d6a8a;
      text-transform: uppercase;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .drawer-section-label::after {
      content: '';
      flex: 1;
      height: 1px;
      background: #1a2d44;
    }

    .drawer-vehicle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #0a1520;
      border: 1px solid #1a2d44;
      border-radius: 6px;
      padding: 12px;
      position: relative;
      overflow: hidden;
    }

    .drawer-vehicle-row::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 2px;
      background: linear-gradient(90deg, #00d4ff, transparent);
    }

    /* Larger telem grid on mobile drawer */
    .drawer-body .telemetry-grid {
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .drawer-body .telem-value {
      font-size: 18px;
    }

    .drawer-body .coord-val {
      font-size: 12px;
    }

    /* Controls take full width */
    .drawer-body .ctrl-btn {
      padding: 12px 6px;
      font-size: 10px;
    }

    /* Log in drawer */
    .drawer-log-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 120px;
      overflow-y: auto;
    }

    .drawer-log-list::-webkit-scrollbar { width: 2px; }
    .drawer-log-list::-webkit-scrollbar-thumb { background: #1a2d44; }

    /* Map overlay: shift speed/distance meters above drawer handle */
    .speed-meter.above-drawer {
      bottom: 64px;
      top: auto;
      right: 12px;
    }

    .distance-meter.above-drawer {
      bottom: 64px;
      top: auto;
      left: 12px;
    }
  }
`;

function Clock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="topbar-clock">
      {time.toLocaleTimeString("en-GB", { hour12: false })}
    </div>
  );
}

function haversine(a, b) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export default function LiveMap() {
  const [position, setPosition] = useState(null);
  const [path, setPath] = useState([]);
  const [speed, setSpeed] = useState(0);
  const [totalDist, setTotalDist] = useState(0);
  const [connected, setConnected] = useState(false);
  const [autoFollow, setAutoFollow] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logs, setLogs] = useState([
    { t: "--:--:--", msg: "System initialized" },
    { t: "--:--:--", msg: "Awaiting GNSS feed..." },
  ]);

  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const lastPosRef = useRef(null);
  const lastTimeRef = useRef(null);

  const addLog = useCallback((msg) => {
    const t = new Date().toLocaleTimeString("en-GB", { hour12: false });
    setLogs((prev) => [{ t, msg, isNew: true }, ...prev.slice(0, 14)]);
  }, []);

  const animateMarker = useCallback((newPos) => {
    if (!markerRef.current) return;
    const marker = markerRef.current;
    const start = marker.getPosition();
    if (!start) return;
    const steps = 30;
    const deltaLat = (newPos.lat - start.lat()) / steps;
    const deltaLng = (newPos.lng - start.lng()) / steps;
    let i = 0;
    const move = () => {
      i++;
      marker.setPosition({ lat: start.lat() + deltaLat * i, lng: start.lng() + deltaLng * i });
      if (i < steps) requestAnimationFrame(move);
    };
    move();
  }, []);

  useEffect(() => {
    const socket = io("http://10.40.40.210:3002");

    socket.on("connect", () => {
      setConnected(true);
      addLog("Socket connected");
    });

    socket.on("disconnect", () => {
      setConnected(false);
      addLog("Socket disconnected");
    });

    socket.on("gnss", (data) => {
      if (!data.lat || !data.lon) return;
      const newPos = { lat: data.lat, lng: data.lon };
      const now = Date.now();

      if (lastTimeRef.current && lastPosRef.current) {
        const elapsed = now - lastTimeRef.current;
        const moved = haversine(lastPosRef.current, newPos);
        if (elapsed < 500 && moved < 0.5) return;
      }

      if (lastPosRef.current && lastTimeRef.current) {
        const dist = haversine(lastPosRef.current, newPos);
        const dt = (now - lastTimeRef.current) / 1000;
        const spd = dt > 0 ? (dist / dt) * 3.6 : 0;
        setSpeed(Math.round(spd));
        setTotalDist((d) => d + dist);
      }

      lastPosRef.current = newPos;
      lastTimeRef.current = now;

      setPath((prev) => [...prev.slice(-500), newPos]);
      setPosition(newPos);

      if (markerRef.current) animateMarker(newPos);
      if (mapRef.current && autoFollow) mapRef.current.panTo(newPos);

      addLog(`GNSS fix: ${data.lat.toFixed(5)}, ${data.lon.toFixed(5)}`);
    });

    return () => socket.disconnect();
  }, [autoFollow, animateMarker, addLog]);

  const clearTrail = () => {
    setPath([]);
    setTotalDist(0);
    addLog("Trail cleared");
  };

  const distLabel = totalDist >= 1000
    ? `${(totalDist / 1000).toFixed(2)} km`
    : `${Math.round(totalDist)} m`;

  return (
    <>
      <style>{styles}</style>
      <div className="app-shell">

        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-brand">
            <div className="logo-icon" />
            <div>
              <h1>YardTrack</h1>
              <div><span>Vehicle Monitoring System</span></div>
            </div>
          </div>
          <div className="topbar-status">
            <div className={`status-chip ${connected ? "live" : ""}`}>
              <div className="dot" />
              {connected ? "Live" : "Offline"}
            </div>
            <div className="status-chip vehicle-count">
              <div className="dot" style={{ background: "#8b949e" }} />
              1 Vehicle
            </div>
            <Clock />
          </div>
        </header>

        {/* SIDEBAR — desktop only */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-section-label">Vehicle</div>
            <div className="vehicle-card">
              <div className="vehicle-id">VH-001</div>
              <div className="vehicle-type">Yard Truck · Unit Alpha</div>
              <div className="vehicle-status-row">
                <div className={`badge ${connected && position ? "badge-active" : "badge-idle"}`}>
                  {connected && position ? "Moving" : "Idle"}
                </div>
                <span style={{ fontSize: 9, color: "#3d6a8a", letterSpacing: 1 }}>GNSS LOCK</span>
              </div>
            </div>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-label">Telemetry</div>
            <div className="telemetry-grid">
              <div className="telem-cell">
                <div className="telem-label">Speed</div>
                <div className="telem-value highlight">{speed}<span className="telem-unit">km/h</span></div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Distance</div>
                <div className="telem-value">
                  {totalDist >= 1000 ? (totalDist / 1000).toFixed(2) : Math.round(totalDist)}
                  <span className="telem-unit">{totalDist >= 1000 ? "km" : "m"}</span>
                </div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Points</div>
                <div className="telem-value">{path.length}</div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Signal</div>
                <div className="telem-value" style={{ color: connected ? "#00d4ff" : "#4a7a9b" }}>
                  {connected ? "OK" : "–"}
                </div>
              </div>
            </div>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-label">Coordinates</div>
            <div className="coord-row">
              <div className="coord-item">
                <span className="coord-label">LAT</span>
                <span className="coord-val">{position ? position.lat.toFixed(6) : "–.––––––"}</span>
              </div>
              <div className="coord-item">
                <span className="coord-label">LNG</span>
                <span className="coord-val">{position ? position.lng.toFixed(6) : "–.––––––"}</span>
              </div>
            </div>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-label">Controls</div>
            <div className="control-row" style={{ marginBottom: 8 }}>
              <button
                className={`ctrl-btn ${autoFollow ? "active" : ""}`}
                onClick={() => { setAutoFollow((v) => !v); addLog(`Auto-follow ${!autoFollow ? "ON" : "OFF"}`); }}
              >Follow</button>
              <button
                className={`ctrl-btn ${showTrail ? "active" : ""}`}
                onClick={() => { setShowTrail((v) => !v); addLog(`Trail ${!showTrail ? "ON" : "OFF"}`); }}
              >Trail</button>
            </div>
            <div className="control-row">
              <button className="ctrl-btn" onClick={clearTrail}>Clear Trail</button>
              <button className="ctrl-btn" onClick={() => { if (position && mapRef.current) mapRef.current.panTo(position); }}>Center</button>
            </div>
          </div>

          <div className="sidebar-section" style={{ flex: 1 }}>
            <div className="sidebar-section-label">Activity Log</div>
            <div className="log-list">
              {logs.map((l, i) => (
                <div className="log-entry" key={i}>
                  <span className="log-time">{l.t}</span>
                  <span className={`log-msg ${i === 0 ? "new" : ""}`}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* MAP */}
        <main className="map-area">
          <div className="map-corner tl" />
          <div className="map-corner tr" />
          <div className="map-corner bl" />
          <div className="map-corner br" />
          <div className="map-label">YARD SECTOR A · LIVE VIEW</div>
          <div className="scan-line" />

          {!position && (
            <div className="no-signal">
              <div className="no-signal-ring" />
              <span>Acquiring Signal</span>
            </div>
          )}

          <div className={`speed-meter ${drawerOpen ? "" : "above-drawer"}`}>
            <div className="speed-meter-label">Speed</div>
            <div className="speed-meter-value">{speed}</div>
            <div className="speed-meter-unit">KM/H</div>
          </div>

          <div className={`distance-meter ${drawerOpen ? "" : "above-drawer"}`}>
            <div className="distance-label">Travelled</div>
            <div className="distance-value">{distLabel}</div>
          </div>

          <LoadScript googleMapsApiKey="AIzaSyDPMF7fzNp0C0PJbwtSFQNf1icTv2ceO4c">
            <GoogleMap
              mapContainerStyle={containerStyle}
              center={position || defaultCenter}
              zoom={19}
              options={{
                styles: MAP_STYLES,
                disableDefaultUI: true,
                zoomControl: true,
                mapTypeControl: false,
                fullscreenControl: false,
                streetViewControl: false,
              }}
              onLoad={(map) => (mapRef.current = map)}
            >
              {position && (
                <Marker
                  position={position}
                  onLoad={(m) => (markerRef.current = m)}
                  icon={(() => {
                    const canvas = document.createElement("canvas");
                    canvas.width = 56; canvas.height = 56;
                    const ctx = canvas.getContext("2d");
                    if (!ctx) return null;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.beginPath();
                    ctx.arc(28, 28, 24, 0, 2 * Math.PI);
                    ctx.closePath();
                    ctx.clip();
                    ctx.fillStyle = "#00d4ff";
                    ctx.fillRect(0, 0, 56, 56);
                    ctx.font = "28px Arial";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText("🚛", 28, 30);
                    return {
                      url: canvas.toDataURL("image/png"),
                      scaledSize: new window.google.maps.Size(56, 56),
                      anchor: new window.google.maps.Point(28, 28),
                    };
                  })()}
                />
              )}
              {showTrail && path.length > 1 && (
                <Polyline
                  path={path}
                  options={{
                    strokeColor: "#00d4ff",
                    strokeWeight: 3,
                    strokeOpacity: 0.7,
                    icons: [{
                      icon: { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 3 },
                      offset: "0",
                      repeat: "20px",
                    }],
                  }}
                />
              )}
            </GoogleMap>
          </LoadScript>
        </main>
      </div>

      {/* BOTTOM DRAWER — mobile only */}
      <div className={`bottom-drawer ${drawerOpen ? "expanded" : "collapsed"}`}>
        {/* Handle / collapsed peek */}
        <div className="drawer-handle" onClick={() => setDrawerOpen((v) => !v)}>
          <div className="drawer-handle-pill" />
          <div className="drawer-handle-title">VH-001</div>
          <div className="drawer-handle-stats">
            <div className="drawer-stat">
              <div className="drawer-stat-val">{speed}</div>
              <div className="drawer-stat-lbl">km/h</div>
            </div>
            <div className="drawer-stat">
              <div className="drawer-stat-val" style={{ color: connected ? "#00d4ff" : "#4a7a9b" }}>
                {connected ? "LIVE" : "OFF"}
              </div>
              <div className="drawer-stat-lbl">signal</div>
            </div>
            <div className="drawer-chevron">▲</div>
          </div>
        </div>

        {/* Drawer body — full panel content */}
        <div className="drawer-body">
          {/* Vehicle */}
          <div>
            <div className="drawer-section-label">Vehicle</div>
            <div className="drawer-vehicle-row">
              <div>
                <div className="vehicle-id">VH-001</div>
                <div className="vehicle-type">Yard Truck · Unit Alpha</div>
              </div>
              <div className={`badge ${connected && position ? "badge-active" : "badge-idle"}`}>
                {connected && position ? "Moving" : "Idle"}
              </div>
            </div>
          </div>

          {/* Telemetry */}
          <div>
            <div className="drawer-section-label">Telemetry</div>
            <div className="telemetry-grid">
              <div className="telem-cell">
                <div className="telem-label">Speed</div>
                <div className="telem-value highlight">{speed}<span className="telem-unit">km/h</span></div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Distance</div>
                <div className="telem-value">
                  {totalDist >= 1000 ? (totalDist / 1000).toFixed(2) : Math.round(totalDist)}
                  <span className="telem-unit">{totalDist >= 1000 ? "km" : "m"}</span>
                </div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Points</div>
                <div className="telem-value">{path.length}</div>
              </div>
              <div className="telem-cell">
                <div className="telem-label">Signal</div>
                <div className="telem-value" style={{ color: connected ? "#00d4ff" : "#4a7a9b" }}>
                  {connected ? "OK" : "–"}
                </div>
              </div>
            </div>
          </div>

          {/* Coordinates */}
          <div>
            <div className="drawer-section-label">Coordinates</div>
            <div className="coord-row">
              <div className="coord-item">
                <span className="coord-label">LAT</span>
                <span className="coord-val">{position ? position.lat.toFixed(6) : "–.––––––"}</span>
              </div>
              <div className="coord-item">
                <span className="coord-label">LNG</span>
                <span className="coord-val">{position ? position.lng.toFixed(6) : "–.––––––"}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div>
            <div className="drawer-section-label">Controls</div>
            <div className="control-row" style={{ marginBottom: 8 }}>
              <button
                className={`ctrl-btn ${autoFollow ? "active" : ""}`}
                onClick={() => { setAutoFollow((v) => !v); addLog(`Auto-follow ${!autoFollow ? "ON" : "OFF"}`); }}
              >Follow</button>
              <button
                className={`ctrl-btn ${showTrail ? "active" : ""}`}
                onClick={() => { setShowTrail((v) => !v); addLog(`Trail ${!showTrail ? "ON" : "OFF"}`); }}
              >Trail</button>
            </div>
            <div className="control-row">
              <button className="ctrl-btn" onClick={clearTrail}>Clear Trail</button>
              <button className="ctrl-btn" onClick={() => {
                if (position && mapRef.current) mapRef.current.panTo(position);
                setDrawerOpen(false);
              }}>Center</button>
            </div>
          </div>

          {/* Log */}
          <div>
            <div className="drawer-section-label">Activity Log</div>
            <div className="drawer-log-list log-list">
              {logs.map((l, i) => (
                <div className="log-entry" key={i}>
                  <span className="log-time">{l.t}</span>
                  <span className={`log-msg ${i === 0 ? "new" : ""}`}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}