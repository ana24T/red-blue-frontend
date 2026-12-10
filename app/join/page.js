'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function JoinGamePage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const normalizedCode = code.trim().toUpperCase();
    const trimmedName = playerName.trim();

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

      sessionStorage.setItem(
        `redblue_player_${data.guid}`,
        JSON.stringify({ role: 'player2', name: trimmedName })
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
          <h1 className="text-2xl font-bold text-slate-900">Join Game Session</h1>
          <p className="text-sm text-slate-600">
            Introdu codul de 9 caractere primit de la primul jucator.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="code" className="block text-sm font-medium text-slate-700">
              Codul jocului
            </label>
            <input
              id="code"
              type="text"
              maxLength={9}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EX: A1B2C3D4E"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-mono tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="playerName" className="block text-sm font-medium text-slate-700">
              Numele tau
            </label>
            <input
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ex: Maria"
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
            className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 transition"
          >
            {isLoading ? 'Se cauta jocul...' : 'Intra in joc'}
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