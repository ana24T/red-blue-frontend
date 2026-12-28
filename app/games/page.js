'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import GameLogo from '../../components/GameLogo';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const ADMIN_PIN = '0000';

const STATUS_TABS = [
  { value: '', label: 'Toate' },
  { value: 'waiting', label: 'In asteptare' },
  { value: 'in_progress', label: 'In desfasurare' },
  { value: 'finished', label: 'Finalizate' },
  { value: 'abandoned', label: 'Abandonate' },
];

const STATUS_CONFIG = {
  waiting: {
    label: 'In asteptare',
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

const PAGE_SIZE_OPTIONS = [5, 10, 20];

function formatPoints(points) {
  if (points > 0) {
    return `+${points}`;
  }
  return `${points}`;
}

function formatDate(dateString) {
  if (!dateString) {
    return '-';
  }
  try {
    return new Date(dateString).toLocaleString('ro-RO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function getVisiblePages(currentPage, totalPages) {
  const pages = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);

  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  return pages;
}

export default function GamesListPage() {
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [games, setGames] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [gameToDelete, setGameToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const lockSession = useCallback(() => {
    setIsAdminUnlocked(false);
    setGames([]);
    setPinInput('');
    setPinError('');
    setGameToDelete(null);
    setIsDeleting(false);
    setDeleteError('');
    try {
      sessionStorage.removeItem('redblue_admin_unlocked');
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.removeItem('redblue_admin_unlocked');
    } catch {}

    function handlePageShow(event) {
      if (event.persisted) {
        lockSession();
      }
    }

    function handlePageHide() {
      lockSession();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        lockSession();
      }
    }

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      lockSession();
    };
  }, [lockSession]);

  const fetchGames = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));

      if (statusFilter) {
        params.set('status', statusFilter);
      }

      if (appliedCode) {
        params.set('code', appliedCode);
      }

      const response = await fetch(`${API_URL}/api/games?${params.toString()}`, {
        signal,
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Nu s-a putut incarca lista de jocuri.');
        setGames([]);
        setIsLoading(false);
        return;
      }

      setGames(Array.isArray(data.games) ? data.games : []);
      setPagination({
        total: data.pagination?.total ?? 0,
        page: data.pagination?.page ?? page,
        limit: data.pagination?.limit ?? limit,
        totalPages: Math.max(1, data.pagination?.totalPages ?? 1),
      });
      setIsLoading(false);
    } catch (err) {
      if (err?.name === 'AbortError') {
        return;
      }
      setError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setGames([]);
      setIsLoading(false);
    }
  }, [page, limit, statusFilter, appliedCode]);

  useEffect(() => {
    if (!isAdminUnlocked) {
      return;
    }

    const controller = new AbortController();
    fetchGames(controller.signal);
    return () => controller.abort();
  }, [isAdminUnlocked, fetchGames]);

  function handlePinSubmit(e) {
    e.preventDefault();
    setPinError('');

    if (pinInput.trim() === ADMIN_PIN) {
      setIsAdminUnlocked(true);
      setPinInput('');
      return;
    }

    setPinError('Cod PIN incorect. Doar administratorul are acces la aceasta pagina.');
    setPinInput('');
  }

  function handleExitAdmin() {
    lockSession();
    window.location.href = '/';
  }

  function handleStatusChange(nextStatus) {
    setStatusFilter(nextStatus);
    setPage(1);
  }

  function handleLimitChange(nextLimit) {
    setLimit(nextLimit);
    setPage(1);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    setCodeInput(cleaned);
    setAppliedCode(cleaned);
    setPage(1);
  }

  function handleResetFilters() {
    setStatusFilter('');
    setCodeInput('');
    setAppliedCode('');
    setPage(1);
  }

  async function handleConfirmDelete() {
    if (!gameToDelete?.guid || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      const response = await fetch(`${API_URL}/api/games/${gameToDelete.guid}`, {
        method: 'DELETE',
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setDeleteError(data.error || 'Nu s-a putut sterge jocul.');
        setIsDeleting(false);
        return;
      }

      const shouldGoPrevPage = games.length === 1 && page > 1;
      setGameToDelete(null);
      setIsDeleting(false);

      if (shouldGoPrevPage) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        fetchGames();
      }
    } catch {
      setDeleteError('Nu se poate conecta la server. Verifica daca backend-ul ruleaza.');
      setIsDeleting(false);
    }
  }

  if (!isAdminUnlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-3 sm:p-6">
        <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-5 sm:p-8 max-w-md w-full space-y-5 sm:space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleExitAdmin}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              <span>&larr;</span>
              <span>Inapoi</span>
            </button>
            <GameLogo compact />
          </div>

          <div className="space-y-2 border-b-2 border-black pb-4">
            <span className="inline-block px-2.5 py-1 bg-red-600 text-white text-[11px] font-black uppercase tracking-wider border-2 border-black">
              Acces restrictionat
            </span>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black">
              Zona Administrator
            </h1>
            <p className="text-sm font-medium text-slate-700">
              Doar administratorul are voie sa acceseze lista completa a sesiunilor de joc. Introdu codul PIN pentru a continua.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} autoComplete="off" className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="adminPin"
                className="block text-xs font-black uppercase tracking-wider text-black"
              >
                Cod PIN Admin
              </label>
              <input
                id="adminPin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPinInput(digitsOnly);
                  if (pinError) {
                    setPinError('');
                  }
                }}
                placeholder="••••"
                autoFocus
                className="w-full px-4 py-3 bg-white border-2 border-black text-black text-center font-mono text-2xl font-black tracking-[0.6em] focus:outline-none focus:bg-amber-50 shadow-[3px_3px_0px_0px_#000]"
              />
            </div>

            {pinError && (
              <div className="p-3 bg-red-100 border-2 border-black text-xs font-bold text-red-800 shadow-[3px_3px_0px_0px_#000]">
                {pinError}
              </div>
            )}

            <button
              type="submit"
              disabled={pinInput.length < 4}
              className="w-full py-3.5 px-5 bg-black text-amber-300 font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#fbbf24] hover:bg-amber-300 hover:text-black hover:shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              Acceseaza panoul Admin
            </button>
          </form>
        </div>
      </main>
    );
  }

  const totalPages = Math.max(1, pagination.totalPages || 1);
  const visiblePages = getVisiblePages(page, totalPages);
  const hasActiveFilters = Boolean(statusFilter || appliedCode);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-3 sm:p-6">
      {gameToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-5 sm:p-6 max-w-md w-full space-y-4">
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 bg-red-600 text-white text-[11px] font-black uppercase tracking-wider border-2 border-black">
                Confirmare stergere
              </span>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black">
                Stergi aceasta sesiune de joc?
              </h2>
              <p className="text-sm font-medium text-slate-700">
                Meciul{' '}
                <span className="font-mono font-black text-black">
                  {gameToDelete.code || gameToDelete.guid}
                </span>{' '}
                ({gameToDelete.player1?.name || '-'} vs{' '}
                {gameToDelete.player2?.name || 'Se asteapta...'}) va fi sters permanent din baza de date.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 bg-red-100 border-2 border-black text-xs font-bold text-red-800">
                {deleteError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setGameToDelete(null);
                  setDeleteError('');
                }}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-slate-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all cursor-pointer"
              >
                Anuleaza
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-red-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all cursor-pointer"
              >
                {isDeleting ? 'Se sterge...' : 'Da, sterge'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-4 sm:p-8 max-w-4xl w-full space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b-2 border-black pb-4">
          <button
            type="button"
            onClick={handleExitAdmin}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <span>&larr;</span>
            <span>Inapoi</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <GameLogo compact />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-black leading-none">
                <span className="text-red-600">ALL</span>{' '}
                <span className="text-blue-600">GAMES</span>
              </h1>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                Mod Administrator
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <Link
              href="/create"
              className="flex-1 sm:flex-none text-center px-3 py-1.5 bg-red-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-500 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              + Joc nou
            </Link>
            <button
              type="button"
              onClick={() => fetchGames()}
              disabled={isLoading}
              className="flex-1 sm:flex-none px-3 py-1.5 bg-slate-100 text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all cursor-pointer"
            >
              Actualizeaza
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 bg-slate-100 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.value;
              return (
                <button
                  key={tab.value || 'all'}
                  type="button"
                  onClick={() => handleStatusChange(tab.value)}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider border-2 border-black transition-all cursor-pointer ${
                    isActive
                      ? 'bg-black text-amber-300 shadow-[2px_2px_0px_0px_#fbbf24]'
                      : 'bg-white text-black shadow-[2px_2px_0px_0px_#000] hover:bg-amber-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-black/20">
            <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2 flex-1">
              <input
                type="text"
                maxLength={9}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Cauta cod (9 caractere)"
                className="flex-1 min-w-[140px] sm:min-w-[190px] px-3 py-2 bg-white border-2 border-black text-black font-mono text-xs font-black tracking-widest uppercase focus:outline-none focus:bg-blue-50 shadow-[2px_2px_0px_0px_#000]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:bg-blue-500 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
              >
                Cauta
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-2 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:bg-red-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                >
                  Reseteaza
                </button>
              )}
            </form>

            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
              <span className="text-xs font-black uppercase text-slate-700">Pe pagina:</span>
              <div className="flex items-center gap-1">
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleLimitChange(size)}
                    className={`w-8 h-8 text-xs font-black border-2 border-black transition-all cursor-pointer ${
                      limit === size
                        ? 'bg-amber-300 text-black'
                        : 'bg-white text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase text-slate-700">
          <span>Total rezultate: {pagination.total}</span>
          <span>
            Pagina {page} din {totalPages}
          </span>
        </div>

        {error && (
          <div className="p-4 bg-red-100 border-2 border-black text-sm font-bold text-red-800 shadow-[3px_3px_0px_0px_#000]">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="p-8 bg-slate-50 border-2 border-black text-center font-black uppercase tracking-wider text-black">
            Se incarca lista meciurilor...
          </div>
        ) : games.length === 0 ? (
          <div className="p-8 bg-slate-50 border-2 border-dashed border-black text-center space-y-3">
            <p className="text-sm font-black uppercase text-slate-700">
              Nu a fost gasit niciun meci pentru filtrele selectate.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-amber-300 text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-400 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                Afiseaza toate meciurile
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {games.map((game) => {
              const statusInfo = STATUS_CONFIG[game.status] || {
                label: game.status,
                badgeClass: 'bg-slate-200 text-black',
              };
              const p1Score = game.player1?.score ?? 0;
              const p2Score = game.player2?.score ?? 0;

              return (
                <div
                  key={game.guid}
                  className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000] p-3 sm:p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/20 pb-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span
                        className={`px-2 sm:px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider border-2 border-black ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                      {game.code && (
                        <span className="px-2 sm:px-2.5 py-0.5 bg-slate-100 text-black font-mono text-xs font-black tracking-wider border-2 border-black">
                          {game.code}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-black text-white text-[11px] font-black uppercase">
                        {game.status === 'finished'
                          ? '10 / 10'
                          : `Runda ${game.currentRound} / 10`}
                      </span>
                    </div>

                    <span className="text-[11px] font-bold text-slate-500">
                      {formatDate(game.createdAt)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] items-center gap-2.5 sm:gap-3">
                    <div className="p-2.5 bg-red-50 border-2 border-black flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase text-red-700">Jucator 1</p>
                        <p className="text-sm font-black text-black truncate">
                          {game.player1?.name || '-'}
                        </p>
                      </div>
                      <span
                        className={`text-lg font-black shrink-0 ${
                          p1Score > 0
                            ? 'text-emerald-700'
                            : p1Score < 0
                              ? 'text-red-700'
                              : 'text-black'
                        }`}
                      >
                        {formatPoints(p1Score)}
                      </span>
                    </div>

                    <div className="hidden md:flex items-center justify-center">
                      <span className="px-2 py-1 bg-black text-white text-xs font-black uppercase">
                        VS
                      </span>
                    </div>

                    <div className="p-2.5 bg-blue-50 border-2 border-black flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase text-blue-700">Jucator 2</p>
                        <p className="text-sm font-black text-black truncate">
                          {game.player2?.name || 'Se asteapta...'}
                        </p>
                      </div>
                      <span
                        className={`text-lg font-black shrink-0 ${
                          p2Score > 0
                            ? 'text-emerald-700'
                            : p2Score < 0
                              ? 'text-red-700'
                              : 'text-black'
                        }`}
                      >
                        {formatPoints(p2Score)}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {game.status === 'waiting' && game.code && (
                        <Link
                          href={`/join?code=${game.code}`}
                          className="flex-1 md:flex-none text-center px-3 py-2 bg-blue-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-blue-500 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                        >
                          Intra
                        </Link>
                      )}
                      <Link
                        href={`/game/${game.guid}`}
                        className="flex-1 md:flex-none text-center px-3 py-2 bg-amber-300 text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-400 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                      >
                        Detalii
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('');
                          setGameToDelete(game);
                        }}
                        className="flex-1 md:flex-none text-center px-3 py-2 bg-white text-red-700 text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-600 hover:text-white hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                      >
                        Sterge
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-t-2 border-black pt-4">
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page <= 1 || isLoading}
            className="px-3 sm:px-4 py-2 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            &larr; Anterior
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {visiblePages.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                disabled={isLoading}
                className={`w-8 h-8 sm:w-9 sm:h-9 text-xs font-black border-2 border-black transition-all cursor-pointer ${
                  pageNumber === page
                    ? 'bg-black text-amber-300 shadow-[2px_2px_0px_0px_#fbbf24]'
                    : 'bg-white text-black shadow-[2px_2px_0px_0px_#000] hover:bg-amber-200'
                }`}
              >
                {pageNumber}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={page >= totalPages || pagination.total === 0 || isLoading}
            className="px-3 sm:px-4 py-2 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            Urmator &rarr;
          </button>
        </div>
      </div>
    </main>
  );
}