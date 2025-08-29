import React, { useState, useEffect, useRef } from "react";

const MAX_SPEED = 1000;
const REV_SPEED = 10;
const DECAY_SPEED = 3;
const BRAKE_POWER = 20;

const gears = ["N", 1, 2, 3, 4, 5, 6] as const;
type Gear = typeof gears[number];

const RiderDashboard: React.FC = () => {
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [throttle, setThrottle] = useState(false);
  const [clutch, setClutch] = useState(false);
  const [brake, setBrake] = useState(false);
  const [gear, setGear] = useState<Gear>("N");

  // Sound phase: 'none' | 'startup' | 'idle' | 'throttle'
  const [soundPhase, setSoundPhase] = useState<"none" | "startup" | "idle" | "throttle">("none");

  // Refs to audio elements
  const startupAudioRef = useRef<HTMLAudioElement>(null);
  const idleAudioRef = useRef<HTMLAudioElement>(null);
  const throttleAudioRef = useRef<HTMLAudioElement>(null);

  // Speed logic
  useEffect(() => {
    if (!started) return;

    const interval = setInterval(() => {
      setSpeed((prev) => {
        if (brake) return Math.max(0, prev - BRAKE_POWER);
        if (clutch) return prev;
        if (gear === "N") return Math.max(0, prev - DECAY_SPEED);
        if (throttle) return Math.min(MAX_SPEED, prev + REV_SPEED * Number(gear));
        return Math.max(0, prev - DECAY_SPEED);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [throttle, clutch, brake, gear, started]);

  // Gear shift handlers
  const gearUp = () => {
    setGear((prev) => {
      const idx = gears.indexOf(prev);
      if (idx < gears.length - 1) return gears[idx + 1];
      return prev;
    });
  };
  const gearDown = () => {
    setGear((prev) => {
      const idx = gears.indexOf(prev);
      if (idx > 0) return gears[idx - 1];
      return prev;
    });
  };

  // Needle angle (0-180 degrees)
  const needleAngle = Math.min(180, (speed / MAX_SPEED) * 180);

  // Handle engine start/stop and sound phase
  const startEngine = () => {
    setStarted(true);
    setSoundPhase("startup");
  };

  const stopEngine = () => {
    setStarted(false);
    setSoundPhase("none");
    setSpeed(0);
    setThrottle(false);
    setBrake(false);
    setClutch(false);
    setGear("N");
  };

  // Manage sound phases and audio playback
  useEffect(() => {
    // On engine stop: pause all
    if (!started) {
      startupAudioRef.current?.pause();
      idleAudioRef.current?.pause();
      throttleAudioRef.current?.pause();
      setSoundPhase("none");
      return;
    }

    // On startup phase
    if (soundPhase === "startup") {
      // Play startup sound, then switch to idle
      startupAudioRef.current?.play().catch(() => {});
      idleAudioRef.current?.pause();
      throttleAudioRef.current?.pause();
    }

    if (soundPhase === "idle") {
      idleAudioRef.current!.volume = 0.6;
      idleAudioRef.current?.play().catch(() => {});
      startupAudioRef.current?.pause();
      throttleAudioRef.current?.pause();
    }

    if (soundPhase === "throttle") {
      throttleAudioRef.current!.volume = Math.min(1, speed / MAX_SPEED);
      throttleAudioRef.current?.play().catch(() => {});
      idleAudioRef.current?.pause();
      startupAudioRef.current?.pause();
    }
  }, [soundPhase, speed, started]);

  // When startup sound ends, switch to idle sound automatically
  const onStartupEnded = () => {
    if (started) setSoundPhase("idle");
  };

  // Switch between idle and throttle sound depending on throttle hold
  useEffect(() => {
    if (!started) return;

    if (soundPhase === "startup") return; // wait for startup to finish

    if (throttle) {
      setSoundPhase("throttle");
    } else {
      setSoundPhase("idle");
    }
  }, [throttle, started]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img
          src="/motorHandle.jpg"
          alt="Motorcycle handlebars POV"
          className="w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-black opacity-60" />
      </div>

      <div className="relative z-10 text-center mb-6">
        {started ? (
          <>
            <div className="relative inline-block w-64 h-64">
              <svg viewBox="0 0 200 200" className="w-full h-full">
                <circle cx="100" cy="100" r="90" stroke="#555" strokeWidth="10" fill="none" />
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="20"
                  stroke="lime"
                  strokeWidth="4"
                  style={{
                    transformOrigin: "100px 100px",
                    transform: `rotate(${needleAngle}deg)`,
                    transition: "transform 0.1s linear",
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                <div className="text-[5rem] text-lime-400 drop-shadow-[0_0_20px_lime] tracking-widest">
                  {speed.toFixed(0).padStart(3, "0")}
                  <span className="text-2xl"> km/h</span>
                </div>
                <div className="text-gray-300 uppercase text-lg mt-2">Digital Speedometer</div>
                <div className="mt-4 text-yellow-300 text-2xl font-mono">
                  Gear: <span>{gear}</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-2xl text-gray-400 tracking-wider">🔴 ENGINE OFF</div>
        )}
      </div>

      {!started ? (
        <button
          onClick={startEngine}
          className="relative z-10 mt-8 px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg transition active:scale-95"
        >
          🔑 Start Engine
        </button>
      ) : (
        <button
          onClick={stopEngine}
          className="relative z-10 mt-8 px-8 py-4 bg-gray-600 hover:bg-gray-700 text-white font-bold rounded-xl shadow-lg transition active:scale-95"
        >
          🛑 Stop Engine
        </button>
      )}

      {started && (
        <>
          <div className="relative z-10 flex flex-wrap justify-center gap-6 mt-6">
            <button
              onMouseDown={() => setClutch(true)}
              onMouseUp={() => setClutch(false)}
              onMouseLeave={() => setClutch(false)}
              className="px-6 py-3 bg-blue-400 hover:bg-blue-500 text-black font-bold rounded-lg shadow-lg transition active:scale-95"
            >
              Hold Clutch
            </button>

            <button
              onMouseDown={() => setThrottle(true)}
              onMouseUp={() => setThrottle(false)}
              onMouseLeave={() => setThrottle(false)}
              className="px-6 py-3 bg-lime-500 hover:bg-lime-600 text-black font-bold rounded-lg shadow-lg transition active:scale-95"
            >
              Hold Throttle
            </button>

            <button
              onMouseDown={() => setBrake(true)}
              onMouseUp={() => setBrake(false)}
              onMouseLeave={() => setBrake(false)}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 text-black font-bold rounded-lg shadow-lg transition active:scale-95"
            >
              Hold Brake
            </button>
          </div>

          <div className="relative z-10 flex justify-center gap-4 mt-6">
            <button
              onClick={gearDown}
              className="px-5 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition active:scale-95"
              disabled={gear === "N"}
              title="Shift Gear Down"
            >
              Gear Down
            </button>
            <button
              onClick={gearUp}
              className="px-5 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition active:scale-95"
              disabled={gear === 6}
              title="Shift Gear Up"
            >
              Gear Up
            </button>
          </div>

          <div className="relative z-10 mt-4 text-gray-400 text-sm">
            <p>
              Throttle: {throttle ? "ON" : "OFF"} | Clutch: {clutch ? "ENGAGED" : "RELEASED"} | Brake:{" "}
              {brake ? "ON" : "OFF"} | Gear: {gear}
            </p>
          </div>
        </>
      )}

      {/* Audio elements (hidden) */}
      <audio
        ref={startupAudioRef}
        src="/sound/startup.mp3"
        preload="auto"
        onEnded={onStartupEnded}
      />
      <audio ref={idleAudioRef} src="/sound/idle.mp3" preload="auto" loop />
      <audio ref={throttleAudioRef} src="/sound/throttle.mp3" preload="auto" loop />
    </div>
  );
};

export default RiderDashboard;
