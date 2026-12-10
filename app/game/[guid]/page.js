'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import GameLogo from '../../../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const STATUS_CONFIG = {
  waiting: {
    label: 'In asteptarea jucatorului 2',
    badgeClass: 'bg-amber-300 text-black',
  },
  in_progress: {
    label: 'In desfasurare',
    badgeClass: 'bg-emerald-400 text-black',
  },
  finished: {
    label: 'Finalizat',
    badgeClass: 'bg-blue-600 text-white',
  },
  abandoned: {
    label: 'Abandonat',
    badgeClass: 'bg-red-600 text-white',
  },
};

const TOTAL_ROUNDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function GameContent() {
  const params = useParams();
  const guid = params?.guid;

  const [game, setGame] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!guid) {
      return;
    }

    let isMounted = true;

    async function fetchGame() {
      try {
        const response = await fetch(`${API_URL}/api/games/${guid}`);
        const data = await response.json();

        if (!isMounted) {
          return;
        }

        const savedPlayer = sessionStorage.getItem(`redblue_player_${guid}`);
        if (savedPlayer) {
          try {
            setCurrentPlayer(JSON.parse(savedPlayer));
          } catch {
            setCurrentPlayer(null);
          }
        }

        if (!response.ok) {
          setError(data.error || 'Jocul nu a fost gasit.');
          setIsLoading(false);
          return;
        }

        setGame(data);
        setError('');
        setIsLoading(false);
      } catch {
        if (isMounted) {
          setError('Nu se poate conecta la server.');
          setIsLoading(false);
        }
      }
    }

    fetchGame();
    const intervalId = setInterval(fetchGame, 3000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [guid]);

  async function handleCopyCode() {
    if (!game?.code) {
      return;
    }

    try {
      await navigator.clipboard.writeText(game.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
        <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 font-black uppercase tracking-wider text-black">
          Se incarca sesiunea de joc...
        </div>
      </main>
    );
  }

  if (error || !game) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
        <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 max-w-md w-full text-center space-y-5">
          <p className="text-red-700 font-black uppercase">{error || 'Jocul nu exista.'}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 py-3 px-5 bg-white text-black text-sm font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>&larr;</span>
            <span>Inapoi la pagina principala</span>
          </Link>
        </div>
      </main>
    );
  }

  const statusInfo = STATUS_CONFIG[game.status] || {
    label: game.status,
    badgeClass: 'bg-slate-200 text-black',
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-6 sm:p-8 max-w-2xl w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>&larr;</span>
            <span>Inapoi</span>
          </Link>

          <div className="flex items-center gap-3">
            <GameLogo compact />
            <h1 className="text-2xl font-black tracking-tight text-black">
              <span className="text-red-600">RED</span> + <span className="text-blue-600">BLUE</span>
            </h1>
          </div>

          <span
            className={`px-3 py-1 text-xs font-black uppercase tracking-wider border-2 border-black shadow-[2px_2px_0px_0px_#000] ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
        </div>

        {game.code && (
          <div className="p-4 bg-slate-100 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-black">
                Cod camera (9 caractere)
              </p>
              <button
                type="button"
                onClick={handleCopyCode}
                className="py-1.5 px-4 bg-black text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#fbbf24] hover:bg-amber-300 hover:text-black hover:shadow-[3px_3px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                {copied ? 'Copiat!' : 'Copiaza codul'}
              </button>
            </div>

            <div className="grid grid-cols-9 gap-1.5 sm:gap-2">
              {game.code.split('').map((char, index) => (
                <div
                  key={index}
                  className="aspect-square flex items-center justify-center bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000] font-mono font-black text-base sm:text-xl text-black select-all"
                >
                  {char}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="border-2 border-black bg-red-50 shadow-[4px_4px_0px_0px_#000]">
            <div className="bg-red-600 text-white px-3 py-2 border-b-2 border-black flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider">Jucator 1</span>
              {currentPlayer?.role === 'player1' && (
                <span className="px-2 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase border border-black">
                  TU
                </span>
              )}
            </div>
            <div className="p-4 space-y-1">
              <p className="text-xl font-black text-black truncate">{game.player1.name}</p>
              <p className="text-sm font-bold text-slate-700">
                Scor: <span className="text-black font-black">{game.player1.score}</span>
              </p>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="w-12 h-12 bg-black text-white border-2 border-black shadow-[3px_3px_0px_0px_#dc2626] flex items-center justify-center font-black text-lg tracking-wider select-none">
              VS
            </div>
          </div>

          <div className="border-2 border-black bg-blue-50 shadow-[4px_4px_0px_0px_#000]">
            <div className="bg-blue-600 text-white px-3 py-2 border-b-2 border-black flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider">Jucator 2</span>
              {currentPlayer?.role === 'player2' && (
                <span className="px-2 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase border border-black">
                  TU
                </span>
              )}
            </div>
            <div className="p-4 space-y-1">
              <p className="text-xl font-black text-black truncate">
                {game.player2?.name || 'Se asteapta...'}
              </p>
              <p className="text-sm font-bold text-slate-700">
                Scor: <span className="text-black font-black">{game.player2?.score ?? 0}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-wider text-black">
              Progres runde
            </p>
            <p className="text-xs font-black uppercase text-slate-700">
              Runda {game.currentRound} / 10
            </p>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {TOTAL_ROUNDS.map((round) => {
              const isPast = round < game.currentRound;
              const isCurrent = round === game.currentRound;

              let boxClass = 'bg-white text-slate-400';
              if (isPast) {
                boxClass = 'bg-black text-white';
              } else if (isCurrent) {
                boxClass = 'bg-amber-300 text-black shadow-[2px_2px_0px_0px_#000]';
              }

              return (
                <div
                  key={round}
                  className={`py-2 text-center text-xs font-black border-2 border-black select-none ${boxClass}`}
                >
                  {round}
                </div>
              );
            })}
          </div>

          <p className="text-sm font-semibold text-slate-700 text-center pt-1">
            {game.status === 'waiting'
              ? 'Trimite codul de mai sus celuilalt jucator pentru a incepe duelul.'
              : 'Ambii jucatori sunt pregatiti. Zona de alegere RED / BLUE va fi activa prin WebSockets.'}
          </p>
        </div>

        <p className="text-[11px] font-mono text-slate-500 text-center break-all">
          ID sesiune: {game.guid}
        </p>
      </div>
    </main>
  );
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 font-black uppercase tracking-wider text-black">
            Se incarca sesiunea de joc...
          </div>
        </main>
      }
    >
      <GameContent />
    </Suspense>
  );
}