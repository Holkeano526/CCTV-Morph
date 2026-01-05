
import React, { useState, useRef } from 'react';
import { AppStatus, CCTVParams } from './types';
import { transformToCCTV } from './services/geminiService';
import MonitorFrame from './components/MonitorFrame';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [params, setParams] = useState<CCTVParams>({
    cameraLabel: 'SEC-MAIN-03',
    timestamp: '1998/03/28 21:38:12',
    location: 'Hallway',
    noiseLevel: 'Medium'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSourceImage(e.target?.result as string);
        setResultImage(null);
        setStatus(AppStatus.IDLE);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerProcessing = async () => {
    if (!sourceImage) return;

    setStatus(AppStatus.LOADING);
    setError(null);

    try {
      const promptDetails = `${params.location} environment with ${params.noiseLevel.toLowerCase()} levels of visual noise`;
      const result = await transformToCCTV(sourceImage, promptDetails, params.timestamp);
      setResultImage(result);
      setStatus(AppStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Transmission failed. Signal lost.');
      setStatus(AppStatus.ERROR);
    }
  };

  const downloadRawResult = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `CCTV_RAW_${params.cameraLabel}_${params.timestamp.replace(/[:/ ]/g, '_')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadVisibleResult = () => {
    if (!resultImage) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Match 16:9 or image aspect ratio
      canvas.width = 1920;
      canvas.height = 1080;

      // 1. Draw Background
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Draw Image (Grayscale + Desaturated look)
      ctx.filter = 'grayscale(100%) contrast(110%) brightness(90%)';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';

      // 3. Scanlines Effect
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      for (let i = 0; i < canvas.height; i += 4) {
        ctx.fillRect(0, i, canvas.width, 2);
      }

      // 4. UI Overlays Styling
      ctx.font = 'bold 40px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';

      // Top Left: REC
      ctx.fillStyle = '#ef4444'; // Red-500
      ctx.beginPath();
      ctx.arc(60, 60, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('REC', 90, 42);

      // Top Right: Camera Label
      ctx.font = '32px "JetBrains Mono", monospace';
      const labelText = params.cameraLabel;
      const labelWidth = ctx.measureText(labelText).width;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(canvas.width - labelWidth - 80, 40, labelWidth + 40, 60);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.strokeRect(canvas.width - labelWidth - 80, 40, labelWidth + 40, 60);
      ctx.fillStyle = '#d4d4d8'; // Zinc-300
      ctx.fillText(labelText, canvas.width - labelWidth - 60, 52);

      // Bottom Left: Timestamp
      const tsText = params.timestamp.toUpperCase();
      const tsWidth = ctx.measureText(tsText).width;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(40, canvas.height - 100, tsWidth + 40, 60);
      ctx.strokeRect(40, canvas.height - 100, tsWidth + 40, 60);
      ctx.fillStyle = '#d4d4d8';
      ctx.fillText(tsText, 60, canvas.height - 88);

      // Bottom Right: System Info
      ctx.font = '24px "JetBrains Mono", monospace';
      ctx.fillStyle = '#71717a'; // Zinc-500
      ctx.textAlign = 'right';
      ctx.fillText('IRIS: AUTO', canvas.width - 60, canvas.height - 120);
      ctx.fillText('FOCUS: LOCK', canvas.width - 60, canvas.height - 90);
      ctx.fillText('GAIN: +12dB', canvas.width - 60, canvas.height - 60);

      // Frame Corners
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 4;
      const cs = 40; // corner size
      const p = 20; // padding
      // TL
      ctx.beginPath(); ctx.moveTo(p, p + cs); ctx.lineTo(p, p); ctx.lineTo(p + cs, p); ctx.stroke();
      // TR
      ctx.beginPath(); ctx.moveTo(canvas.width - p - cs, p); ctx.lineTo(canvas.width - p, p); ctx.lineTo(canvas.width - p, p + cs); ctx.stroke();
      // BL
      ctx.beginPath(); ctx.moveTo(p, canvas.height - p - cs); ctx.lineTo(p, canvas.height - p); ctx.lineTo(p + cs, canvas.height - p); ctx.stroke();
      // BR
      ctx.beginPath(); ctx.moveTo(canvas.width - p - cs, canvas.height - p); ctx.lineTo(canvas.width - p, canvas.height - p); ctx.lineTo(canvas.width - p, canvas.height - p - cs); ctx.stroke();

      // Download
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `CCTV_VISIBLE_${params.cameraLabel}_${params.timestamp.replace(/[:/ ]/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    img.src = resultImage;
  };

  const reset = () => {
    setSourceImage(null);
    setResultImage(null);
    setStatus(AppStatus.IDLE);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-black text-zinc-300 selection:bg-green-900 selection:text-green-100 pb-20">
      {/* Header Bar */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-800 border border-zinc-700 rounded flex items-center justify-center">
              <div className="w-2 h-2 bg-red-600 rounded-full animate-blink"></div>
            </div>
            <h1 className="font-mono text-xl font-bold tracking-tighter text-zinc-100">
              CCTV<span className="text-zinc-500">_MORPH</span> v2.5.0
            </h1>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px] text-zinc-500">
            <div className="hidden md:block">LATENCY: 14ms</div>
            <div className="hidden md:block">SIGNAL: ENCRYPTED</div>
            <div className="px-2 py-0.5 bg-green-900/20 text-green-500 border border-green-800 rounded">LIVE FEED</div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Feed Display */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-2">
            <h2 className="font-mono text-xs uppercase text-zinc-500 tracking-widest px-1">Primary Feed Source</h2>
            {sourceImage ? (
              <div className="relative group overflow-hidden rounded border border-zinc-800 aspect-video bg-zinc-950">
                 <img src={sourceImage} className="w-full h-full object-contain opacity-50 grayscale" alt="Source" />
                 <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded font-mono text-xs border border-zinc-600"
                    >
                      SWAP FEED
                    </button>
                 </div>
                 <div className="absolute top-4 left-4 font-mono text-[10px] bg-black/60 px-2 py-1 text-zinc-400 border border-zinc-800">
                    INPUT_BUFFER_720P
                 </div>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-video bg-zinc-950 border-2 border-dashed border-zinc-800 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-900 transition-colors group"
              >
                <div className="w-16 h-16 border border-zinc-700 rounded-full flex items-center justify-center mb-4 group-hover:border-zinc-500">
                   <svg className="w-8 h-8 text-zinc-600 group-hover:text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                   </svg>
                </div>
                <p className="font-mono text-xs text-zinc-500 tracking-widest">INITIALIZE FEED UPLOAD</p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileUpload}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-mono text-xs uppercase text-zinc-500 tracking-widest px-1">Processed Output</h2>
            <MonitorFrame 
              src={resultImage || sourceImage || 'https://picsum.photos/1280/720?grayscale'} 
              label={params.cameraLabel}
              timestamp={params.timestamp}
              isLoading={status === AppStatus.LOADING}
            />
          </div>
        </div>

        {/* Right Column: Controls */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h3 className="font-mono font-bold text-sm tracking-tight">CONTROL_UNIT_V2</h3>
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div>
                <div className="w-2 h-2 rounded-full bg-zinc-700"></div>
                <div className="w-2 h-2 rounded-full bg-zinc-700"></div>
              </div>
            </div>

            {/* Parameters */}
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="font-mono text-[10px] text-zinc-500 uppercase tracking-tighter">System Label</label>
                <input 
                  type="text" 
                  value={params.cameraLabel}
                  onChange={e => setParams({...params, cameraLabel: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 font-mono text-sm focus:ring-1 focus:ring-green-900 focus:border-green-900 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10px] text-zinc-500 uppercase tracking-tighter">Timestamp Archive</label>
                <input 
                  type="text" 
                  value={params.timestamp}
                  onChange={e => setParams({...params, timestamp: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 font-mono text-sm focus:ring-1 focus:ring-green-900 focus:border-green-900 outline-none"
                  placeholder="YYYY/MM/DD HH:MM:SS"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10px] text-zinc-500 uppercase tracking-tighter">Environment Logic</label>
                <select 
                  value={params.location}
                  onChange={e => setParams({...params, location: e.target.value as any})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 font-mono text-sm focus:ring-1 focus:ring-green-900 focus:border-green-900 outline-none"
                >
                  <option>Hallway</option>
                  <option>Street</option>
                  <option>Store</option>
                  <option>Parking Lot</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10px] text-zinc-500 uppercase tracking-tighter">Signal Interference</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'High'] as const).map(level => (
                    <button
                      key={level}
                      onClick={() => setParams({...params, noiseLevel: level})}
                      className={`py-2 px-1 rounded font-mono text-[10px] border transition-colors ${
                        params.noiseLevel === level 
                          ? 'bg-zinc-800 border-zinc-600 text-zinc-100' 
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      {level.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 space-y-3">
              <button 
                onClick={triggerProcessing}
                disabled={!sourceImage || status === AppStatus.LOADING}
                className={`w-full py-4 rounded font-mono font-bold text-sm transition-all flex items-center justify-center gap-2 group ${
                  !sourceImage || status === AppStatus.LOADING
                  ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                  : 'bg-green-700 hover:bg-green-600 text-white shadow-[0_0_20px_rgba(21,128,61,0.3)]'
                }`}
              >
                {status === AppStatus.LOADING ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    PROCESSING_SIGNAL...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    RUN MORPH SEQUENCE
                  </>
                )}
              </button>

              {resultImage && status === AppStatus.SUCCESS && (
                <div className="space-y-2">
                  <button 
                    onClick={downloadVisibleResult}
                    className="w-full py-3 bg-zinc-100 hover:bg-white text-black rounded font-mono font-bold text-sm transition-all flex flex-col items-center justify-center"
                  >
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      DOWNLOAD FULL ARCHIVE
                    </div>
                    <span className="text-[9px] uppercase opacity-60">With UI Overlays + Filter</span>
                  </button>

                  <button 
                    onClick={downloadRawResult}
                    className="w-full py-2 bg-transparent border border-zinc-700 hover:border-zinc-500 text-zinc-300 rounded font-mono font-bold text-xs transition-all flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    DOWNLOAD RAW SIGNAL
                  </button>
                </div>
              )}

              <button 
                onClick={reset}
                className="w-full py-2 bg-transparent border border-zinc-800 hover:bg-zinc-800 rounded font-mono text-[10px] text-zinc-500 uppercase transition-colors"
              >
                Abort & Clear Buffers
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-900/20 border border-red-900 rounded-md">
                <p className="font-mono text-[10px] text-red-500 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                  CRITICAL_ERROR: {error}
                </p>
              </div>
            )}
          </div>

          <div className="p-6 border border-zinc-800 rounded-lg bg-zinc-950/50">
             <h4 className="font-mono text-[10px] text-zinc-500 mb-2 uppercase">System Log</h4>
             <div className="font-mono text-[9px] space-y-1 text-zinc-600">
               <p>[{new Date().toLocaleTimeString('en-GB')}] SEC_CORE initialization complete.</p>
               <p>[{new Date().toLocaleTimeString('en-GB')}] Kernel v2.5.0 connected.</p>
               <p>[{new Date().toLocaleTimeString('en-GB')}] Target date set: {params.timestamp}.</p>
               {status === AppStatus.SUCCESS && <p className="text-green-700">[{new Date().toLocaleTimeString('en-GB')}] MORPH_SUCCESS: Render parity 98.4%</p>}
               {status === AppStatus.ERROR && <p className="text-red-700">[{new Date().toLocaleTimeString('en-GB')}] SIG_FAULT: Loss of sync detected.</p>}
             </div>
          </div>
        </aside>
      </main>

      {/* Floating Action Button for Mobile */}
      <div className="fixed bottom-6 right-6 lg:hidden z-50 flex flex-col gap-3">
        {resultImage && (
          <button 
            onClick={downloadVisibleResult}
            className="w-14 h-14 bg-zinc-100 rounded-full shadow-2xl flex items-center justify-center text-black"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
        )}
        <button 
          onClick={triggerProcessing}
          disabled={!sourceImage || status === AppStatus.LOADING}
          className="w-14 h-14 bg-green-600 rounded-full shadow-2xl flex items-center justify-center text-white disabled:bg-zinc-800"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </button>
      </div>

      <footer className="mt-12 text-center text-zinc-600 font-mono text-[10px] opacity-40 hover:opacity-100 transition-opacity">
        SYSTEM PROPERTY OF NEXUS SURVEILLANCE DIV // CLASSIFIED // NO UNAUTHORIZED ACCESS
      </footer>
    </div>
  );
};

export default App;
