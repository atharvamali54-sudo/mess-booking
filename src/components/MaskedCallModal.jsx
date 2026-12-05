import React, { useEffect, useRef, useState } from 'react';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  ShieldCheck,
  X,
  Volume2
} from 'lucide-react';

export default function MaskedCallModal({
  isOpen,
  callState, // 'outgoing', 'incoming', 'connected', 'ended', 'error'
  callerTitle,
  orderInfo,
  errorMessage,
  isMuted,
  remoteStream,
  onAccept,
  onReject,
  onEndCall,
  onToggleMute
}) {
  const audioRef = useRef(null);
  const [seconds, setSeconds] = useState(0);

  // Attach remote WebRTC audio stream to <audio> element
  useEffect(() => {
    if (audioRef.current && remoteStream) {
      audioRef.current.srcObject = remoteStream;
      audioRef.current.play().catch(() => {});
    }
  }, [remoteStream]);

  // Live call duration timer
  useEffect(() => {
    if (callState !== 'connected') {
      setSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callState]);

  if (!isOpen) return null;

  const formatTime = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 text-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-700 relative space-y-6 text-center">
        {/* Hidden audio element for live voice */}
        <audio ref={audioRef} autoPlay playsInline />

        {/* Close button when ended or error */}
        {(callState === 'ended' || callState === 'error') && (
          <button
            onClick={onEndCall}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Privacy Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Free Masked Call • नंबर लपवलेला आहे</span>
        </div>

        {/* Avatar & Caller Info */}
        <div className="space-y-2">
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center shadow-lg ${
            callState === 'connected'
              ? 'bg-emerald-600 animate-pulse'
              : callState === 'incoming'
              ? 'bg-orange-600 animate-bounce'
              : 'bg-slate-800 border-2 border-emerald-500'
          }`}>
            <PhoneCall className="w-9 h-9 text-white" />
          </div>

          <h2 className="text-xl font-black tracking-tight">{callerTitle || 'Masked User'}</h2>

          {orderInfo && (
            <p className="text-xs text-slate-300">
              टोकन: <span className="font-bold text-amber-400">{orderInfo.tokenNumber}</span> • ऑर्डर {orderInfo.id}
            </p>
          )}

          {/* Call Status Text */}
          <div className="pt-1">
            {callState === 'outgoing' && (
              <p className="text-sm font-semibold text-amber-300 animate-pulse">
                रिंग वाजत आहे... (Calling via App)
              </p>
            )}
            {callState === 'incoming' && (
              <p className="text-sm font-semibold text-emerald-300 animate-pulse">
                इनकमिंग Masked कॉल येत आहे...
              </p>
            )}
            {callState === 'connected' && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" /> कॉल सुरू आहे (Connected)
                </p>
                <p className="text-2xl font-mono font-black text-white">{formatTime(seconds)}</p>
              </div>
            )}
            {callState === 'error' && (
              <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-xl p-3 mt-2 leading-relaxed">
                {errorMessage || 'समोरचा युझर सध्या ॲपवर ऑनलाइन नाही किंवा मायक्रोफोन परवानगी नाही.'}
              </p>
            )}
            {callState === 'ended' && (
              <p className="text-sm font-semibold text-slate-400">कॉल समाप्त झाला (Call Ended)</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4 pt-2">
          {callState === 'incoming' ? (
            <>
              <button
                onClick={onReject}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
              >
                <PhoneOff className="w-5 h-5" /> कट करा
              </button>
              <button
                onClick={onAccept}
                className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
              >
                <PhoneCall className="w-5 h-5" /> उचला (Accept)
              </button>
            </>
          ) : callState === 'connected' || callState === 'outgoing' ? (
            <>
              <button
                onClick={onToggleMute}
                className={`p-4 rounded-2xl border transition ${
                  isMuted
                    ? 'bg-amber-500 text-slate-900 border-amber-400'
                    : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                onClick={onEndCall}
                className="flex-1 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
              >
                <PhoneOff className="w-5 h-5" /> कॉल कट करा
              </button>
            </>
          ) : (
            <button
              onClick={onEndCall}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition"
            >
              बंद करा (Close)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
