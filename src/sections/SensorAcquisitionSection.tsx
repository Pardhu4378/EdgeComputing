import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play, Radio, Unplug, Usb, Wifi } from 'lucide-react';
import { BEARING_CONDITIONS } from '../engine/signalGenerator';
import { computeTimeDomainFeatures } from '../engine/signalProcessing';
import { conditionColor } from '../engine/format';
import type {
  BearingCondition,
  LiveSourceType,
  PredictedFaultClass,
} from '../engine/types';

interface SensorAcquisitionSectionProps {
  sourceType: LiveSourceType;
  isConnected: boolean;
  isStreaming: boolean;
  baudRate: number;
  wsUrl: string;
  portLabel: string;
  connectionError: string | null;
  packetsReceived: number;
  lastPacketAtMs: number | null;
  demoCondition: BearingCondition;
  ringSamples: number[];
  activeFault: PredictedFaultClass;
  onChangeBaudRate: (baud: number) => void;
  onChangeWsUrl: (url: string) => void;
  onChangeDemoCondition: (cond: BearingCondition) => void;
  onConnectSerial: () => void;
  onConnectWebSocket: (url?: string) => void;
  onEnableDemoFallback: () => void;
  onDisconnect: () => void;
  onToggleStream: () => void;
}

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200, 230400];

export const SensorAcquisitionSection: React.FC<SensorAcquisitionSectionProps> = ({
  sourceType,
  isConnected,
  isStreaming,
  baudRate,
  wsUrl,
  portLabel,
  connectionError,
  packetsReceived,
  lastPacketAtMs,
  demoCondition,
  ringSamples,
  activeFault,
  onChangeBaudRate,
  onChangeWsUrl,
  onChangeDemoCondition,
  onConnectSerial,
  onConnectWebSocket,
  onEnableDemoFallback,
  onDisconnect,
  onToggleStream,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const webSerialSupported =
    typeof navigator !== 'undefined' && 'serial' in navigator;

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);

  const lastPacketAgoMs =
    lastPacketAtMs !== null ? Math.max(0, nowMs - lastPacketAtMs) : null;

  const chartData = ringSamples.map((val, i) => ({
    idx: i,
    val: Number(val.toFixed(4)),
  }));

  const liveFeatures = computeTimeDomainFeatures(ringSamples);
  const cc = conditionColor(activeFault);

  const sourceLabel =
    sourceType === 'serial'
      ? 'Hardware Serial'
      : sourceType === 'websocket'
      ? 'WebSocket'
      : 'Demo Fallback';

  return (
    <div className="space-y-6">
      {/* Live Status Indicator Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-[#313b61] bg-[#222946] p-4">
          <div className="text-[11.5px] font-medium text-[#9aa6c4]">Source</div>
          <div className="mt-1 text-[17px] font-semibold text-[#f1f5f9]">
            {sourceLabel}
          </div>
          <div className="mt-0.5 text-[11px] font-mono text-[#38bdf8] truncate">
            {portLabel}
          </div>
        </div>

        <div className="rounded-lg border border-[#313b61] bg-[#222946] p-4">
          <div className="text-[11.5px] font-medium text-[#9aa6c4]">Connection Status</div>
          <div
            className={`mt-1 text-[17px] font-semibold ${
              isConnected
                ? isStreaming
                  ? 'text-[#34d399]'
                  : 'text-[#38bdf8]'
                : 'text-[#fb7185]'
            }`}
          >
            {isConnected
              ? isStreaming
                ? 'Connected (Live)'
                : 'Connected (Paused)'
              : 'Disconnected'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono text-[#9aa6c4]">
            {sourceType === 'demo' ? 'Synthetic Demo Mode' : 'Real Hardware Stream'}
          </div>
        </div>

        <div className="rounded-lg border border-[#313b61] bg-[#222946] p-4">
          <div className="text-[11.5px] font-medium text-[#9aa6c4]">Packets Received</div>
          <div className="mt-1 text-[20px] font-mono font-bold tabular-nums text-[#f1f5f9]">
            {packetsReceived.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] font-mono text-[#9aa6c4]">
            Ring buffer: {ringSamples.length} / 256 samples
          </div>
        </div>

        <div className="rounded-lg border border-[#313b61] bg-[#222946] p-4">
          <div className="text-[11.5px] font-medium text-[#9aa6c4]">Last Packet Timestamp</div>
          <div className="mt-1 text-[20px] font-mono font-bold tabular-nums text-[#38bdf8]">
            {lastPacketAgoMs !== null ? `${lastPacketAgoMs} ms ago` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono text-[#9aa6c4]">
            {lastPacketAtMs !== null
              ? new Date(lastPacketAtMs).toLocaleTimeString()
              : 'Awaiting packet'}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-5">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Live Hardware &amp; Data Ingestion
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Stream real vibration readings from Arduino/ESP32 USB Serial or a local Python CWRU
              12 kHz WebSocket server.
            </p>
          </div>

          {/* 1. Arduino USB Serial */}
          <div className="rounded-md border border-[#313b61] bg-[#1a1f36] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-[#f1f5f9] flex items-center gap-1.5">
                <Usb className="h-3.5 w-3.5 text-[#38bdf8]" />
                USB Serial (Arduino / ESP32)
              </span>
              <select
                aria-label="Serial baud rate"
                value={baudRate}
                onChange={(e) => onChangeBaudRate(Number(e.target.value))}
                className="rounded border border-[#313b61] bg-[#131728] px-2 py-1 text-[11.5px] font-mono tabular-nums text-[#f1f5f9]"
              >
                {BAUD_RATES.map((b) => (
                  <option key={b} value={b}>
                    {b} baud
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={onConnectSerial}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Usb className="h-4 w-4" />
              Connect Arduino (USB Serial)
            </button>
            <p className="text-[11px] text-[#8d9ab8] leading-snug">
              {webSerialSupported
                ? 'Reads newline-separated float acceleration values at 115200 baud via Web Serial API.'
                : 'Requires Chrome or Edge over HTTPS/localhost for direct COM port access.'}
            </p>
          </div>

          {/* 2. Python WebSocket */}
          <div className="rounded-md border border-[#313b61] bg-[#1a1f36] p-3.5 space-y-3">
            <div className="text-[12.5px] font-semibold text-[#f1f5f9] flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-[#34d399]" />
              Python WebSocket (CWRU 12 kHz)
            </div>
            <input
              type="text"
              aria-label="Python WebSocket URL"
              value={wsUrl}
              onChange={(e) => onChangeWsUrl(e.target.value)}
              placeholder="ws://localhost:8765"
              className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[12.5px] font-mono text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onConnectWebSocket(wsUrl)}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399] text-[13px] font-semibold hover:bg-[#10b981]/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Wifi className="h-4 w-4" />
              Connect Python WebSocket
            </button>
            <p className="text-[11px] text-[#8d9ab8] leading-snug">
              Accepts JSON float arrays (<code>[0.12, ...]</code>),{' '}
              <code>{`{ samples, fs }`}</code>, or newline floats from your local script.
            </p>
          </div>

          {/* 3. Demo Simulation Fallback Toggle */}
          <div className="rounded-md border border-[#313b61] bg-[#1a1f36] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-[#f1f5f9] flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-[#fbbf24]" />
                Demo Simulation Fallback
              </span>
              <button
                type="button"
                onClick={onEnableDemoFallback}
                className={`px-2.5 py-1 rounded text-[11.5px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  sourceType === 'demo' && isConnected
                    ? 'border-[#f59e0b]/60 bg-[#f59e0b]/20 text-[#fde68a]'
                    : 'border-[#313b61] bg-[#131728] text-[#cbd5e1] hover:border-[#f59e0b]/60'
                }`}
              >
                {sourceType === 'demo' && isConnected ? 'Active' : 'Use Fallback'}
              </button>
            </div>
            <div>
              <label htmlFor="sa-cond" className="block text-[11.5px] text-[#9aa6c4] mb-1">
                Fallback Signal Condition
              </label>
              <select
                id="sa-cond"
                value={demoCondition}
                onChange={(e) => onChangeDemoCondition(e.target.value as BearingCondition)}
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-1.5 text-[12.5px] text-[#f1f5f9]"
              >
                {BEARING_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Stream Controls */}
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={!isConnected}
              onClick={onToggleStream}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md border border-[#313b61] bg-[#283052] text-[#f1f5f9] text-[13px] font-semibold disabled:opacity-40 hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isStreaming ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isStreaming ? 'Pause Stream' : 'Start Stream'}
            </button>
            <button
              type="button"
              disabled={!isConnected}
              onClick={onDisconnect}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[13px] font-medium disabled:opacity-40 hover:border-[#f43f5e]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Unplug className="h-4 w-4" />
              Disconnect
            </button>
          </div>

          {connectionError && (
            <div className="rounded-md border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 text-[12px] text-[#fde68a] leading-relaxed">
              {connectionError}
            </div>
          )}
        </section>

        <section className="xl:col-span-8 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                Live 256-Sample Ring Buffer ({sourceLabel})
              </h3>
              <p className="text-[12px] text-[#9aa6c4] mt-0.5">
                Continuously updated from incoming frames across tabs without interrupting active
                serial or WebSocket streams.
              </p>
            </div>
            <span className={`font-mono tabular-nums text-[12px] font-semibold ${cc.text}`}>
              {activeFault} · RMS {liveFeatures.rms.toFixed(3)} g · Var {liveFeatures.variance.toFixed(4)}
            </span>
          </div>

          <div className="h-[340px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                <XAxis
                  dataKey="idx"
                  type="number"
                  domain={[0, Math.max(1, ringSamples.length - 1)]}
                  tickCount={7}
                  stroke="#8d9ab8"
                  tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  stroke="#8d9ab8"
                  tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  width={48}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161a2e',
                    borderColor: '#313b61',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="val"
                  name="Accel (g)"
                  stroke={cc.hex}
                  strokeWidth={1.6}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
            {[
              ['RMS', `${liveFeatures.rms.toFixed(4)} g`],
              ['Variance', `${liveFeatures.variance.toFixed(5)} g²`],
              ['Peak |x|', `${liveFeatures.peakAbs.toFixed(4)} g`],
              ['Kurtosis (Pearson)', liveFeatures.pearsonKurtosis.toFixed(3)],
            ].map(([label, val]) => (
              <div key={label} className="rounded-md bg-[#131728] border border-[#313b61] p-3">
                <div className="text-[11px] text-[#9aa6c4]">{label}</div>
                <div className="mt-0.5 font-mono tabular-nums text-[15px] font-semibold text-[#f1f5f9]">
                  {val}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
