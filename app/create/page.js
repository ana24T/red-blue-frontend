'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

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

      router.push(`/game/${data.guid}`);
    } catch {
      setError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="bg-white p-8 rounded-2xl shadow-md max-w-md w-full space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">Create New Game</h1>
          <p className="text-sm text-slate-600">
            Vei primi un cod unic de 9 caractere pe care il poti trimite celuilalt jucator.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="playerName" className="block text-sm font-medium text-slate-700">
              Numele tau
            </label>
            <input
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ex: Ana"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {isLoading ? 'Se creeaza jocul...' : 'Creeaza jocul'}
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            Inapoi la pagina principala
          </Link>
        </div>
      </div>
    </main>
  );
}