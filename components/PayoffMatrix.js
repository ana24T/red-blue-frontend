'use client';

import { useState } from 'react';

const COMBINATIONS = [
  { p1: 'RED', p2: 'RED', baseP1: 3, baseP2: 3, label: 'Cooperare' },
  { p1: 'RED', p2: 'BLUE', baseP1: -6, baseP2: 6, label: 'Avantaj P2' },
  { p1: 'BLUE', p2: 'RED', baseP1: 6, baseP2: -6, label: 'Avantaj P1' },
  { p1: 'BLUE', p2: 'BLUE', baseP1: -3, baseP2: -3, label: 'Blocaj' },
];

function formatValue(val) {
  return val > 0 ? `+${val}` : `${val}`;
}

export default function PayoffMatrix({
  lastRound,
  isDoubleRound,
  player1Name,
  player2Name,
}) {
  const [isOpen, setIsOpen] = useState(true);
  const multiplier = isDoubleRound ? 2 : 1;
  const p1Label = player1Name || 'P1';
  const p2Label = player2Name || 'P2';

  return (
    <div className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000]">
      <div
        className={`bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-2 ${
          isOpen ? 'border-b-2 border-black' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wider">
            Matrice punctaj
          </span>
          {isDoubleRound && (
            <span className="px-2 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase border border-black">
              Activ x2
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="px-2.5 py-0.5 bg-white text-black text-[11px] font-black uppercase border border-black hover:bg-amber-300 transition-colors cursor-pointer"
        >
          {isOpen ? 'Ascunde' : 'Arata'}
        </button>
      </div>

      {isOpen && (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COMBINATIONS.map((combo) => {
              const isHighlighted = Boolean(
                lastRound &&
                  lastRound.player1Choice === combo.p1 &&
                  lastRound.player2Choice === combo.p2
              );

              const p1Points = combo.baseP1 * multiplier;
              const p2Points = combo.baseP2 * multiplier;
              const diffMultiplier =
                isHighlighted && (lastRound.multiplier || 1) !== multiplier;

              return (
                <div
                  key={`${combo.p1}_${combo.p2}`}
                  className={`p-3 border-2 border-black transition-all ${
                    isHighlighted
                      ? 'bg-amber-300 shadow-[3px_3px_0px_0px_#000]'
                      : 'bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase">
                      <span
                        className={`px-2 py-0.5 text-white border border-black ${
                          combo.p1 === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                        }`}
                      >
                        {combo.p1}
                      </span>
                      <span className="text-black">+</span>
                      <span
                        className={`px-2 py-0.5 text-white border border-black ${
                          combo.p2 === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                        }`}
                      >
                        {combo.p2}
                      </span>
                    </div>

                    {isHighlighted ? (
                      <span className="px-2 py-0.5 bg-black text-amber-300 text-[10px] font-black uppercase whitespace-nowrap">
                        Runda #{lastRound.roundNumber}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        {combo.label}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold border-t border-black/20 pt-1.5">
                    <span className="truncate max-w-[48%] text-slate-800">
                      {p1Label}:{' '}
                      <strong
                        className={
                          p1Points > 0 ? 'text-emerald-700 font-black' : 'text-red-700 font-black'
                        }
                      >
                        {formatValue(p1Points)}
                      </strong>
                    </span>
                    <span className="truncate max-w-[48%] text-right text-slate-800">
                      {p2Label}:{' '}
                      <strong
                        className={
                          p2Points > 0 ? 'text-emerald-700 font-black' : 'text-red-700 font-black'
                        }
                      >
                        {formatValue(p2Points)}
                      </strong>
                    </span>
                  </div>

                  {diffMultiplier && (
                    <p className="mt-1.5 text-[10px] font-black uppercase text-black/80 text-center">
                      In runda #{lastRound.roundNumber}:{' '}
                      {formatValue(lastRound.player1Points)} /{' '}
                      {formatValue(lastRound.player2Points)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] font-bold text-slate-600 text-center">
            {isDoubleRound
              ? 'Valorile de mai sus includ multiplicatorul x2 activ in rundele 9 si 10.'
              : 'In rundele 9 si 10 toate punctele din matrice se dubleaza (x2).'}
          </p>
        </div>
      )}
    </div>
  );
}