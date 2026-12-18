'use client';

import { useState } from 'react';
import Link from 'next/link';
import GameLogo from '../components/GameLogo';

export default function Home() {
  const [showRules, setShowRules] = useState(false);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 max-w-md w-full text-center space-y-6">
        <div className="space-y-3">
          <GameLogo />
          <h1 className="text-4xl font-black tracking-tight text-black">
            <span className="text-red-600">RED</span> + <span className="text-blue-600">BLUE</span>
          </h1>
          <p className="text-sm font-medium text-slate-700">
            Joc de strategie in doi. Creeaza o camera noua sau intra cu un cod de 9 caractere.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Link
            href="/create"
            className="w-full py-4 px-5 bg-red-600 text-white font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-red-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] transition-all cursor-pointer"
          >
            Create New Game
          </Link>

          <Link
            href="/join"
            className="w-full py-4 px-5 bg-blue-600 text-white font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-blue-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] transition-all cursor-pointer"
          >
            Join Game Session
          </Link>

          <button
            type="button"
            onClick={() => setShowRules((prev) => !prev)}
            className="w-full py-3 px-4 bg-amber-300 text-black font-black uppercase tracking-wider text-sm border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-amber-400 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] transition-all cursor-pointer"
          >
            {showRules ? 'Inchide regulile' : 'Regulile jocului'}
          </button>
        </div>

        {showRules && (
          <div className="text-left bg-slate-100 border-2 border-black p-4 space-y-2 text-xs font-medium text-slate-800 shadow-[4px_4px_0px_0px_#000]">
            <p className="font-black uppercase tracking-wider text-black text-sm">
              Cum se joaca
            </p>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Primul jucator creeaza sesiunea si primeste un cod unic de 9 caractere.</li>
              <li>Al doilea jucator introduce codul sau alege camera din lista activa.</li>
              <li>Partida are 10 runde in care ambii jucatori aleg simultan RED sau BLUE.</li>
              <li>Scorul se actualizeaza dupa fiecare runda in functie de combinatia alegerilor.</li>
            </ol>
          </div>
        )}

        <div className="border-t-2 border-black pt-4">
          <Link
            href="/games"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-slate-100 text-slate-800 text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-black hover:text-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>Panou Admin (Lista jocuri)</span>
          </Link>
        </div>
      </div>
    </main>
  );
}