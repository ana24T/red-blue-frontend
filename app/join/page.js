'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import GameLogo from '../../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function JoinGameContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCode = searchParams.get('code');

  const [code, setCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [prefilledFromLink, setPrefilledFromLink] = useState(false);
  const [waitingGames, setWaitingGames] = useState([]);
  const [rejoinOptions, setRejoinOptions] = useState([]);
  const [isLoadingGames, setIsLoadingGames] = useState(true);

  useEffect(() => {
    if (urlCode) {
      const cleaned = urlCode.trim().toUpperCase().slice(0, 9);
      if (cleaned.length > 0) {
        setCode(cleaned);
        setPrefilledFromLink(true);
      }
    }
  }, [urlCode]);

  const loadWaitingGames = useCallback(async () => {
    try {
      const [waitingRes, activeRes] = await Promise.all([
        fetch(`${API_URL}/api/games?status=waiting&limit=5`),
        fetch(`${API_URL}/api/games?status=in_progress&limit=10`),
      ]);

      const waitingData = await waitingRes.json();
      if (waitingRes.ok && Array.isArray(waitingData.games)) {
        setWaitingGames(waitingData.games);
      }

      const activeData = await activeRes.json();
      if (activeRes.ok && Array.isArray(activeData.games)) {
        const now = Date.now();
        const disconnected = [];

        activeData.games.forEach((game) => {
          if (
            game.player1?.reconnectDeadline &&
            new Date(game.player1.reconnectDeadline).getTime() > now
          ) {
            disconnected.push({
              key: `${game.guid}_player1`,
              guid: game.guid,
              code: game.code,
              currentRound: game.currentRound,
              playerName: game.player1.name,
              opponentName: game.player2?.name || '',
            });
          }
          if (
            game.player2?.reconnectDeadline &&
            new Date(game.player2.reconnectDeadline).getTime() > now
          ) {
            disconnected.push({
              key: `${game.guid}_player2`,
              guid: game.guid,
              code: game.code,
              currentRound: game.currentRound,
              playerName: game.player2.name,
              opponentName: game.player1?.name || '',
            });
          }
        });

        setRejoinOptions(disconnected);
      }
    } catch {
      setWaitingGames([]);
      setRejoinOptions([]);
    } finally {
      setIsLoadingGames(false);
    }
  }, []);

  useEffect(() => {
    loadWaitingGames();
    const intervalId = setInterval(loadWaitingGames, 5000);
    return () => clearInterval(intervalId);
  }, [loadWaitingGames]);

  async function joinGame(targetCode, targetName) {
    setError('');

    const normalizedCode = targetCode.trim().toUpperCase();
    const trimmedName = targetName.trim();

    if (normalizedCode.length !== 9) {
      setError('Codul jocului trebuie sa contina exact 9 caractere.');
      return;
    }

    if (!trimmedName) {
      setError('Introdu numele tau pentru a intra in joc.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/games/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: normalizedCode,
          playerName: trimmedName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Nu s-a putut intra in joc.');
        setIsLoading(false);
        return;
      }

      const assignedRole = data.role || 'player2';

      sessionStorage.setItem(
        `redblue_player_${data.guid}`,
        JSON.stringify({ role: assignedRole, name: trimmedName })
      );
      sessionStorage.setItem(
        'redblue_active_session',
        JSON.stringify({
          guid: data.guid,
          code: data.code || normalizedCode,
          role: assignedRole,
          name: trimmedName,
        })
      );

      router.push(`/game/${data.guid}`);
    } catch {
      setError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setIsLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await joinGame(code, playerName);
  }

  async function handleQuickRejoin(option) {
    setCode(option.code || '');
    setPlayerName(option.playerName || '');
    setPrefilledFromLink(false);
    await joinGame(option.code || '', option.playerName || '');
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 max-w-md w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>&larr;</span>
            <span>Inapoi</span>
          </Link>
          <GameLogo compact />
        </div>

        <div className="space-y-1 border-b-2 border-black pb-4">
          <h1 className="text-2xl font-black uppercase tracking-tight text-black">
            Join Game Session
          </h1>
          <p className="text-sm font-medium text-slate-700">
            Introdu codul de 9 caractere pentru a intra sau a reveni intr-o partida, ori alege o camera activa.
          </p>
        </div>

        {prefilledFromLink && (
          <div className="p-2.5 bg-amber-300 border-2 border-black text-xs font-black uppercase text-black text-center shadow-[3px_3px_0px_0px_#000]">
            Cod preluat automat din link-ul de invitatie
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="code"
              className="block text-xs font-black uppercase tracking-wider text-black"
            >
              Codul jocului
            </label>
            <input
              id="code"
              type="text"
              maxLength={9}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setPrefilledFromLink(false);
              }}
              placeholder="EX: A1B2C3D4E"
              className="w-full px-4 py-3 bg-white border-2 border-black text-black font-mono font-black tracking-widest uppercase focus:outline-none focus:bg-blue-50 shadow-[3px_3px_0px_0px_#000]"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="playerName"
              className="block text-xs font-black uppercase tracking-wider text-black"
            >
              Numele tau (acelasi nume pentru Rejoin)
            </label>
            <input
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ex: Maria"
              className="w-full px-4 py-3 bg-white border-2 border-black text-black font-semibold focus:outline-none focus:bg-blue-50 shadow-[3px_3px_0px_0px_#000]"
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-100 border-2 border-black text-sm font-bold text-red-800 shadow-[3px_3px_0px_0px_#000]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-5 bg-blue-600 text-white font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-blue-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading ? 'Se cauta camera...' : 'Intra in joc'}
          </button>
        </form>

        {rejoinOptions.length > 0 && (
          <div className="border-t-2 border-black pt-5 space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-black">
              Reconectare rapida (Rejoin)
            </h2>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {rejoinOptions.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickRejoin(item)}
                  className="w-full p-3 bg-amber-100 border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-black text-black uppercase">
                      {item.playerName} (vs {item.opponentName})
                    </p>
                    <p className="text-xs font-mono font-bold text-slate-700 tracking-wider">
                      {item.code} · Runda {item.currentRound} / 10
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-black text-amber-300 text-[11px] font-black uppercase border-2 border-black">
                    Rejoin
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border-t-2 border-black pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-black">
              Jocuri in asteptare
            </h2>
            <button
              type="button"
              onClick={loadWaitingGames}
              className="px-2.5 py-1 bg-slate-100 text-black text-xs font-bold uppercase border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
            >
              Actualizeaza
            </button>
          </div>

          {isLoadingGames ? (
            <p className="text-xs font-medium text-slate-600">Se cauta camere disponibile...</p>
          ) : waitingGames.length === 0 ? (
            <div className="p-3 bg-slate-100 border-2 border-dashed border-black text-xs font-medium text-slate-600 text-center">
              Nu exista jocuri in asteptare momentan.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {waitingGames.map((item) => (
                <button
                  key={item.guid}
                  type="button"
                  onClick={() => {
                    setCode(item.code || '');
                    setPrefilledFromLink(false);
                    setError('');
                  }}
                  className="w-full p-3 bg-slate-50 border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-200 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-black text-black uppercase">
                      {item.player1?.name}
                    </p>
                    <p className="text-xs font-mono font-bold text-slate-700 tracking-wider">
                      {item.code}
                    </p>
                  </div>
                  <span className="px-2 py-1 bg-blue-600 text-white text-[11px] font-black uppercase border-2 border-black">
                    Alege
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function JoinGamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-6">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-8 font-black uppercase tracking-wider text-black">
            Se incarca pagina...
          </div>
        </main>
      }
    >
      <JoinGameContent />
    </Suspense>
  );
}