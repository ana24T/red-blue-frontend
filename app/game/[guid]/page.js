'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const STATUS_LABELS = {
  waiting: 'In asteptarea jucatorului 2',
  in_progress: 'In desfasurare',
  finished: 'Finalizat',
  abandoned: 'Abandonat',
};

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
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-md text-slate-600">
          Se incarca sesiunea de joc...
        </div>
      </main>
    );
  }

  if (error || !game) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-md max-w-md w-full text-center space-y-4">
          <p className="text-red-600 font-medium">{error || 'Jocul nu exista.'}</p>
          <Link
            href="/"
            className="inline-block py-2.5 px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
          >
            Inapoi la pagina principala
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="bg-white p-8 rounded-2xl shadow-md max-w-xl w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              <span className="text-red-600">RED</span> + <span className="text-blue-600">BLUE</span>
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-1">ID: {game.guid}</p>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            {STATUS_LABELS[game.status] || game.status}
          </span>
        </div>

        {game.code && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500 font-medium">
                Cod sesiune
              </p>
              <p className="text-2xl font-mono font-bold tracking-widest text-slate-900">
                {game.code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="py-2 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
            >
              {copied ? 'Copiat!' : 'Copiaza codul'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <p className="text-xs text-slate-500 uppercase font-medium">Jucator 1</p>
            <p className="text-lg font-bold text-slate-900 mt-1">{game.player1.name}</p>
            <p className="text-sm text-slate-600 mt-1">Scor: {game.player1.score}</p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <p className="text-xs text-slate-500 uppercase font-medium">Jucator 2</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {game.player2?.name || 'Se asteapta...'}
            </p>
            <p className="text-sm text-slate-600 mt-1">Scor: {game.player2?.score ?? 0}</p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            Runda curenta: {game.currentRound} / 10
          </p>
          {currentPlayer && (
            <p className="text-xs text-slate-500">
              Esti conectat ca: <span className="font-semibold text-slate-700">{currentPlayer.name}</span>
            </p>
          )}
          <p className="text-sm text-slate-600">
            {game.status === 'waiting'
              ? 'Trimite codul de mai sus celuilalt jucator pentru a incepe partida.'
              : 'Ambii jucatori sunt conectati. Zona de alegere RED / BLUE va fi activa in etapa urmatoare.'}
          </p>
        </div>

        <div className="text-center">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            Inapoi la pagina principala
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
          <div className="bg-white p-8 rounded-2xl shadow-md text-slate-600">
            Se incarca sesiunea de joc...
          </div>
        </main>
      }
    >
      <GameContent />
    </Suspense>
  );
}