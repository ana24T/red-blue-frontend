'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import GameLogo from '../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const RULE_COMBINATIONS = [
  { p1: 'RED', p2: 'RED', p1Points: '+3', p2Points: '+3' },
  { p1: 'RED', p2: 'BLUE', p1Points: '-6', p2Points: '+6' },
  { p1: 'BLUE', p2: 'RED', p1Points: '+6', p2Points: '-6' },
  { p1: 'BLUE', p2: 'BLUE', p1Points: '-3', p2Points: '-3' },
];

export default function Home() {
  const [showRules, setShowRules] = useState(false);
  const [activeSession, setActiveSession] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function checkActiveSession() {
      try {
        const raw = sessionStorage.getItem('redblue_active_session');
        if (!raw) {
          return;
        }

        const parsed = JSON.parse(raw);
        if (!parsed?.guid) {
          sessionStorage.removeItem('redblue_active_session');
          return;
        }

        const response = await fetch(`${API_URL}/api/games/${parsed.guid}`);
        if (!isMounted) {
          return;
        }

        if (!response.ok) {
          sessionStorage.removeItem('redblue_active_session');
          setActiveSession(null);
          return;
        }

        const data = await response.json();
        if (!isMounted) {
          return;
        }

        if (data.status === 'waiting' || data.status === 'in_progress') {
          setActiveSession({
            guid: data.guid,
            code: data.code || parsed.code,
            role: parsed.role,
            name: parsed.name,
            status: data.status,
            currentRound: data.currentRound,
          });
        } else {
          sessionStorage.removeItem('redblue_active_session');
          setActiveSession(null);
        }
      } catch {}
    }

    checkActiveSession();

    return () => {
      isMounted = false;
    };
  }, []);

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

        {activeSession && (
          <div className="p-4 bg-amber-200 border-2 border-black shadow-[4px_4px_0px_0px_#000] text-left space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 bg-black text-amber-300 text-[10px] font-black uppercase tracking-wider">
                Partida activa
              </span>
              <span className="text-[11px] font-mono font-black text-black">
                {activeSession.code}
              </span>
            </div>
            <p className="text-xs font-bold text-black">
              {activeSession.name} —{' '}
              {activeSession.status === 'in_progress'
                ? `Runda ${activeSession.currentRound} / 10`
                : 'In asteptarea adversarului'}
            </p>
            <Link
              href={`/game/${activeSession.guid}`}
              className="block w-full py-2.5 px-4 bg-black text-amber-300 text-center text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#dc2626] hover:bg-amber-300 hover:text-black hover:shadow-[3px_3px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              Revino in joc (Rejoin)
            </Link>
          </div>
        )}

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

          <Link
            href="/leaderboard"
            className="w-full py-3 px-4 bg-emerald-400 text-black font-black uppercase tracking-wider text-sm border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-emerald-300 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] transition-all cursor-pointer"
          >
            Clasament jucatori
          </Link>
        </div>

        {showRules && (
          <div className="text-left bg-slate-100 border-2 border-black p-4 space-y-3 text-xs font-medium text-slate-800 shadow-[4px_4px_0px_0px_#000]">
            <p className="font-black uppercase tracking-wider text-black text-sm">
              Cum se joaca
            </p>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Primul jucator creeaza sesiunea si primeste un cod unic de 9 caractere.</li>
              <li>Al doilea jucator introduce codul sau alege camera din lista activa.</li>
              <li>Partida are 10 runde in care ambii jucatori aleg simultan RED sau BLUE.</li>
              <li>Scorul se actualizeaza dupa fiecare runda in functie de combinatia alegerilor.</li>
            </ol>

            <div className="pt-3 border-t-2 border-black space-y-2">
              <p className="font-black uppercase tracking-wider text-black text-xs">
                Matrice de punctaj (pe runda)
              </p>

              <div className="space-y-1.5">
                {RULE_COMBINATIONS.map((combo) => (
                  <div
                    key={`${combo.p1}_${combo.p2}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border-2 border-black"
                  >
                    <div className="flex items-center gap-1 font-black uppercase text-[11px]">
                      <span
                        className={`px-1.5 py-0.5 text-white border border-black ${
                          combo.p1 === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                        }`}
                      >
                        {combo.p1}
                      </span>
                      <span className="text-black">+</span>
                      <span
                        className={`px-1.5 py-0.5 text-white border border-black ${
                          combo.p2 === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                        }`}
                      >
                        {combo.p2}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-black text-[11px]">
                      <span>
                        P1:{' '}
                        <span
                          className={
                            combo.p1Points.startsWith('+') ? 'text-emerald-700' : 'text-red-700'
                          }
                        >
                          {combo.p1Points}
                        </span>
                      </span>
                      <span className="text-slate-400">|</span>
                      <span>
                        P2:{' '}
                        <span
                          className={
                            combo.p2Points.startsWith('+') ? 'text-emerald-700' : 'text-red-700'
                          }
                        >
                          {combo.p2Points}
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-amber-200 border-2 border-black text-[11px] font-bold text-black">
                In rundele 9 si 10 punctele se dubleaza (x2). La final castiga jucatorii cu scor strict pozitiv (&gt; 0).
              </div>
            </div>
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