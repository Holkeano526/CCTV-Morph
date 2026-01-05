
import React from 'react';

interface MonitorFrameProps {
  src: string;
  label?: string;
  timestamp?: string;
  isLoading?: boolean;
}

const MonitorFrame: React.FC<MonitorFrameProps> = ({ src, label = "CAM 01", timestamp, isLoading }) => {
  const currentTimestamp = timestamp || new Date().toISOString().replace('T', ' ').split('.')[0];

  return (
    <div className="relative group w-full aspect-video bg-black border-4 border-zinc-800 rounded-sm overflow-hidden shadow-2xl scanlines">
      {isLoading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-10">
          <div className="w-12 h-12 border-4 border-zinc-700 border-t-green-500 rounded-full animate-spin mb-4"></div>
          <p className="font-mono text-xs tracking-widest text-zinc-500">ENCRYPTING STREAM...</p>
        </div>
      ) : (
        <img 
          src={src} 
          alt="Surveillance Feed" 
          className="w-full h-full object-cover opacity-80 mix-blend-screen grayscale"
        />
      )}

      {/* CCTV UI Overlays */}
      <div className="absolute inset-0 pointer-events-none p-4 font-mono text-sm">
        {/* Top Left: REC Status */}
        <div className="flex items-center gap-2 text-red-500">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-blink shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
          <span className="font-bold tracking-tighter">REC</span>
        </div>

        {/* Top Right: Camera Label */}
        <div className="absolute top-4 right-4 text-zinc-300">
          <span className="bg-black/50 px-2 py-1 border border-zinc-700">{label}</span>
        </div>

        {/* Bottom Left: Timestamp */}
        <div className="absolute bottom-4 left-4 text-zinc-300">
           <span className="bg-black/50 px-2 py-1 border border-zinc-700 uppercase">{currentTimestamp}</span>
        </div>

        {/* Bottom Right: Zoom/Control Info */}
        <div className="absolute bottom-4 right-4 text-zinc-400 text-[10px] flex flex-col items-end">
          <span>IRIS: AUTO</span>
          <span>FOCUS: LOCK</span>
          <span>GAIN: +12dB</span>
        </div>

        {/* Corners (Frame Markers) */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-zinc-500"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-zinc-500"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-zinc-500"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-zinc-500"></div>
      </div>

      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-radial-vignette pointer-events-none opacity-40"></div>
    </div>
  );
};

export default MonitorFrame;
