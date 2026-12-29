import React from 'react';
import type { LiveSourceType, NetworkMode, PredictedFaultClass } from '../engine/types';

export interface HybridArchitectureDiagramProps {
  isConnected?: boolean;
  sourceType?: LiveSourceType;
  networkMode?: NetworkMode;
  activeFault?: PredictedFaultClass;
  edgeQueueCount?: number;
}

export const HybridArchitectureDiagram: React.FC<HybridArchitectureDiagramProps> = ({
  isConnected = true,
  sourceType = 'demo',
  networkMode = 'connected',
  activeFault = 'Normal',
  edgeQueueCount = 0,
}) => {
  const isFaultActive = activeFault !== 'Normal';
  const isDisconnected = networkMode === 'disconnected';
  const isLimited = networkMode === 'limited';

  const sourceLabel =
    sourceType === 'serial'
      ? 'Arduino Serial'
      : sourceType === 'websocket'
      ? 'Python WS'
      : 'Demo Fallback';

  const sourceSubLabel =
    sourceType === 'serial'
      ? 'USB 115200'
      : sourceType === 'websocket'
      ? 'CWRU 12 kHz'
      : 'Synthetic';

  // Data flow link colors
  const sensorToEdgeColor = isConnected ? '#38bdf8' : '#64748b';
  const edgeInternalColor = isConnected ? '#38bdf8' : '#475569';
  const edgeToCloudColor = isDisconnected
    ? '#f43f5e'
    : isLimited
    ? '#f59e0b'
    : isConnected
    ? '#38bdf8'
    : '#64748b';
  const cloudLayerColor = isDisconnected
    ? '#f43f5e'
    : isLimited
    ? '#f59e0b'
    : isConnected
    ? '#10b981'
    : '#64748b';
  const alertColor = isFaultActive ? '#f43f5e' : '#64748b';

  const sensorMarker = isConnected ? 'url(#arr-cyan)' : 'url(#arr-muted)';
  const edgeToCloudMarker = isDisconnected
    ? 'url(#arr-alert)'
    : isLimited
    ? 'url(#arr-amber)'
    : isConnected
    ? 'url(#arr-cyan)'
    : 'url(#arr-muted)';
  const cloudMarker = isDisconnected
    ? 'url(#arr-alert)'
    : isLimited
    ? 'url(#arr-amber)'
    : isConnected
    ? 'url(#arr-cloud)'
    : 'url(#arr-muted)';
  const alertMarker = isFaultActive ? 'url(#arr-alert)' : 'url(#arr-muted)';

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-[#313b61] bg-[#131728] p-4">
      <svg
        viewBox="0 0 980 348"
        className="w-full min-w-[680px] lg:min-w-0 h-auto"
        role="img"
        aria-label={`Hybrid Edge-to-Cloud Architecture Diagram. Source: ${sourceLabel}. Network: ${networkMode}. Active fault: ${activeFault}. Offline queue: ${edgeQueueCount}.`}
      >
        <defs>
          <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
          </marker>
          <marker id="arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
          <marker id="arr-alert" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
          </marker>
          <marker id="arr-cloud" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
          </marker>
        </defs>

        {/* Edge Boundary Zone */}
        <rect
          x="260"
          y="20"
          width="380"
          height="252"
          rx="10"
          fill="#1a1f36"
          stroke={isFaultActive ? '#f43f5e' : isConnected ? '#38bdf8' : '#313b61'}
          strokeDasharray="5 4"
          strokeWidth={isConnected || isFaultActive ? '1.5' : '1.2'}
        />
        <text
          x="276"
          y="42"
          fill={isFaultActive ? '#fb7185' : '#38bdf8'}
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          {isFaultActive
            ? `3. EDGE NODE · LOCAL ALERT: ${activeFault.toUpperCase()}`
            : '3. EDGE COMPUTING NODE (LOCAL AUTONOMOUS)'}
        </text>

        {/* Cloud Boundary Zone */}
        <rect
          x="752"
          y="20"
          width="212"
          height="252"
          rx="10"
          fill="#1a1f36"
          stroke={isDisconnected ? '#f43f5e' : isLimited ? '#f59e0b' : '#313b61'}
          strokeDasharray="5 4"
          strokeWidth={isDisconnected || isLimited ? '1.5' : '1.2'}
          opacity={isDisconnected ? 0.78 : 1}
        />
        <text
          x="766"
          y="42"
          fill={isDisconnected ? '#fb7185' : isLimited ? '#fbbf24' : '#10b981'}
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          {isDisconnected
            ? 'CLOUD PAUSED (OFFLINE)'
            : isLimited
            ? 'CLOUD LAYER (LIMITED)'
            : 'CLOUD / REMOTE LAYER'}
        </text>

        {/* 1. Vibration Sensor / Source */}
        <rect
          x="16"
          y="76"
          width="106"
          height="68"
          rx="6"
          fill="#222946"
          stroke={sensorToEdgeColor}
          strokeWidth={isConnected ? '1.6' : '1.2'}
        />
        <text x="69" y="101" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          1. Vibration
        </text>
        <text x="69" y="117" textAnchor="middle" fill={isConnected ? '#7dd3fc' : '#cbd5e1'} fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
          {sourceLabel}
        </text>
        <text x="69" y="132" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
          {isConnected ? 'LIVE STREAM' : 'IDLE'}
        </text>

        {/* 2. Arduino / DAQ */}
        <rect
          x="142"
          y="76"
          width="100"
          height="68"
          rx="6"
          fill="#222946"
          stroke={sensorToEdgeColor}
          strokeWidth={isConnected ? '1.6' : '1.2'}
        />
        <text x="192" y="101" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          2. DAQ /
        </text>
        <text x="192" y="117" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
          Ring Buffer
        </text>
        <text x="192" y="132" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
          {sourceSubLabel}
        </text>

        {/* 4. Signal Processing */}
        <rect
          x="278"
          y="66"
          width="152"
          height="66"
          rx="6"
          fill="#222946"
          stroke={edgeInternalColor}
          strokeWidth={isConnected ? '1.6' : '1.2'}
        />
        <text x="354" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          4. Signal Processing
        </text>
        <text x="354" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          RMS · Var · Peak · FFT
        </text>
        <text x="354" y="121" textAnchor="middle" fill={isConnected ? '#38bdf8' : '#94a3b8'} fontSize="9" fontFamily="IBM Plex Mono, monospace">
          256-sample buffer
        </text>

        {/* 5. Fault Detection */}
        <rect
          x="458"
          y="66"
          width="164"
          height="66"
          rx="6"
          fill="#222946"
          stroke={isFaultActive ? '#f43f5e' : edgeInternalColor}
          strokeWidth={isConnected || isFaultActive ? '1.6' : '1.2'}
        />
        <text x="540" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          5. Fault Detection
        </text>
        <text x="540" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Normal · IRF · ORF · REF
        </text>
        <text
          x="540"
          y="121"
          textAnchor="middle"
          fill={isFaultActive ? '#fb7185' : '#34d399'}
          fontSize="9"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          {activeFault}
        </text>

        {/* 6. Local Decision Engine */}
        <rect
          x="278"
          y="176"
          width="152"
          height="74"
          rx="6"
          fill="#222946"
          stroke={isFaultActive ? '#f43f5e' : isDisconnected ? '#f59e0b' : '#475569'}
          strokeWidth={isFaultActive || isDisconnected ? '1.8' : '1.2'}
        />
        <text x="354" y="198" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          6. Local Decision
        </text>
        <text
          x="354"
          y="214"
          textAnchor="middle"
          fill={isFaultActive ? '#fda4af' : '#cbd5e1'}
          fontSize="10"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {isFaultActive ? 'FAULT ALERT FIRING' : 'Offline Alert Engine'}
        </text>
        <text
          x="354"
          y="232"
          textAnchor="middle"
          fill={edgeQueueCount > 0 ? '#fbbf24' : '#94a3b8'}
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          Queue: {edgeQueueCount}
        </text>

        {/* 7. MQTT Publisher */}
        <rect
          x="458"
          y="176"
          width="164"
          height="74"
          rx="6"
          fill="#222946"
          stroke={edgeToCloudColor}
          strokeWidth={isConnected || isDisconnected ? '1.6' : '1.2'}
        />
        <text x="540" y="198" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          7. MQTT Publisher
        </text>
        <text x="540" y="214" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
          Compact JSON Payload
        </text>
        <text
          x="540"
          y="232"
          textAnchor="middle"
          fill={isDisconnected ? '#fb7185' : isLimited ? '#fbbf24' : '#38bdf8'}
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          {isDisconnected ? 'BUFFERING OFFLINE' : isLimited ? 'LIMITED UPLINK' : 'LIVE UPLINK'}
        </text>

        {/* 8. MQTT Broker */}
        <rect
          x="656"
          y="176"
          width="80"
          height="74"
          rx="6"
          fill="#222946"
          stroke={isDisconnected ? '#f43f5e' : isLimited ? '#f59e0b' : '#38bdf8'}
          strokeWidth="1.4"
          opacity={isDisconnected ? 0.65 : 1}
        />
        <text x="696" y="201" textAnchor="middle" fill="#f1f5f9" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          8. MQTT
        </text>
        <text x="696" y="217" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
          Broker
        </text>
        <text
          x="696"
          y="234"
          textAnchor="middle"
          fill={isDisconnected ? '#fb7185' : isLimited ? '#fbbf24' : '#38bdf8'}
          fontSize="8.5"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
        >
          {isDisconnected ? 'LINK LOST' : isLimited ? 'JITTER' : 'ACTIVE'}
        </text>

        {/* 9. Simulated Cloud */}
        <rect
          x="768"
          y="66"
          width="180"
          height="66"
          rx="6"
          fill="#222946"
          stroke={cloudLayerColor}
          strokeWidth="1.3"
          opacity={isDisconnected ? 0.55 : 1}
        />
        <text x="858" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          9. Cloud Telemetry
        </text>
        <text x="858" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          {isDisconnected ? 'Updates Paused' : isLimited ? 'High Latency / Jitter' : 'Synced (RTT Model)'}
        </text>
        <text x="858" y="121" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
          Packet Loss Modeling
        </text>

        {/* 10. Monitoring Dashboard */}
        <rect
          x="768"
          y="176"
          width="180"
          height="74"
          rx="6"
          fill="#222946"
          stroke={cloudLayerColor}
          strokeWidth="1.3"
          opacity={isDisconnected ? 0.55 : 1}
        />
        <text x="858" y="201" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          10. Monitoring
        </text>
        <text x="858" y="217" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
          Dashboard (UI)
        </text>
        <text
          x="858"
          y="234"
          textAnchor="middle"
          fill={isDisconnected ? '#fb7185' : isLimited ? '#fbbf24' : '#34d399'}
          fontSize="9"
          fontFamily="IBM Plex Mono, monospace"
        >
          {isDisconnected ? 'Cloud Sync Paused' : 'Live Rolling Views'}
        </text>

        {/* 11. Data Storage & Logging */}
        <rect x="142" y="190" width="100" height="54" rx="6" fill="#222946" stroke="#64748b" strokeWidth="1.2" />
        <text x="192" y="214" textAnchor="middle" fill="#f1f5f9" fontSize="10.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          11. Session Log
        </text>
        <text x="192" y="230" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
          CSV / JSON
        </text>

        {/* Arrows: Sensor -> Edge */}
        <line
          x1="122"
          y1="110"
          x2="140"
          y2="110"
          stroke={sensorToEdgeColor}
          strokeWidth={isConnected ? '2.4' : '1.6'}
          strokeDasharray={isConnected ? '6 4' : undefined}
          markerEnd={sensorMarker}
        >
          {isConnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.1s" repeatCount="indefinite" />
          )}
        </line>
        <line
          x1="242"
          y1="110"
          x2="276"
          y2="100"
          stroke={sensorToEdgeColor}
          strokeWidth={isConnected ? '2.4' : '1.6'}
          strokeDasharray={isConnected ? '6 4' : undefined}
          markerEnd={sensorMarker}
        >
          {isConnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.1s" repeatCount="indefinite" />
          )}
        </line>

        {/* Internal Edge pipeline */}
        <line
          x1="430"
          y1="99"
          x2="456"
          y2="99"
          stroke={edgeInternalColor}
          strokeWidth={isConnected ? '2.4' : '1.6'}
          strokeDasharray={isConnected ? '6 4' : undefined}
          markerEnd={sensorMarker}
        >
          {isConnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.1s" repeatCount="indefinite" />
          )}
        </line>
        <line
          x1="540"
          y1="132"
          x2="540"
          y2="174"
          stroke={edgeInternalColor}
          strokeWidth={isConnected ? '2.2' : '1.6'}
          strokeDasharray={isConnected ? '6 4' : undefined}
          markerEnd={sensorMarker}
        >
          {isConnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.1s" repeatCount="indefinite" />
          )}
        </line>

        {/* Edge -> Cloud link (animated cyan when connected, amber on limited, red dashed on disconnected) */}
        <line
          x1="622"
          y1="213"
          x2="654"
          y2="213"
          stroke={edgeToCloudColor}
          strokeWidth={isDisconnected ? '2.6' : isConnected ? '2.4' : '1.6'}
          strokeDasharray={isDisconnected ? '5 4' : isLimited ? '4 2' : isConnected ? '6 4' : undefined}
          markerEnd={edgeToCloudMarker}
        >
          {isConnected && !isDisconnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur={isLimited ? '2.4s' : '1.1s'} repeatCount="indefinite" />
          )}
        </line>
        {isDisconnected && (
          <text x="638" y="203" textAnchor="middle" fill="#fb7185" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            ×
          </text>
        )}

        {/* Alert path (always stays active locally even when cloud is offline) */}
        <line
          x1="490"
          y1="132"
          x2="395"
          y2="174"
          stroke={alertColor}
          strokeWidth={isFaultActive ? '2.6' : '1.5'}
          markerEnd={alertMarker}
        />
        <line
          x1="278"
          y1="217"
          x2="244"
          y2="217"
          stroke={isFaultActive ? '#f43f5e' : '#64748b'}
          strokeWidth={isFaultActive ? '2.0' : '1.5'}
          strokeDasharray="3 2"
          markerEnd={alertMarker}
        />

        {/* Queue feedback arrow when offline */}
        {isDisconnected && (
          <path
            d="M 458 228 L 432 228"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="3 2"
            markerEnd="url(#arr-amber)"
          />
        )}

        {/* Cloud monitoring path */}
        <line
          x1="736"
          y1="213"
          x2="766"
          y2="213"
          stroke={edgeToCloudColor}
          strokeWidth={isDisconnected ? '2.2' : '2.0'}
          strokeDasharray={isDisconnected ? '5 4' : isLimited ? '4 2' : isConnected ? '6 4' : undefined}
          markerEnd={edgeToCloudMarker}
        >
          {isConnected && !isDisconnected && (
            <animate attributeName="stroke-dashoffset" from="20" to="0" dur={isLimited ? '2.4s' : '1.1s'} repeatCount="indefinite" />
          )}
        </line>
        <line
          x1="696"
          y1="176"
          x2="766"
          y2="102"
          stroke={cloudLayerColor}
          strokeWidth="1.5"
          strokeDasharray={isDisconnected ? '5 4' : '4 3'}
          markerEnd={cloudMarker}
        />
        <line
          x1="858"
          y1="132"
          x2="858"
          y2="174"
          stroke={cloudLayerColor}
          strokeWidth="1.6"
          strokeDasharray={isDisconnected ? '4 4' : undefined}
          markerEnd={cloudMarker}
        />

        {/* Legend */}
        <g transform="translate(20, 304)" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
          <line x1="0" y1="6" x2="24" y2="6" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="30" y="10" fill="#38bdf8">Active live flow (Sensor → Edge → Cloud)</text>

          <line x1="335" y1="6" x2="359" y2="6" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="4 2" />
          <text x="365" y="10" fill="#fbbf24">Limited / queued</text>

          <line x1="510" y1="6" x2="534" y2="6" stroke="#f43f5e" strokeWidth="2.4" strokeDasharray="5 3" />
          <text x="540" y="10" fill="#fda4af">Disconnected / fault alert</text>

          <line x1="742" y1="6" x2="766" y2="6" stroke="#10b981" strokeWidth="2" />
          <text x="772" y="10" fill="#34d399">Cloud sync nominal</text>
        </g>
      </svg>
    </div>
  );
};

export const FailureRecoveryDiagram: React.FC = () => (
  <div className="w-full overflow-x-auto rounded-lg border border-[#313b61] bg-[#131728] p-4">
    <svg
      viewBox="0 0 920 190"
      className="w-full min-w-[700px] h-auto"
      role="img"
      aria-label="Failure Recovery Workflow Diagram when MQTT broker or internet connectivity is lost"
    >
      <defs>
        <marker id="arr-rec" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
      </defs>

      {[
        { x: 16, y: 36, w: 150, h: 66, stroke: '#38bdf8', title: '1. Local Acquisition', sub: 'Validates sample frames' },
        { x: 196, y: 36, w: 154, h: 66, stroke: '#38bdf8', title: '2. Edge Inference', sub: 'FFT + Fault detection runs' },
        { x: 380, y: 36, w: 164, h: 66, stroke: '#f59e0b', title: '3. MQTT Check', sub: 'Broker reachable?' },
        { x: 576, y: 18, w: 150, h: 52, stroke: '#10b981', title: 'Publish Telemetry', sub: 'Normal cloud sync' },
        { x: 576, y: 108, w: 150, h: 60, stroke: '#f43f5e', title: 'Offline Fallback', sub: 'Queue to circular buffer' },
        { x: 756, y: 108, w: 148, h: 60, stroke: '#f59e0b', title: 'Auto-Reconnect', sub: 'Flush backlog on restore' },
      ].map((b) => (
        <g key={b.title}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#222946" stroke={b.stroke} strokeWidth="1.2" />
          <text x={b.x + b.w / 2} y={b.y + 24} textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            {b.title}
          </text>
          <text x={b.x + b.w / 2} y={b.y + 42} textAnchor="middle" fill="#9aa6c4" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            {b.sub}
          </text>
        </g>
      ))}

      <line x1="166" y1="69" x2="194" y2="69" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#arr-rec)" />
      <line x1="350" y1="69" x2="378" y2="69" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#arr-rec)" />
      <path d="M 544 58 L 574 44" stroke="#38bdf8" strokeWidth="1.6" fill="none" markerEnd="url(#arr-rec)" />
      <text x="546" y="42" fill="#34d399" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">YES</text>
      <path d="M 544 82 L 574 134" stroke="#f59e0b" strokeWidth="1.6" fill="none" markerEnd="url(#arr-warn)" />
      <text x="542" y="122" fill="#fbbf24" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">NO</text>
      <line x1="726" y1="138" x2="754" y2="138" stroke="#f59e0b" strokeWidth="1.6" markerEnd="url(#arr-warn)" />

      <text x="16" y="156" fill="#9aa6c4" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        Invariant: Local edge fault alerts execute in Step 2 regardless of MQTT or internet availability.
      </text>
    </svg>
  </div>
);

export const TestbedDiagram: React.FC = () => (
  <div className="w-full overflow-x-auto rounded-lg border border-[#313b61] bg-[#131728] p-4">
    <svg
      viewBox="0 0 900 220"
      className="w-full min-w-[680px] h-auto"
      role="img"
      aria-label="Testbed Architecture comparing Configuration A software-only prototype and Configuration B future hardware integration"
    >
      {/* Config A */}
      <rect x="14" y="16" width="872" height="88" rx="8" fill="#1a1f36" stroke="#38bdf8" strokeWidth="1.1" />
      <text x="28" y="37" fill="#38bdf8" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
        CONFIGURATION A: SOFTWARE-ONLY TESTBED (IMPLEMENTED IN REVIEW 1)
      </text>
      {['Synthetic Generator (CWRU-inspired)', 'Local Edge Processor (FFT + Classifier)', 'Simulated MQTT / Broker', 'Dashboard & Benchmarker'].map(
        (label, idx) => (
          <g key={label}>
            <rect x={28 + idx * 214} y={50} width={196} height={40} rx="5" fill="#222946" stroke="#313b61" />
            <text x={28 + idx * 214 + 98} y={74} textAnchor="middle" fill="#e8edf5" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              {label}
            </text>
          </g>
        )
      )}

      {/* Config B */}
      <rect x="14" y="118" width="872" height="88" rx="8" fill="#1a1f36" stroke="#64748b" strokeDasharray="5 4" strokeWidth="1.1" />
      <text x="28" y="139" fill="#9aa6c4" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
        CONFIGURATION B: HARDWARE-INTEGRATED TESTBED (FUTURE PHASE)
      </text>
      {['MEMS / Piezo Accelerometer', 'Arduino / MCU (USB Serial)', 'Raspberry Pi 4/5 Edge Node', 'Mosquitto + Remote Dashboard'].map(
        (label, idx) => (
          <g key={label}>
            <rect x={28 + idx * 214} y={152} width={196} height={40} rx="5" fill="#222946" stroke="#475569" />
            <text x={28 + idx * 214 + 98} y={176} textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              {label}
            </text>
          </g>
        )
      )}
    </svg>
  </div>
);
