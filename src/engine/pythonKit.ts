import JSZip from 'jszip';

const FILES: Record<string, string> = {
  'requirements.txt': `streamlit>=1.38.0
numpy>=1.26.0
scipy>=1.13.0
pandas>=2.2.0
plotly>=5.22.0
scikit-learn>=1.5.0
paho-mqtt>=2.1.0
pyserial>=3.5
psutil>=6.0.0
pytest>=8.2.0
`,
  '.env.example': `MQTT_BROKER_HOST=localhost
MQTT_BROKER_PORT=1883
MQTT_TOPIC=factory/motor01/bearing/features
MQTT_MODE=simulated
SERIAL_BAUDRATE=115200
DEFAULT_SAMPLING_RATE=12000
LOG_LEVEL=INFO
`,
  '.gitignore': `__pycache__/
*.py[cod]
.venv/
venv/
.env
logs/*.log
data/generated/*.csv
data/results/*
.pytest_cache/
`,
  'mosquitto/mosquitto.conf': `listener 1883
allow_anonymous true
persistence true
persistence_location /mosquitto/data/
log_dest file /mosquitto/log/mosquitto.log
`,
  'Dockerfile': `FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN mkdir -p data/generated data/results logs

EXPOSE 8501
HEALTHCHECK CMD curl --fail http://localhost:8501/_stcore/health || exit 1

ENTRYPOINT ["streamlit", "run", "app.py", "--server.port=8501", "--server.address=0.0.0.0"]
`,
  'docker-compose.yml': `services:
  mosquitto:
    image: eclipse-mosquitto:2
    container_name: pdm-mosquitto
    ports:
      - "1883:1883"
    volumes:
      - ./mosquitto/mosquitto.conf:/mosquitto/config/mosquitto.conf:ro
      - mosquitto_data:/mosquitto/data
      - mosquitto_log:/mosquitto/log
    restart: unless-stopped

  edge-dashboard:
    build: .
    container_name: pdm-edge-dashboard
    depends_on:
      - mosquitto
    ports:
      - "8501:8501"
    environment:
      - MQTT_BROKER_HOST=mosquitto
      - MQTT_BROKER_PORT=1883
      - MQTT_MODE=broker
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped

volumes:
  mosquitto_data:
  mosquitto_log:
`,
  'config/settings.py': `"""Central configuration for the Review-1 Edge Predictive Maintenance prototype."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_GENERATED_DIR = BASE_DIR / "data" / "generated"
DATA_RESULTS_DIR = BASE_DIR / "data" / "results"
LOGS_DIR = BASE_DIR / "logs"

for _d in (DATA_GENERATED_DIR, DATA_RESULTS_DIR, LOGS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

MQTT_BROKER_HOST = os.getenv("MQTT_BROKER_HOST", "localhost")
MQTT_BROKER_PORT = int(os.getenv("MQTT_BROKER_PORT", "1883"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "factory/motor01/bearing/features")
DEFAULT_SAMPLING_RATE = int(os.getenv("DEFAULT_SAMPLING_RATE", "12000"))
DEFAULT_DURATION = 0.25
DEFAULT_NOISE_LEVEL = 0.06
DEFAULT_SHAFT_RPM = 1750
BEARING_CONDITIONS = ["Normal", "Inner Race Fault", "Outer Race Fault"]
`,
  'src/__init__.py': `"""Modular services for edge-based bearing vibration predictive maintenance."""
`,
  'src/logger.py': `"""Application logging service with rotating file handler."""
import logging
from logging.handlers import RotatingFileHandler
from config.settings import LOGS_DIR


def get_logger(name: str = "pdm_edge") -> logging.Logger:
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger
    logger.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s | %(levelname)s | %(name)s | %(message)s")

    fh = RotatingFileHandler(LOGS_DIR / "application.log", maxBytes=1_000_000, backupCount=3)
    fh.setFormatter(fmt)
    logger.addHandler(fh)

    sh = logging.StreamHandler()
    sh.setFormatter(fmt)
    logger.addHandler(sh)
    return logger
`,
  'src/signal_generator.py': `"""Reproducible synthetic vibration signal generator inspired by CWRU bearing geometry."""
from dataclasses import dataclass
import numpy as np


@dataclass
class GeneratedSignal:
    time: np.ndarray
    amplitude: np.ndarray
    condition: str
    sampling_rate: int
    duration: float
    noise_level: float
    shaft_rpm: float
    seed: int
    fr: float
    bpfi: float
    bpfo: float


def compute_characteristic_freqs(shaft_rpm: float) -> tuple[float, float, float]:
    """SKF 6205-2RS inspired drive-end geometry ratios."""
    fr = max(1.0, shaft_rpm / 60.0)
    return fr, 5.4152 * fr, 3.5848 * fr


def generate_vibration_signal(
    condition: str = "Normal",
    sampling_rate: int = 12000,
    duration: float = 0.25,
    noise_level: float = 0.06,
    shaft_rpm: float = 1750.0,
    seed: int = 42,
    severity: float = 1.0,
) -> GeneratedSignal:
    rng = np.random.default_rng(seed)
    n = max(128, int(round(sampling_rate * duration)))
    t = np.arange(n, dtype=np.float64) / sampling_rate
    fr, bpfi, bpfo = compute_characteristic_freqs(shaft_rpm)
    phase = rng.uniform(0, 2 * np.pi)

    x = (
        0.16 * np.sin(2 * np.pi * fr * t + phase)
        + 0.07 * np.sin(2 * np.pi * 2 * fr * t + 0.4)
        + 0.03 * np.sin(2 * np.pi * 3 * fr * t + 1.1)
    )

    if condition == "Inner Race Fault":
        period = 1.0 / bpfi
        local_phase = np.mod(t + 0.1 * period, period)
        mod = 0.62 + 0.38 * np.cos(2 * np.pi * fr * t)
        res = min(sampling_rate * 0.36, 2850.0)
        x += severity * 1.95 * mod * np.exp(-420.0 * local_phase) * np.sin(2 * np.pi * res * local_phase)
        x += severity * 0.24 * np.sin(2 * np.pi * bpfi * t) * mod
    elif condition == "Outer Race Fault":
        period = 1.0 / bpfo
        local_phase = np.mod(t + 0.25 * period, period)
        res = min(sampling_rate * 0.31, 2150.0)
        x += severity * 1.25 * np.exp(-310.0 * local_phase) * np.sin(2 * np.pi * res * local_phase)
        x += severity * 0.38 * np.sin(2 * np.pi * bpfo * t)
        x += severity * 0.18 * np.sin(2 * np.pi * 2 * bpfo * t)

    noise_amp = max(0.015, noise_level * 0.9) if condition == "Normal" else noise_level
    x += rng.normal(0.0, noise_amp, size=n)

    return GeneratedSignal(
        time=t,
        amplitude=x,
        condition=condition,
        sampling_rate=sampling_rate,
        duration=duration,
        noise_level=noise_level,
        shaft_rpm=shaft_rpm,
        seed=seed,
        fr=fr,
        bpfi=bpfi,
        bpfo=bpfo,
    )
`,
  'src/signal_processing.py': `"""Time-domain and frequency-domain vibration signal processing."""
import numpy as np
from scipy.signal import butter, filtfilt
from scipy.stats import kurtosis


def apply_bandpass_filter(
    samples: np.ndarray, sampling_rate: int, low_hz: float = 500.0, high_hz: float = 3800.0
) -> np.ndarray:
    nyq = sampling_rate * 0.5
    low = max(1e-3, min(0.95, low_hz / nyq))
    high = max(low + 0.01, min(0.98, high_hz / nyq))
    b, a = butter(4, [low, high], btype="band")
    return filtfilt(b, a, samples)


def extract_features(samples: np.ndarray, sampling_rate: int) -> dict:
    x = np.asarray(samples, dtype=np.float64)
    rms = float(np.sqrt(np.mean(x ** 2)))
    peak = float(np.max(np.abs(x)))
    kurt_pearson = float(kurtosis(x, fisher=False, bias=False))
    kurt_excess = float(kurt_pearson - 3.0)
    crest_factor = float(peak / rms) if rms > 1e-12 else 0.0

    # Hann-windowed single-sided FFT
    n = len(x)
    w = np.hanning(n)
    yf = np.fft.rfft((x - np.mean(x)) * w)
    xf = np.fft.rfftfreq(n, d=1.0 / sampling_rate)
    mag = np.abs(yf) * (2.0 / np.sum(w))

    dom_idx = int(np.argmax(mag[1:]) + 1) if len(mag) > 1 else 0
    dom_freq = float(xf[dom_idx])
    mag_sum = float(np.sum(mag))
    centroid = float(np.sum(xf * mag) / mag_sum) if mag_sum > 1e-12 else 0.0
    total_e = float(np.sum(mag ** 2))
    res_mask = (xf >= 1200.0) & (xf <= 4000.0)
    res_ratio = float(np.sum(mag[res_mask] ** 2) / total_e) if total_e > 1e-12 else 0.0

    return {
        "rms": rms,
        "peak_abs": peak,
        "kurtosis_pearson": kurt_pearson,
        "kurtosis_excess": kurt_excess,
        "crest_factor": crest_factor,
        "dominant_freq_hz": dom_freq,
        "spectral_centroid_hz": centroid,
        "resonance_band_ratio": res_ratio,
        "fft_freqs": xf,
        "fft_mags": mag,
    }
`,
  'src/fault_detection.py': `"""Transparent Gaussian Naive Bayes and rule-based bearing fault classifiers."""
import numpy as np
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.naive_bayes import GaussianNB
from src.signal_generator import generate_vibration_signal
from src.signal_processing import extract_features

CLASSES = ["Normal", "Inner Race Fault", "Outer Race Fault"]
FEATURE_KEYS = ["rms", "kurtosis_pearson", "crest_factor", "spectral_centroid_hz", "resonance_band_ratio"]


def _vec(feats: dict) -> list[float]:
    return [float(feats[k]) for k in FEATURE_KEYS]


def build_independent_batch(samples_per_class: int, sampling_rate: int, base_seed: int):
    rng = np.random.default_rng(base_seed)
    X, y = [], []
    for c_idx, label in enumerate(CLASSES):
        for i in range(samples_per_class):
            sig = generate_vibration_signal(
                condition=label,
                sampling_rate=sampling_rate,
                duration=0.2,
                noise_level=float(rng.uniform(0.04, 0.13)),
                shaft_rpm=float(rng.uniform(1650.0, 1890.0)),
                seed=int(rng.integers(1, 1_000_000)) + c_idx * 10000 + i,
                severity=float(rng.uniform(0.78, 1.22)),
            )
            X.append(_vec(extract_features(sig.amplitude, sampling_rate)))
            y.append(label)
    return np.asarray(X, dtype=np.float64), np.asarray(y)


def train_and_evaluate(sampling_rate: int = 12000, seed: int = 777):
    X_train, y_train = build_independent_batch(25, sampling_rate, seed + 101)
    X_test, y_test = build_independent_batch(30, sampling_rate, seed + 909)
    clf = GaussianNB()
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)
    p, r, f1, _ = precision_recall_fscore_support(y_test, preds, labels=CLASSES, average="macro", zero_division=0)
    cm = confusion_matrix(y_test, preds, labels=CLASSES)
    return clf, {
        "accuracy": float(accuracy_score(y_test, preds)),
        "macro_precision": float(p),
        "macro_recall": float(r),
        "macro_f1": float(f1),
        "confusion_matrix": cm.tolist(),
    }


def predict_condition(clf: GaussianNB, feats: dict) -> dict:
    x = np.asarray([_vec(feats)], dtype=np.float64)
    label = str(clf.predict(x)[0])
    probs = clf.predict_proba(x)[0]
    return {
        "predicted": label,
        "probabilities": {str(c): float(p) for c, p in zip(clf.classes_, probs)},
    }
`,
  'src/sensor_acquisition.py': `"""Optional Arduino serial acquisition with automatic synthetic fallback."""
from typing import Optional
import numpy as np
from src.signal_generator import generate_vibration_signal

try:
    import serial
    import serial.tools.list_ports
    SERIAL_AVAILABLE = True
except ImportError:
    SERIAL_AVAILABLE = False


def list_serial_ports() -> list[str]:
    if not SERIAL_AVAILABLE:
        return []
    return [p.device for p in serial.tools.list_ports.comports()]


class SensorAcquisitionService:
    def __init__(self, baud_rate: int = 115200):
        self.baud_rate = baud_rate
        self.conn: Optional[object] = None
        self.mode = "synthetic"

    def connect(self, port: Optional[str] = None) -> tuple[bool, str]:
        if not port or not SERIAL_AVAILABLE:
            self.mode = "synthetic"
            return True, "Using synthetic sensor fallback mode."
        try:
            self.conn = serial.Serial(port, self.baud_rate, timeout=1.0)
            self.mode = "serial"
            return True, f"Connected to {port} @ {self.baud_rate}"
        except Exception as exc:
            self.conn = None
            self.mode = "synthetic"
            return False, f"Serial error ({exc}); switched to synthetic fallback."

    def read_window(self, n_samples: int = 512, condition: str = "Normal", seed: int = 42) -> np.ndarray:
        if self.mode == "serial" and self.conn is not None:
            values = []
            try:
                for _ in range(n_samples):
                    line = self.conn.readline().decode("utf-8", errors="ignore").strip()
                    if line:
                        values.append(float(line))
                if len(values) >= 64:
                    return np.asarray(values, dtype=np.float64)
            except Exception:
                self.mode = "synthetic"
        sig = generate_vibration_signal(condition=condition, sampling_rate=4096, duration=n_samples / 4096, seed=seed)
        return sig.amplitude
`,
  'src/mqtt_service.py': `"""MQTT publisher/subscriber with automatic simulated fallback."""
import json
import time
from collections import deque
from typing import Deque

try:
    import paho.mqtt.client as mqtt
    MQTT_AVAILABLE = True
except ImportError:
    MQTT_AVAILABLE = False


class MqttBridgeService:
    def __init__(self, host: str = "localhost", port: int = 1883, topic: str = "factory/motor01/bearing/features"):
        self.host = host
        self.port = port
        self.topic = topic
        self.mode = "simulated"
        self.connected = False
        self.client = None
        self.messages: Deque[dict] = deque(maxlen=100)

    def connect(self, use_real_broker: bool = False) -> tuple[bool, str]:
        if use_real_broker and MQTT_AVAILABLE:
            try:
                self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
                self.client.connect(self.host, self.port, keepalive=30)
                self.client.loop_start()
                self.mode = "broker"
                self.connected = True
                return True, f"Connected to MQTT broker {self.host}:{self.port}"
            except Exception as exc:
                self.client = None
                self.mode = "simulated"
                self.connected = True
                return False, f"Broker unreachable ({exc}). Running in simulated MQTT mode."
        self.mode = "simulated"
        self.connected = True
        return True, "Simulated MQTT broker active."

    def publish(self, payload: dict, qos: int = 0) -> dict:
        serialized = json.dumps(payload)
        record = {
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "topic": self.topic,
            "mode": self.mode,
            "qos": qos,
            "bytes": len(serialized.encode("utf-8")),
            "payload": payload,
        }
        if self.mode == "broker" and self.client is not None:
            self.client.publish(self.topic, serialized, qos=qos)
        self.messages.appendleft(record)
        return record
`,
  'src/benchmark.py': `"""Edge vs Simulated Cloud benchmark and bandwidth analysis."""
import json
import time
import numpy as np
from src.fault_detection import predict_condition
from src.signal_generator import generate_vibration_signal
from src.signal_processing import extract_features


def compute_bandwidth(
    sampling_rate_hz: int = 20000,
    bit_depth: int = 16,
    channels: int = 1,
    records_per_sec: int = 10,
    payload_bytes: int = 285,
    overhead_bytes: int = 68,
) -> dict:
    raw_bps = sampling_rate_hz * bit_depth * channels
    raw_Bps = raw_bps / 8.0
    proc_Bps = records_per_sec * (payload_bytes + overhead_bytes)
    savings_pct = ((raw_Bps - proc_Bps) / raw_Bps) * 100.0 if raw_Bps > 0 else 0.0
    return {
        "raw_bps": raw_bps,
        "raw_Bps": raw_Bps,
        "raw_KBs": raw_Bps / 1024.0,
        "raw_MB_per_hour": (raw_Bps * 3600.0) / (1024.0 ** 2),
        "processed_bps": proc_Bps * 8,
        "processed_Bps": proc_Bps,
        "processed_KBs": proc_Bps / 1024.0,
        "processed_MB_per_hour": (proc_Bps * 3600.0) / (1024.0 ** 2),
        "savings_percent": savings_pct,
    }


def run_benchmark(
    clf,
    condition: str = "Inner Race Fault",
    repetitions: int = 30,
    one_way_latency_ms: float = 65.0,
    jitter_ms: float = 12.0,
    cloud_delay_ms: float = 14.0,
    seed: int = 42,
) -> dict:
    rng = np.random.default_rng(seed)
    sig = generate_vibration_signal(condition=condition, seed=seed)
    edge_ms, cloud_e2e_ms, rtt_ms = [], [], []
    last_bytes = 285

    for _ in range(max(5, repetitions)):
        t0 = time.perf_counter()
        feats = extract_features(sig.amplitude, sig.sampling_rate)
        pred = predict_condition(clf, feats)
        edge_ms.append((time.perf_counter() - t0) * 1000.0)
        payload = json.dumps({
            "cond": pred["predicted"],
            "rms": round(feats["rms"], 4),
            "kurt_p": round(feats["kurtosis_pearson"], 3),
            "cf": round(feats["crest_factor"], 3),
            "f_dom": round(feats["dominant_freq_hz"], 1),
        })
        last_bytes = len(payload.encode("utf-8"))
        one_way = max(2.0, float(rng.normal(one_way_latency_ms, jitter_ms)))
        rtt = 2.0 * one_way
        rtt_ms.append(rtt)
        cloud_e2e_ms.append(rtt + cloud_delay_ms)

    return {
        "edge_ms": edge_ms,
        "cloud_e2e_ms": cloud_e2e_ms,
        "rtt_ms": rtt_ms,
        "edge_mean_ms": float(np.mean(edge_ms)),
        "edge_median_ms": float(np.median(edge_ms)),
        "edge_std_ms": float(np.std(edge_ms, ddof=1)),
        "cloud_mean_ms": float(np.mean(cloud_e2e_ms)),
        "bandwidth": compute_bandwidth(payload_bytes=last_bytes),
    }
`,
  'src/resource_monitor.py': `"""System CPU and memory resource monitoring via psutil."""
import psutil


def get_resource_snapshot() -> dict:
    proc = psutil.Process()
    return {
        "cpu_percent": float(psutil.cpu_percent(interval=0.05)),
        "process_memory_mb": float(proc.memory_info().rss / (1024.0 ** 2)),
        "system_memory_percent": float(psutil.virtual_memory().percent),
    }
`,
  'src/data_manager.py': `"""CSV and JSON export helpers for generated datasets and experiment summaries."""
import json
import pandas as pd
from config.settings import DATA_RESULTS_DIR


def save_csv(df: pd.DataFrame, filename: str) -> str:
    path = DATA_RESULTS_DIR / filename
    df.to_csv(path, index=False)
    return str(path)


def save_json(payload: dict, filename: str) -> str:
    path = DATA_RESULTS_DIR / filename
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    return str(path)
`,
  'app.py': `"""Industrial Edge Intelligence | Predictive Maintenance (Streamlit Dashboard)."""
import json
import pandas as pd
import plotly.graph_objects as go
import streamlit as st
from config.settings import BEARING_CONDITIONS, MQTT_BROKER_HOST, MQTT_BROKER_PORT, MQTT_TOPIC
from src.benchmark import run_benchmark
from src.fault_detection import predict_condition, train_and_evaluate
from src.mqtt_service import MqttBridgeService
from src.resource_monitor import get_resource_snapshot
from src.sensor_acquisition import SensorAcquisitionService
from src.signal_generator import generate_vibration_signal
from src.signal_processing import apply_bandpass_filter, extract_features

st.set_page_config(page_title="Industrial Edge Intelligence | Predictive Maintenance", layout="wide")
st.markdown(
    """
    <style>
      .stApp { background-color: #1a1f36; color: #e8edf5; }
      section[data-testid="stSidebar"] { background-color: #161a2e; }
    </style>
    """,
    unsafe_allow_html=True,
)

if "clf" not in st.session_state:
    st.session_state.clf, st.session_state.eval = train_and_evaluate()
if "mqtt" not in st.session_state:
    st.session_state.mqtt = MqttBridgeService(MQTT_BROKER_HOST, MQTT_BROKER_PORT, MQTT_TOPIC)
if "sensor" not in st.session_state:
    st.session_state.sensor = SensorAcquisitionService()
if "signal" not in st.session_state:
    st.session_state.signal = generate_vibration_signal("Normal")

st.title("INDUSTRIAL EDGE INTELLIGENCE | PREDICTIVE MAINTENANCE")
st.caption("Real-Time Bearing Health Monitoring and Edge-Cloud Performance Analysis")

section = st.sidebar.radio(
    "Dashboard Section",
    ["OVERVIEW", "DATASET EXPLORER", "SIGNAL PROCESSING", "SENSOR ACQUISITION", "MQTT BRIDGE", "EDGE VS CLOUD BENCHMARKS", "EXPORT RESULTS"],
)

sig = st.session_state.signal
feats = extract_features(sig.amplitude, sig.sampling_rate)
pred = predict_condition(st.session_state.clf, feats)
res = get_resource_snapshot()

if section == "OVERVIEW":
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Bearing Condition", pred["predicted"])
    c2.metric("RMS (g)", f"{feats['rms']:.4f}")
    c3.metric("Pearson Kurtosis", f"{feats['kurtosis_pearson']:.3f}")
    c4.metric("Crest Factor", f"{feats['crest_factor']:.3f}")
    c5, c6, c7, c8 = st.columns(4)
    c5.metric("Dominant Freq", f"{feats['dominant_freq_hz']:.1f} Hz")
    c6.metric("CPU Utilization", f"{res['cpu_percent']:.1f}%")
    c7.metric("Memory", f"{res['process_memory_mb']:.1f} MB")
    c8.metric("MQTT Status", st.session_state.mqtt.mode.upper())
elif section == "DATASET EXPLORER":
    cond = st.selectbox("Bearing Condition", BEARING_CONDITIONS)
    fs = st.selectbox("Sampling Frequency (Hz)", [4096, 8000, 12000, 20000], index=2)
    dur = st.slider("Duration (s)", 0.1, 0.6, 0.25, 0.05)
    noise = st.slider("Noise Std Dev (g)", 0.01, 0.35, 0.06, 0.01)
    seed = st.number_input("Seed", 0, 999999, 42)
    if st.button("Generate Dataset"):
        st.session_state.signal = generate_vibration_signal(cond, fs, dur, noise, seed=int(seed))
        sig = st.session_state.signal
    fig = go.Figure(go.Scatter(x=sig.time * 1000, y=sig.amplitude, line=dict(color="#38bdf8", width=1.2)))
    fig.update_layout(template="plotly_dark", paper_bgcolor="#1a1f36", plot_bgcolor="#131728", xaxis_title="Time (ms)", yaxis_title="Acceleration (g)")
    st.plotly_chart(fig, use_container_width=True)
elif section == "SIGNAL PROCESSING":
    filt = st.checkbox("Enable Bandpass Filter (500–3800 Hz)")
    y = apply_bandpass_filter(sig.amplitude, sig.sampling_rate) if filt else sig.amplitude
    f = extract_features(y, sig.sampling_rate)
    fig = go.Figure(go.Scatter(x=f["fft_freqs"], y=f["fft_mags"], fill="tozeroy", line=dict(color="#38bdf8")))
    fig.update_layout(template="plotly_dark", paper_bgcolor="#1a1f36", plot_bgcolor="#131728", xaxis_title="Frequency (Hz)", yaxis_title="Magnitude")
    st.plotly_chart(fig, use_container_width=True)
    st.json({k: v for k, v in f.items() if not k.startswith("fft_")})
    st.write("Holdout Evaluation:", st.session_state.eval)
elif section == "SENSOR ACQUISITION":
    cond = st.selectbox("Fallback Condition", BEARING_CONDITIONS)
    if st.button("Acquire Window"):
        win = st.session_state.sensor.read_window(condition=cond)
        fig = go.Figure(go.Scatter(y=win, line=dict(color="#10b981")))
        fig.update_layout(template="plotly_dark", paper_bgcolor="#1a1f36", plot_bgcolor="#131728")
        st.plotly_chart(fig, use_container_width=True)
elif section == "MQTT BRIDGE":
    use_real = st.checkbox("Attempt real Mosquitto broker")
    if st.button("Connect MQTT"):
        ok, msg = st.session_state.mqtt.connect(use_real)
        st.info(msg)
    if st.button("Publish Latest Features"):
        rec = st.session_state.mqtt.publish({"condition": pred["predicted"], "rms": feats["rms"], "kurtosis_p": feats["kurtosis_pearson"], "cf": feats["crest_factor"]})
        st.json(rec)
elif section == "EDGE VS CLOUD BENCHMARKS":
    lat = st.slider("One-Way Simulated Latency (ms)", 5, 250, 65)
    reps = st.slider("Repetitions", 10, 60, 30)
    if st.button("Run Benchmark"):
        bm = run_benchmark(st.session_state.clf, sig.condition, reps, lat)
        st.session_state.bm = bm
        st.metric("Edge Mean (ms)", f"{bm['edge_mean_ms']:.2f}")
        st.metric("Cloud E2E Mean (sim ms)", f"{bm['cloud_mean_ms']:.2f}")
        st.metric("Bandwidth Savings", f"{bm['bandwidth']['savings_percent']:.2f}%")
elif section == "EXPORT RESULTS":
    df = pd.DataFrame({"time_s": sig.time, "amplitude_g": sig.amplitude})
    st.download_button("Download Signal CSV", df.to_csv(index=False), "vibration_signal.csv", "text/csv")
    st.download_button("Download Evaluation JSON", json.dumps(st.session_state.eval, indent=2), "evaluation.json", "application/json")
`,
  'tests/test_signal_generator.py': `from src.signal_generator import generate_vibration_signal

def test_reproducible_seed():
    a = generate_vibration_signal("Inner Race Fault", seed=123)
    b = generate_vibration_signal("Inner Race Fault", seed=123)
    assert (a.amplitude == b.amplitude).all()
`,
  'tests/test_signal_processing.py': `import numpy as np
from src.signal_processing import extract_features

def test_fft_recovers_frequency():
    fs = 4096
    t = np.arange(1024) / fs
    x = np.sin(2 * np.pi * 256 * t)
    f = extract_features(x, fs)
    assert abs(f["dominant_freq_hz"] - 256.0) <= 4.0
`,
  'tests/test_fault_detection.py': `from src.fault_detection import train_and_evaluate

def test_holdout_accuracy():
    _, metrics = train_and_evaluate(seed=505)
    assert metrics["accuracy"] >= 0.85
`,
  'tests/test_benchmark.py': `from src.benchmark import compute_bandwidth

def test_bandwidth_calculation():
    bw = compute_bandwidth(20000, 16, 1, 10, 280, 68)
    assert bw["raw_bps"] == 320000
    assert bw["savings_percent"] > 90.0
`,
  'README.md': `# Edge-Based Intelligent Predictive Maintenance System (Review 1 Prototype)

## Windows PowerShell Quick Start
\`\`\`powershell
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
pytest -v
streamlit run app.py
\`\`\`

## Docker Compose Deployment (with Eclipse Mosquitto)
\`\`\`powershell
docker compose up --build -d
docker compose ps
\`\`\`

Visit http://localhost:8501 for the Streamlit dashboard.
`,
};

export async function buildPythonProjectZip(): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder('edge_predictive_maintenance');
  if (!root) throw new Error('Unable to initialize ZIP archive.');
  for (const [path, content] of Object.entries(FILES)) {
    root.file(path, content);
  }
  return zip.generateAsync({ type: 'blob' });
}
