import React from 'react';

export const HybridArchitectureDiagram: React.FC = () => (
  <div className="w-full overflow-x-auto rounded-lg border border-[#313b61] bg-[#131728] p-4">
    <svg
      viewBox="0 0 980 340"
      className="w-full min-w-[680px] lg:min-w-0 h-auto"
      role="img"
      aria-label="Hybrid Edge-to-Cloud Architecture Diagram showing separate paths for raw vibration data, extracted features, fault alerts, and cloud monitoring."
    >
      <defs>
        <marker id="arr-raw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
        </marker>
        <marker id="arr-feat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="arr-alert" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
        <marker id="arr-cloud" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
        </marker>
      </defs>

      {/* Edge Boundary Zone */}
      <rect x="260" y="20" width="380" height="246" rx="10" fill="#1a1f36" stroke="#313b61" strokeDasharray="5 4" strokeWidth="1.2" />
      <text x="276" y="42" fill="#38bdf8" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
        3. EDGE COMPUTING NODE (LOCAL AUTONOMOUS)
      </text>

      {/* Cloud Boundary Zone */}
      <rect x="752" y="20" width="212" height="246" rx="10" fill="#1a1f36" stroke="#313b61" strokeDasharray="5 4" strokeWidth="1.2" />
      <text x="766" y="42" fill="#10b981" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600">
        CLOUD / REMOTE LAYER
      </text>

      {/* 1. Vibration Sensor / Synthetic */}
      <rect x="16" y="76" width="106" height="68" rx="6" fill="#222946" stroke="#475569" strokeWidth="1.2" />
      <text x="69" y="101" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        1. Vibration
      </text>
      <text x="69" y="117" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
        Sensor / Synthetic
      </text>
      <text x="69" y="132" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        12–20 kHz
      </text>

      {/* 2. Arduino / DAQ */}
      <rect x="142" y="76" width="100" height="68" rx="6" fill="#222946" stroke="#475569" strokeWidth="1.2" />
      <text x="192" y="101" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        2. DAQ /
      </text>
      <text x="192" y="117" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
        Arduino Serial
      </text>
      <text x="192" y="132" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        USB / Fallback
      </text>

      {/* 4. Signal Processing */}
      <rect x="278" y="66" width="152" height="66" rx="6" fill="#222946" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="354" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        4. Signal Processing
      </text>
      <text x="354" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Filter · RMS · Kurtosis
      </text>
      <text x="354" y="121" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Crest Factor · FFT
      </text>

      {/* 5. Fault Detection */}
      <rect x="458" y="66" width="164" height="66" rx="6" fill="#222946" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="540" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        5. Fault Detection
      </text>
      <text x="540" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Naive Bayes / Rules
      </text>
      <text x="540" y="121" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Normal · IRF · ORF
      </text>

      {/* 6. Local Decision Engine */}
      <rect x="278" y="176" width="152" height="68" rx="6" fill="#222946" stroke="#f43f5e" strokeWidth="1.2" />
      <text x="354" y="200" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        6. Local Decision
      </text>
      <text x="354" y="216" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
        Offline Alert Engine
      </text>
      <text x="354" y="231" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        Circular Raw Buffer
      </text>

      {/* 7. MQTT Publisher */}
      <rect x="458" y="176" width="164" height="68" rx="6" fill="#222946" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="540" y="200" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        7. MQTT Publisher
      </text>
      <text x="540" y="216" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
        Compact JSON Payload
      </text>
      <text x="540" y="231" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        ~353 B/msg (QoS 0/1)
      </text>

      {/* 8. MQTT Broker */}
      <rect x="656" y="176" width="80" height="68" rx="6" fill="#222946" stroke="#f59e0b" strokeWidth="1.2" />
      <text x="696" y="201" textAnchor="middle" fill="#f1f5f9" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        8. MQTT
      </text>
      <text x="696" y="217" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
        Broker
      </text>
      <text x="696" y="232" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        Mosquitto
      </text>

      {/* 9. Simulated Cloud */}
      <rect x="768" y="66" width="180" height="66" rx="6" fill="#222946" stroke="#10b981" strokeWidth="1.2" />
      <text x="858" y="89" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        9. Simulated Cloud
      </text>
      <text x="858" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Configurable RTT + Jitter
      </text>
      <text x="858" y="121" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
        Packet Loss Modeling
      </text>

      {/* 10. Monitoring Dashboard */}
      <rect x="768" y="176" width="180" height="68" rx="6" fill="#222946" stroke="#10b981" strokeWidth="1.2" />
      <text x="858" y="201" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        10. Monitoring
      </text>
      <text x="858" y="217" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
        Dashboard (UI)
      </text>
      <text x="858" y="232" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        Trends · Benchmarks
      </text>

      {/* 11. Data Storage & Logging */}
      <rect x="142" y="190" width="100" height="54" rx="6" fill="#222946" stroke="#64748b" strokeWidth="1.2" />
      <text x="192" y="214" textAnchor="middle" fill="#f1f5f9" fontSize="10.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        11. Local Log
      </text>
      <text x="192" y="230" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
        CSV / JSON
      </text>

      {/* Arrows */}
      {/* Raw path */}
      <line x1="122" y1="110" x2="140" y2="110" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#arr-raw)" />
      <line x1="242" y1="110" x2="276" y2="100" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#arr-raw)" />
      {/* Features path */}
      <line x1="430" y1="99" x2="456" y2="99" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#arr-feat)" />
      <line x1="540" y1="132" x2="540" y2="174" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#arr-feat)" />
      <line x1="622" y1="210" x2="654" y2="210" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#arr-feat)" />
      {/* Alert path */}
      <line x1="490" y1="132" x2="395" y2="174" stroke="#f43f5e" strokeWidth="1.8" markerEnd="url(#arr-alert)" />
      <line x1="278" y1="217" x2="244" y2="217" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#arr-alert)" />
      {/* Cloud monitoring path */}
      <line x1="736" y1="210" x2="766" y2="210" stroke="#10b981" strokeWidth="1.8" markerEnd="url(#arr-cloud)" />
      <line x1="696" y1="176" x2="766" y2="102" stroke="#10b981" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#arr-cloud)" />
      <line x1="858" y1="132" x2="858" y2="174" stroke="#10b981" strokeWidth="1.6" markerEnd="url(#arr-cloud)" />

      {/* Legend */}
      <g transform="translate(20, 294)" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        <line x1="0" y1="6" x2="24" y2="6" stroke="#94a3b8" strokeWidth="2" />
        <text x="30" y="10" fill="#cbd5e1">Raw vibration stream (40 KB/s @ 20 kHz)</text>

        <line x1="305" y1="6" x2="329" y2="6" stroke="#38bdf8" strokeWidth="2" />
        <text x="335" y="10" fill="#38bdf8">Extracted features (~3.5 KB/s)</text>

        <line x1="560" y1="6" x2="584" y2="6" stroke="#f43f5e" strokeWidth="2" />
        <text x="590" y="10" fill="#fda4af">Local fault alert path</text>

        <line x1="755" y1="6" x2="779" y2="6" stroke="#10b981" strokeWidth="2" />
        <text x="785" y="10" fill="#34d399">Cloud dashboard flow</text>
      </g>
    </svg>
  </div>
);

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
