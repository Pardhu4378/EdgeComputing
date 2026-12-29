import React, { useState } from 'react';
import { Plug, Send, Trash2, Unplug, Wifi, WifiOff } from 'lucide-react';
import type {
  ExtractedFeatures,
  LiveClassificationResult,
  LiveSourceType,
  LiveStreamMetrics,
  MqttMessageRecord,
  NetworkMode,
} from '../engine/types';

interface MqttBridgeSectionProps {
  features: ExtractedFeatures;
  liveClassification: LiveClassificationResult;
  sourceType: LiveSourceType;
  networkMode: NetworkMode;
  liveStats: LiveStreamMetrics;
  connected: boolean;
  mode: 'simulated' | 'broker';
  brokerHost: string;
  brokerPort: number;
  topic: string;
  qos: 0 | 1 | 2;
  messages: MqttMessageRecord[];
  offlineQueue: MqttMessageRecord[];
  onUpdateSettings: (s: {
    mode: 'simulated' | 'broker';
    brokerHost: string;
    brokerPort: number;
    topic: string;
    qos: 0 | 1 | 2;
  }) => void;
  onSetNetworkMode: (mode: NetworkMode) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onPublish: (payload: Record<string, unknown>) => void;
  onClearMessages: () => void;
}

export const MqttBridgeSection: React.FC<MqttBridgeSectionProps> = ({
  features,
  liveClassification,
  sourceType,
  networkMode,
  liveStats,
  connected,
  mode,
  brokerHost,
  brokerPort,
  topic,
  qos,
  messages,
  offlineQueue,
  onUpdateSettings,
  onSetNetworkMode,
  onConnect,
  onDisconnect,
  onPublish,
  onClearMessages,
}) => {
  const [subFilter, setSubFilter] = useState<string>(topic);

  const handlePublishCurrent = () => {
    const rawBytes = features.sampleCount * 2;
    const base: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      source: sourceType,
      window_id: liveStats.windowsProcessed + 1,
      node_id: 'edge-motor-01',
      sampling_rate_hz: features.samplingRate,
      raw_bytes: rawBytes,
      edge_latency_ms: Number(liveClassification.edgeLatencyMs.toFixed(3)),
      predicted_class: liveClassification.predicted,
      severity: liveClassification.severityLevel,
      network_mode: networkMode,
      rms: Number(features.timeDomain.rms.toFixed(4)),
      variance: Number(features.timeDomain.variance.toFixed(5)),
      peak: Number(features.timeDomain.peakAbs.toFixed(4)),
      kurtosis: Number(features.timeDomain.pearsonKurtosis.toFixed(3)),
      crest_factor: Number(features.timeDomain.crestFactor.toFixed(3)),
      dominant_freq_hz: Number(features.frequencyDomain.dominantFreq.toFixed(1)),
    };
    const prelim = new TextEncoder().encode(JSON.stringify({ ...base, edge_bytes: 0 })).length;
    base.edge_bytes = prelim;
    base.edge_bytes = new TextEncoder().encode(JSON.stringify(base)).length;
    onPublish(base);
  };

  const filteredMessages = messages.filter((m) =>
    !subFilter.trim() || subFilter === '#'
      ? true
      : m.topic.toLowerCase().includes(subFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Live MQTT Telemetry Bridge
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Streams real serialized JSON payloads generated from every processed vibration window.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onSetNetworkMode(networkMode === 'disconnected' ? 'connected' : 'disconnected')
            }
            className={`w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md border text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              networkMode === 'disconnected'
                ? 'border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399] hover:bg-[#10b981]/25'
                : 'border-[#f43f5e]/50 bg-[#f43f5e]/15 text-[#fda4af] hover:bg-[#f43f5e]/25'
            }`}
          >
            {networkMode === 'disconnected' ? (
              <>
                <Wifi className="h-4 w-4" />
                Restore Network &amp; Flush Queue ({offlineQueue.length})
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4" />
                Simulate Network Disconnect
              </>
            )}
          </button>

          <div className="space-y-3">
            <div>
              <label htmlFor="mq-mode" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                Transport Mode
              </label>
              <select
                id="mq-mode"
                value={mode}
                onChange={(e) =>
                  onUpdateSettings({
                    mode: e.target.value as 'simulated' | 'broker',
                    brokerHost,
                    brokerPort,
                    topic,
                    qos,
                  })
                }
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] text-[#f1f5f9]"
              >
                <option value="simulated">Simulated Local Broker (Live Browser Stream)</option>
                <option value="broker">External Mosquitto Broker (via Python Kit)</option>
              </select>
            </div>

            {mode === 'broker' && (
              <p className="rounded-md border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-2.5 text-[11.5px] text-[#fde68a] leading-relaxed">
                Web browsers cannot open raw TCP port 1883 directly. Clicking Connect tests broker
                configuration and falls back to the clearly labeled simulated transport unless run
                inside the downloadable Python/Docker Paho-MQTT deployment.
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="mq-host" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Broker Address
                </label>
                <input
                  id="mq-host"
                  type="text"
                  value={brokerHost}
                  onChange={(e) =>
                    onUpdateSettings({ mode, brokerHost: e.target.value, brokerPort, topic, qos })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[12.5px] font-mono text-[#f1f5f9]"
                />
              </div>
              <div>
                <label htmlFor="mq-port" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Port
                </label>
                <input
                  id="mq-port"
                  type="number"
                  value={brokerPort}
                  onChange={(e) =>
                    onUpdateSettings({
                      mode,
                      brokerHost,
                      brokerPort: Number(e.target.value) || 1883,
                      topic,
                      qos,
                    })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-2.5 py-2 text-[12.5px] font-mono tabular-nums text-[#f1f5f9]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="mq-topic" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Publish Topic
                </label>
                <input
                  id="mq-topic"
                  type="text"
                  value={topic}
                  onChange={(e) =>
                    onUpdateSettings({ mode, brokerHost, brokerPort, topic: e.target.value, qos })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[12.5px] font-mono text-[#f1f5f9]"
                />
              </div>
              <div>
                <label htmlFor="mq-qos" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  QoS
                </label>
                <select
                  id="mq-qos"
                  value={qos}
                  onChange={(e) =>
                    onUpdateSettings({
                      mode,
                      brokerHost,
                      brokerPort,
                      topic,
                      qos: Number(e.target.value) as 0 | 1 | 2,
                    })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-2.5 py-2 text-[12.5px] font-mono text-[#f1f5f9]"
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {!connected ? (
              <button
                type="button"
                onClick={onConnect}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plug className="h-4 w-4" />
                Connect
              </button>
            ) : (
              <button
                type="button"
                onClick={onDisconnect}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[13px] font-medium hover:border-[#f43f5e]/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Unplug className="h-4 w-4" />
                Disconnect
              </button>
            )}
            <button
              type="button"
              onClick={handlePublishCurrent}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#283052] text-[#f1f5f9] text-[13px] font-semibold hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="h-4 w-4 text-[#38bdf8]" />
              Publish Now
            </button>
          </div>

          <div className="border-t border-[#313b61] pt-3 space-y-1.5 text-[12px] font-mono tabular-nums text-[#9aa6c4]">
            <div className="flex justify-between">
              <span>Network mode</span>
              <span
                className={
                  networkMode === 'connected'
                    ? 'text-[#34d399]'
                    : networkMode === 'limited'
                    ? 'text-[#fbbf24]'
                    : 'text-[#fb7185]'
                }
              >
                {networkMode}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Offline Edge queue</span>
              <span className={offlineQueue.length > 0 ? 'text-[#fbbf24]' : 'text-[#f1f5f9]'}>
                {offlineQueue.length} pending
              </span>
            </div>
            <div className="flex justify-between">
              <span>Live windows streamed</span>
              <span className="text-[#38bdf8]">{liveStats.windowsProcessed}</span>
            </div>
          </div>
        </section>

        <section className="xl:col-span-8 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                Live Subscriber Payload Feed ({filteredMessages.length} packets)
              </h3>
              <p className="text-[12px] text-[#9aa6c4] mt-0.5">
                Actual live JSON payloads produced from processed vibration windows (real byte counts
                and computed features).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={subFilter}
                onChange={(e) => setSubFilter(e.target.value)}
                aria-label="Subscribe topic filter"
                placeholder="Topic filter or #"
                className="w-48 rounded-md border border-[#313b61] bg-[#131728] px-3 py-1.5 text-[12px] font-mono text-[#f1f5f9]"
              />
              <button
                type="button"
                onClick={onClearMessages}
                aria-label="Clear MQTT message log"
                className="p-2 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#9aa6c4] hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {networkMode === 'disconnected' && offlineQueue.length > 0 && (
            <div className="rounded-md border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 text-[12px] text-[#fde68a]">
              Cloud updates paused while network is disconnected. {offlineQueue.length} live
              telemetry packet{offlineQueue.length === 1 ? '' : 's'} queued on the Edge node and
              will flush automatically when reconnected.
            </div>
          )}

          {filteredMessages.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#313b61] bg-[#131728] p-10 text-center text-[13px] text-[#9aa6c4]">
              No MQTT packets match the current filter yet. Start the live stream or click Publish
              Now to inspect real JSON payloads.
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {filteredMessages.slice(0, 25).map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-md border border-[#313b61] bg-[#131728] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono tabular-nums">
                    <span className="text-[#38bdf8]">
                      {msg.direction.toUpperCase()} · {msg.topic} · QoS {msg.qos}
                    </span>
                    <span className="text-[#9aa6c4]">
                      {msg.mode === 'simulated' ? 'SIM' : 'BROKER'} · {msg.bytes} B ·{' '}
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <pre className="text-[11.5px] font-mono text-[#cbd5e1] overflow-x-auto leading-relaxed">
                    {JSON.stringify(msg.payload, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
