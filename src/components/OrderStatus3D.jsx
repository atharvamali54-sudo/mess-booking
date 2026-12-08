import React from 'react';
import { CheckCircle2, ChefHat, Bike, Store, PackageCheck } from 'lucide-react';

export default function OrderStatus3D({ status, mode }) {
  const isPickup = mode === 'pickup';

  const steps = [
    { key: 'Pending', label: 'ऑर्डर मिळाली', icon: CheckCircle2, emoji: '📝' },
    { key: 'Preparing', label: 'किचनमध्ये तयार', icon: ChefHat, emoji: '🍳' },
    {
      key: 'Ready',
      label: isPickup ? 'मेसवर तयार' : 'डिलिव्हरीवर',
      icon: isPickup ? Store : Bike,
      emoji: isPickup ? '🍱' : '🛵'
    },
    { key: 'Delivered', label: 'पूर्ण (Done)', icon: PackageCheck, emoji: '✅' }
  ];

  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === status)
  );

  return (
    <div className="perspective-stage bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 rounded-xl p-3 border border-slate-700 text-white shadow-inner">
      <div className="grid grid-cols-4 gap-1.5 items-stretch">
        {steps.map((step, idx) => {
          const isDone = idx < currentIdx;
          const isActive = idx === currentIdx;
          const Icon = step.icon;

          return (
            <div
              key={step.key}
              className={`rounded-lg p-2 flex flex-col items-center justify-center text-center transition-all duration-500 ${
                isActive
                  ? 'card-3d-active bg-gradient-to-br from-orange-500 to-amber-500 text-white border border-amber-300 scale-105 z-10'
                  : isDone
                  ? 'bg-emerald-600/30 border border-emerald-500/40 text-emerald-200'
                  : 'bg-slate-800/70 border border-slate-700/60 text-slate-400 opacity-70'
              }`}
            >
              <div className={`text-base mb-0.5 ${isActive && step.key === 'Ready' && !isPickup ? 'scooter-3d' : ''}`}>
                {isActive ? step.emoji : <Icon className="w-4 h-4 mx-auto" />}
              </div>
              <div className="text-[10px] font-extrabold leading-tight">{step.label}</div>
              {isActive && (
                <span className="mt-1 px-1.5 py-0.2 rounded-full bg-white/25 text-[8px] font-black uppercase tracking-wider animate-pulse">
                  Live
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
