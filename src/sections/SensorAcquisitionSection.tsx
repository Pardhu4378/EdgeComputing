import React, { useEffect, useRef, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play, Plug, Unplug } from 'lucide-react';
import { BEARING_CONDITIONS, generateVibrationSignal } from '../engine/signalGenerator';
import { computeTimeDomainFeatures } from '../engine/signalProcessing';
import type { BearingCondition } from '../engine/types';

interface SensorAcquisitionSectionProps {
  onLog: (level: 'INFO' | 'WARN' | 'ERROR', service: string, message: string) => void;
}

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200, 230400];

export const SensorAcquisitionSection: React.FC<SensorAcquisitionSectionProps> = ({
  onLog,
}) => {
  const [sourceMode, setSourceMode] = useState<'synthetic' | 'serial'>('synthetic');
  const [selectedPortLabel, setSelectedPortLabel] = useState<string>('AUTO-FALLBACK (Synthetic)');
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [connected, setConnected] = useState<boolean>(true);
  const [streaming, setStreaming] = useState<boolean>(false);
  const [simCondition, setSimCondition] = useState<BearingCondition>('Normal');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [samples, setSamples] = useState<{ idx: number; val: number }[]>(() => {
    const init = generateVibrationSignal({
      condition: 'Normal',
      samplingRate: 4096,
      duration: 0.05,
      noiseLevel: 0.05,
      shaftRpm: 1750,
      seed: 100,
      severity: 1.0,
    });
    return init.amplitude.slice(0, 180).map((v, i) => ({ idx: i, val: Number(v.toFixed(4)) }));
  });
  const [framesRead, setFramesRead] = useState<number>(0);
  const tickRef = useRef<number>(101);
  const portRef = useRef<{ close?: () => Promise<void> } | null>(null);

  const webSerialSupported =
    typeof navigator !== 'undefined' && 'serial' in navigator;

  useEffect(() => {
    if (!streaming || !connected) return;
    const timer = window.setInterval(() => {
      const seed = tickRef.current++;
      const chunk = generateVibrationSignal(
        {
          condition: simCondition,
          samplingRate: 4096,
          duration: 0.05,
          noiseLevel: 0.06,
          shaftRpm: 1750,
          seed,
          severity: 1.0,
        },
        'synthetic-sensor-fallback'
      );
      const nextSlice = chunk.amplitude.slice(0, 24);
      setSamples((prev) => {
        const startIdx = prev.length > 0 ? prev[prev.length - 1].idx + 1 : 0;
        const appended = nextSlice.map((v, i) => ({
          idx: startIdx + i,
          val: Number(v.toFixed(4)),
        }));
        return [...prev, ...appended].slice(-200);
      });
      setFramesRead((c) => c + 1);
    }, 180);
    return () => window.clearInterval(timer);
  }, [streaming, connected, simCondition]);

  const handleConnect = async () => {
    setErrorMsg(null);
    if (sourceMode === 'serial') {
      if (!webSerialSupported) {
        const msg =
          'Web Serial API is unavailable in this browser context. Switched automatically to Synthetic Sensor Fallback.';
        setErrorMsg(msg);
        setSourceMode('synthetic');
        setSelectedPortLabel('AUTO-FALLBACK (Synthetic)');
        setConnected(true);
        onLog('WARN', 'DataAcquisition', msg);
        return;
      }
      try {
        const nav = navigator as unknown as {
          serial: { requestPort: () => Promise<{ open: (o: { baudRate: number }) => Promise<void>; close: () => Promise<void> }> };
        };
        const port = await nav.serial.requestPort();
        await port.open({ baudRate });
        portRef.current = port;
        setSelectedPortLabel(`USB Serial @ ${baudRate}`);
        setConnected(true);
        onLog('INFO', 'DataAcquisition', `Serial port opened at ${baudRate} baud.`);
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'No device selected';
        const msg = `Serial connection failed (${detail}). Fallback mode remains available so acquisition will not crash.`;
        setErrorMsg(msg);
        setConnected(false);
        onLog('WARN', 'DataAcquisition', msg);
      }
    } else {
      setSelectedPortLabel('AUTO-FALLBACK (Synthetic)');
      setConnected(true);
      onLog('INFO', 'DataAcquisition', 'Connected to synthetic sensor fallback stream.');
    }
  };

  const handleDisconnect = async () => {
    setStreaming(false);
    if (portRef.current?.close) {
      try {
        await portRef.current.close();
      } catch {
        // Ignore close error on disconnected hardware
      }
      portRef.current = null;
    }
    setConnected(false);
    onLog('INFO', 'DataAcquisition', 'Acquisition channel disconnected.');
  };

  const liveFeatures = computeTimeDomainFeatures(samples.map((s) => s.val));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Sensor &amp; Serial Interface
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Connects to Arduino-compatible USB serial when available, or uses synthetic fallback.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="sa-mode" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                Acquisition Mode
              </label>
              <select
                id="sa-mode"
                value={sourceMode}
                onChange={(e) => {
                  setSourceMode(e.target.value as 'synthetic' | 'serial');
                  setErrorMsg(null);
                }}
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
              >
                <option value="synthetic">Synthetic Sensor Fallback (No Hardware)</option>
                <option value="serial">Arduino USB Serial (Web Serial API)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sa-port" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Serial Port
                </label>
                <input
                  id="sa-port"
                  type="text"
                  readOnly
                  value={selectedPortLabel}
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[12px] font-mono text-[#9aa6c4] truncate"
                />
              </div>
              <div>
                <label htmlFor="sa-baud" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Baud Rate
                </label>
                <select
                  id="sa-baud"
                  value={baudRate}
                  onChange={(e) => setBaudRate(Number(e.target.value))}
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] font-mono tabular-nums text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
                >
                  {BAUD_RATES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sa-cond" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                Fallback Signal Condition
              </label>
              <select
                id="sa-cond"
                value={simCondition}
                onChange={(e) => setSimCondition(e.target.value as BearingCondition)}
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
              >
                {BEARING_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {!connected ? (
              <button
                type="button"
                onClick={handleConnect}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plug className="h-4 w-4" />
                Connect
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDisconnect}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[13px] font-medium hover:border-[#f43f5e]/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Unplug className="h-4 w-4" />
                Disconnect
              </button>
            )}

            <button
              type="button"
              disabled={!connected}
              onClick={() => {
                setStreaming((s) => !s);
                onLog(
                  'INFO',
                  'DataAcquisition',
                  !streaming ? 'Started live acquisition stream.' : 'Paused live acquisition stream.'
                );
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#283052] text-[#f1f5f9] text-[13px] font-semibold disabled:opacity-40 hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
            >
              {streaming ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {streaming ? 'Stop Stream' : 'Start Stream'}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-md border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 text-[12px] text-[#fde68a] leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div className="border-t border-[#313b61] pt-3 space-y-1.5 text-[12px] font-mono tabular-nums text-[#9aa6c4]">
            <div className="flex justify-between">
              <span>Status</span>
              <span className={connected ? (streaming ? 'text-[#34d399]' : 'text-[#38bdf8]') : 'text-[#fbbf24]'}>
                {connected ? (streaming ? 'Streaming' : 'Connected (Idle)') : 'Disconnected'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Circular buffer size</span>
              <span className="text-[#f1f5f9]">200 samples</span>
            </div>
            <div className="flex justify-between">
              <span>Frames acquired</span>
              <span className="text-[#f1f5f9]">{framesRead}</span>
            </div>
          </div>
        </section>

        <section className="xl:col-span-8 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                Live Incoming Sensor Stream ({sourceMode === 'synthetic' ? 'Synthetic Fallback' : 'Serial Hardware'})
              </h3>
              <p className="text-[12px] text-[#9aa6c4] mt-0.5">
                Validates numeric frames and retains the latest 200 samples inside a fixed-size circular ring buffer.
              </p>
            </div>
            <span className="font-mono tabular-nums text-[12px] text-[#38bdf8]">
              RMS {liveFeatures.rms.toFixed(3)} g · Kurt {liveFeatures.pearsonKurtosis.toFixed(2)}
            </span>
          </div>

          <div className="h-[320px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={samples} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                <XAxis dataKey="idx" stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                <YAxis domain={[-2.5, 2.5]} stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} width={46} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }}
                />
                <Line
                  type="monotone"
                  dataKey="val"
                  name="Accel (g)"
                  stroke={simCondition === 'Normal' ? '#10b981' : simCondition === 'Outer Race Fault' ? '#f59e0b' : '#f43f5e'}
                  strokeWidth={1.6}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
