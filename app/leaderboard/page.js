'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import GameLogo from '../../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const PODIUM_STYLES = [
  {
    badge: 'bg-amber-300 text-black',
    card: 'bg-amber-50',
    label: '#1 LOCUL 1',
  },
  {
    badge: 'bg-slate-300 text-black',
    card: 'bg-slate-50',
    label: '#2 LOCUL 2',
  },
  {
    badge: 'bg-orange-300 text-black',
    card: 'bg-orange-50',
    label: '#3 LOCUL 3',
  },
];

function formatPoints(points) {
  if (points > 0) {
    return `+${points}`;
  }
  return `${points}`;
}

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [totalCompletedGames, setTotalCompletedGames] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/games/leaderboard?limit=25`, {
        signal,
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Nu s-a putut incarca clasamentul.');
        setLeaderboard([]);
        setIsLoading(false);
        return;
      }

      setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
      setTotalCompletedGames(data.totalCompletedGames ?? 0);
      setIsLoading(false);
    } catch (err) {
      if (err?.name === 'AbortError') {
        return;
      }
      setError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setLeaderboard([]);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchLeaderboard(controller.signal);
    return () => controller.abort();
  }, [fetchLeaderboard]);

  const topThree = leaderboard.slice(0, 3);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-3 sm:p-6">
      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-4 sm:p-8 max-w-4xl w-full space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b-2 border-black pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>&larr;</span>
            <span>Inapoi</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <GameLogo compact />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-black leading-none">
                <span className="text-red-600">TOP</span>{' '}
                <span className="text-blue-600">JUCATORI</span>
              </h1>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                Clasament general
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchLeaderboard()}
            disabled={isLoading}
            className="w-full sm:w-auto px-3 py-1.5 bg-slate-100 text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all cursor-pointer"
          >
            Actualizeaza
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-slate-100 border-2 border-black shadow-[3px_3px_0px_0px_#000] text-center">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              Meciuri incheiate
            </p>
            <p className="text-xl sm:text-2xl font-black text-black">
              {totalCompletedGames}
            </p>
          </div>
          <div className="p-3 bg-slate-100 border-2 border-black shadow-[3px_3px_0px_0px_#000] text-center">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              Jucatori in clasament
            </p>
            <p className="text-xl sm:text-2xl font-black text-black">
              {leaderboard.length}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-100 border-2 border-black text-sm font-bold text-red-800 shadow-[3px_3px_0px_0px_#000]">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="p-8 bg-slate-50 border-2 border-black text-center font-black uppercase tracking-wider text-black">
            Se incarca clasamentul...
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="p-8 bg-slate-50 border-2 border-dashed border-black text-center space-y-4">
            <p className="text-sm font-black uppercase text-slate-700">
              Nu exista inca meciuri finalizate pentru clasament.
            </p>
            <Link
              href="/create"
              className="inline-block px-5 py-2.5 bg-red-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              Creeaza primul meci
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topThree.map((player, index) => {
                const style = PODIUM_STYLES[index];
                return (
                  <div
                    key={player.name}
                    className={`p-4 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-2 ${style.card}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-black uppercase border-2 border-black ${style.badge}`}
                      >
                        {style.label}
                      </span>
                      <span className="text-[11px] font-black uppercase text-slate-600">
                        {player.winRate}% castig
                      </span>
                    </div>

                    <p className="text-lg font-black text-black truncate">
                      {player.name}
                    </p>

                    <div className="pt-2 border-t border-black/20 flex items-center justify-between text-xs font-black">
                      <span className="text-emerald-700">
                        {player.wins} {player.wins === 1 ? 'victorie' : 'victorii'}
                      </span>
                      <span
                        className={
                          player.totalScore > 0
                            ? 'text-emerald-700'
                            : player.totalScore < 0
                              ? 'text-red-700'
                              : 'text-black'
                        }
                      >
                        {formatPoints(player.totalScore)} pct
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000] overflow-hidden">
              <div className="bg-black text-white px-3 sm:px-4 py-2 text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Clasament complet</span>
                <span>Criteriu: Victorii / Scor total</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-slate-100 border-b-2 border-black font-black uppercase text-black">
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black">#</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black">Jucator</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center">Meciuri</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center">Victorii</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center">Rata</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black text-right">Scor total</th>
                      <th className="py-2.5 px-2.5 sm:px-3 border-r border-black text-right">Medie</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right">Record</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((player, index) => (
                      <tr
                        key={player.name}
                        className="border-b border-slate-300 font-bold hover:bg-slate-50"
                      >
                        <td className="py-2.5 px-2.5 sm:px-3 border-r border-black font-black">
                          #{index + 1}
                        </td>
                        <td className="py-2.5 px-2.5 sm:px-3 border-r border-black font-black text-black">
                          {player.name}
                        </td>
                        <td className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center">
                          {player.gamesPlayed}
                        </td>
                        <td className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center text-emerald-700 font-black">
                          {player.wins}
                        </td>
                        <td className="py-2.5 px-2.5 sm:px-3 border-r border-black text-center">
                          {player.winRate}%
                        </td>
                        <td
                          className={`py-2.5 px-2.5 sm:px-3 border-r border-black text-right font-black ${
                            player.totalScore > 0
                              ? 'text-emerald-700'
                              : player.totalScore < 0
                                ? 'text-red-700'
                                : 'text-black'
                          }`}
                        >
                          {formatPoints(player.totalScore)}
                        </td>
                        <td
                          className={`py-2.5 px-2.5 sm:px-3 border-r border-black text-right ${
                            player.avgScore > 0
                              ? 'text-emerald-700'
                              : player.avgScore < 0
                                ? 'text-red-700'
                                : 'text-black'
                          }`}
                        >
                          {formatPoints(player.avgScore)}
                        </td>
                        <td
                          className={`py-2.5 px-2.5 sm:px-3 text-right font-black ${
                            player.bestScore > 0
                              ? 'text-emerald-700'
                              : player.bestScore < 0
                                ? 'text-red-700'
                                : 'text-black'
                          }`}
                        >
                          {formatPoints(player.bestScore)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}