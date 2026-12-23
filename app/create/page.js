'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import GameLogo from '../../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function CreateGamePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setError('Introdu numele tau pentru a crea jocul.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/games`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerName: trimmedName }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Nu s-a putut crea jocul.');
        setIsLoading(false);
        return;
      }

      sessionStorage.setItem(
        `redblue_player_${data.guid}`,
        JSON.stringify({ role: 'player1', name: trimmedName })
      );
      sessionStorage.setItem(
        'redblue_active_session',
        JSON.stringify({
          guid: data.guid,
          code: data.code,
          role: 'player1',
          name: trimmedName,
        })
      );

      router.push(`/game/${data.guid}`);
    } catch {
      setError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setIsLoading(false);
    }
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
            Create New Game
          </h1>
          <p className="text-sm font-medium text-slate-700">
            Vei primi un cod unic de 9 caractere pe care il poti trimite adversarului.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="playerName"
              className="block text-xs font-black uppercase tracking-wider text-black"
            >
              Numele tau (Jucator 1)
            </label>
            <input
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ex: Ana"
              className="w-full px-4 py-3 bg-white border-2 border-black text-black font-semibold focus:outline-none focus:bg-red-50 shadow-[3px_3px_0px_0px_#000]"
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
            className="w-full py-4 px-5 bg-red-600 text-white font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-red-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading ? 'Se creeaza camera...' : 'Creeaza jocul'}
          </button>
        </form>
      </div>
    </main>
  );
}