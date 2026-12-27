'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import GameLogo from '../../../components/GameLogo';
import ScoreChart from '../../../components/ScoreChart';
import { createGameSocket } from '../../../lib/socket';
import {
  playGameOverSound,
  playRevealSound,
  playSelectSound,
} from '../../../lib/soundEffects';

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

const CONFETTI_PIECES = [
  { left: '4%', delay: '0s', duration: '2.4s', color: 'bg-red-600', width: '10px', height: '16px' },
  { left: '9%', delay: '0.2s', duration: '2.8s', color: 'bg-amber-300', width: '12px', height: '12px' },
  { left: '14%', delay: '0.1s', duration: '2.5s', color: 'bg-blue-600', width: '10px', height: '18px' },
  { left: '19%', delay: '0.35s', duration: '2.7s', color: 'bg-emerald-400', width: '12px', height: '14px' },
  { left: '24%', delay: '0.05s', duration: '2.9s', color: 'bg-red-600', width: '10px', height: '16px' },
  { left: '29%', delay: '0.25s', duration: '2.4s', color: 'bg-blue-600', width: '12px', height: '12px' },
  { left: '34%', delay: '0.15s', duration: '2.6s', color: 'bg-amber-300', width: '10px', height: '16px' },
  { left: '39%', delay: '0.4s', duration: '2.8s', color: 'bg-emerald-400', width: '12px', height: '14px' },
  { left: '44%', delay: '0.08s', duration: '2.5s', color: 'bg-red-600', width: '10px', height: '18px' },
  { left: '49%', delay: '0.3s', duration: '2.7s', color: 'bg-blue-600', width: '12px', height: '12px' },
  { left: '54%', delay: '0.12s', duration: '2.4s', color: 'bg-amber-300', width: '10px', height: '16px' },
  { left: '59%', delay: '0.45s', duration: '2.9s', color: 'bg-emerald-400', width: '12px', height: '14px' },
  { left: '64%', delay: '0.18s', duration: '2.6s', color: 'bg-red-600', width: '10px', height: '16px' },
  { left: '69%', delay: '0.05s', duration: '2.5s', color: 'bg-blue-600', width: '12px', height: '14px' },
  { left: '74%', delay: '0.32s', duration: '2.8s', color: 'bg-amber-300', width: '10px', height: '18px' },
  { left: '79%', delay: '0.14s', duration: '2.4s', color: 'bg-emerald-400', width: '12px', height: '12px' },
  { left: '84%', delay: '0.28s', duration: '2.7s', color: 'bg-red-600', width: '10px', height: '16px' },
  { left: '89%', delay: '0.06s', duration: '2.6s', color: 'bg-blue-600', width: '12px', height: '14px' },
  { left: '94%', delay: '0.22s', duration: '2.9s', color: 'bg-amber-300', width: '10px', height: '16px' },
  { left: '12%', delay: '0.5s', duration: '2.6s', color: 'bg-emerald-400', width: '10px', height: '14px' },
  { left: '36%', delay: '0.55s', duration: '2.5s', color: 'bg-red-600', width: '12px', height: '12px' },
  { left: '62%', delay: '0.48s', duration: '2.7s', color: 'bg-blue-600', width: '10px', height: '16px' },
  { left: '82%', delay: '0.52s', duration: '2.5s', color: 'bg-amber-300', width: '12px', height: '14px' },
];

function formatPoints(points) {
  if (points > 0) {
    return `+${points}`;
  }
  return `${points}`;
}

function formatCountdown(deadline, nowMs) {
  if (!deadline) {
    return null;
  }
  const remainingMs = Math.max(0, new Date(deadline).getTime() - nowMs);
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function computeMatchStats(rounds) {
  const totalPlayed = rounds.length;
  if (totalPlayed === 0) {
    return null;
  }

  let p1Red = 0;
  let p1Blue = 0;
  let p2Red = 0;
  let p2Blue = 0;
  let coopRounds = 0;
  let betrayalRounds = 0;
  let mutualDefectRounds = 0;

  for (const round of rounds) {
    if (round.player1Choice === 'RED') {
      p1Red += 1;
    } else if (round.player1Choice === 'BLUE') {
      p1Blue += 1;
    }

    if (round.player2Choice === 'RED') {
      p2Red += 1;
    } else if (round.player2Choice === 'BLUE') {
      p2Blue += 1;
    }

    if (round.player1Choice === 'RED' && round.player2Choice === 'RED') {
      coopRounds += 1;
    } else if (round.player1Choice === 'BLUE' && round.player2Choice === 'BLUE') {
      mutualDefectRounds += 1;
    } else {
      betrayalRounds += 1;
    }
  }

  return {
    totalPlayed,
    p1Red,
    p1Blue,
    p2Red,
    p2Blue,
    coopRounds,
    betrayalRounds,
    mutualDefectRounds,
    coopRate: Math.round((coopRounds / totalPlayed) * 100),
    p1RedPct: Math.round((p1Red / totalPlayed) * 100),
    p2RedPct: Math.round((p2Red / totalPlayed) * 100),
  };
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.width = '1px';
  textarea.style.height = '1px';
  textarea.style.opacity = '0';
  textarea.style.fontSize = '16px';
  document.body.appendChild(textarea);

  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  textarea.blur();
  document.body.removeChild(textarea);

  if (!copied) {
    window.prompt('Copiaza manual:', text);
  }

  return copied;
}

function GameContent() {
  const params = useParams();
  const router = useRouter();
  const guid = params?.guid;
  const socketRef = useRef(null);
  const prevCompletedCountRef = useRef(null);
  const prevStatusRef = useRef(null);
  const soundEnabledRef = useRef(true);
  const roleRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const confettiTimeoutRef = useRef(null);

  const [game, setGame] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [rematchRequestedBy, setRematchRequestedBy] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    try {
      const savedSound = localStorage.getItem('redblue_sound');
      if (savedSound === 'off') {
        setSoundEnabled(false);
        soundEnabledRef.current = false;
      }
    } catch {}

    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (confettiTimeoutRef.current) {
        clearTimeout(confettiTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const hasActiveDisconnect =
      game?.status === 'in_progress' &&
      Boolean(game.player1?.reconnectDeadline || game.player2?.reconnectDeadline);

    if (!hasActiveDisconnect) {
      return;
    }

    setNowMs(Date.now());
    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(intervalId);
  }, [game?.status, game?.player1?.reconnectDeadline, game?.player2?.reconnectDeadline]);

  function toggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    try {
      localStorage.setItem('redblue_sound', next ? 'on' : 'off');
    } catch {}
  }

  function triggerToast(message) {
    setToastMessage(message);
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2400);
  }

  useEffect(() => {
    if (!guid) {
      return;
    }

    let isMounted = true;
    let hasReceivedSocketState = false;
    prevCompletedCountRef.current = null;
    prevStatusRef.current = null;
    setRematchRequestedBy([]);
    setShowConfetti(false);

    try {
      const savedPlayer = sessionStorage.getItem(`redblue_player_${guid}`);
      if (savedPlayer) {
        const parsed = JSON.parse(savedPlayer);
        setCurrentPlayer(parsed);
        roleRef.current = parsed?.role || null;
      } else {
        setCurrentPlayer(null);
        roleRef.current = null;
      }
    } catch {
      setCurrentPlayer(null);
      roleRef.current = null;
    }

    async function fetchInitialGame() {
      try {
        const response = await fetch(`${API_URL}/api/games/${guid}`);
        const data = await response.json();

        if (!isMounted || hasReceivedSocketState) {
          return;
        }

        if (!response.ok) {
          setError(data.error || 'Jocul nu a fost gasit.');
          setIsLoading(false);
          return;
        }

        const initialCompleted = (data.rounds || []).filter(
          (r) => r.player1Choice && r.player2Choice
        );
        prevCompletedCountRef.current = initialCompleted.length;
        prevStatusRef.current = data.status;

        setGame(data);
        setError('');
        setIsLoading(false);
      } catch {
        if (isMounted && !hasReceivedSocketState) {
          setError('Nu se poate conecta la server.');
          setIsLoading(false);
        }
      }
    }

    fetchInitialGame();

    const socket = createGameSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      if (!isMounted) {
        return;
      }
      setIsConnected(true);
      socket.emit('join_game', { guid, role: roleRef.current });
    });

    socket.on('disconnect', () => {
      if (isMounted) {
        setIsConnected(false);
      }
    });

    socket.on('game_state', (updatedGame) => {
      if (!isMounted) {
        return;
      }

      hasReceivedSocketState = true;

      const completed = (updatedGame.rounds || [])
        .filter((r) => r.player1Choice && r.player2Choice)
        .sort((a, b) => a.roundNumber - b.roundNumber);

      const isNowEnded =
        updatedGame.status === 'finished' || updatedGame.status === 'abandoned';
      const wasEnded =
        prevStatusRef.current === 'finished' || prevStatusRef.current === 'abandoned';
      const didWin =
        roleRef.current === 'player2'
          ? (updatedGame.player2?.score ?? 0) > 0
          : roleRef.current === 'player1'
            ? updatedGame.player1.score > 0
            : updatedGame.player1.score > 0 || (updatedGame.player2?.score ?? 0) > 0;

      if (prevStatusRef.current !== null && isNowEnded && !wasEnded && didWin) {
        setShowConfetti(true);
        if (confettiTimeoutRef.current) {
          clearTimeout(confettiTimeoutRef.current);
        }
        confettiTimeoutRef.current = setTimeout(() => {
          setShowConfetti(false);
        }, 3500);
      }

      if (soundEnabledRef.current) {
        if (prevStatusRef.current !== null && isNowEnded && !wasEnded) {
          const myScore =
            roleRef.current === 'player2'
              ? updatedGame.player2?.score ?? 0
              : updatedGame.player1.score;
          playGameOverSound(myScore > 0);
        } else if (
          prevCompletedCountRef.current !== null &&
          completed.length > prevCompletedCountRef.current
        ) {
          const newest = completed[completed.length - 1];
          const myPoints =
            roleRef.current === 'player2' ? newest.player2Points : newest.player1Points;
          playRevealSound(myPoints);
        }
      }

      prevCompletedCountRef.current = completed.length;
      prevStatusRef.current = updatedGame.status;

      if (updatedGame.status !== 'in_progress') {
        setShowAbandonModal(false);
      }

      setGame(updatedGame);
      setError('');
      setSocketError('');
      setIsLoading(false);
    });

    socket.on('rematch_status', (payload) => {
      if (!isMounted) {
        return;
      }
      setRematchRequestedBy(Array.isArray(payload?.requestedBy) ? payload.requestedBy : []);
    });

    socket.on('rematch_started', (payload) => {
      if (!isMounted || !payload?.newGuid || !roleRef.current) {
        return;
      }

      const myName =
        roleRef.current === 'player1' ? payload.player1Name : payload.player2Name;

      try {
        sessionStorage.setItem(
          `redblue_player_${payload.newGuid}`,
          JSON.stringify({
            role: roleRef.current,
            name: myName,
          })
        );
      } catch {}

      router.push(`/game/${payload.newGuid}`);
    });

    socket.on('game_error', (payload) => {
      if (isMounted && payload?.error) {
        setSocketError(payload.error);
      }
    });

    socket.connect();

    return () => {
      isMounted = false;
      socket.off('connect');
      socket.off('disconnect');
      socket.off('game_state');
      socket.off('rematch_status');
      socket.off('rematch_started');
      socket.off('game_error');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [guid, router]);

  async function handleCopyCode() {
    if (!game?.code) {
      return;
    }

    const copied = await copyTextToClipboard(game.code);
    if (copied) {
      setCopiedCode(true);
      triggerToast('Codul camerei a fost copiat!');
      setTimeout(() => {
        setCopiedCode(false);
      }, 2200);
    } else {
      setCopiedCode(false);
    }
  }

  async function handleCopyLink() {
    if (!game?.code) {
      return;
    }

    const inviteUrl = `${window.location.origin}/join?code=${game.code}`;
    const copied = await copyTextToClipboard(inviteUrl);
    if (copied) {
      setCopiedLink(true);
      triggerToast('Link-ul de invitatie a fost copiat!');
      setTimeout(() => {
        setCopiedLink(false);
      }, 2200);
    } else {
      setCopiedLink(false);
    }
  }

  function handleSelectChoice(choice) {
    if (
      !socketRef.current ||
      !game?.guid ||
      !currentPlayer?.role ||
      !isConnected ||
      game.status !== 'in_progress'
    ) {
      return;
    }

    const activeRound = (game.rounds || []).find(
      (r) => r.roundNumber === game.currentRound
    );
    const alreadySubmitted =
      currentPlayer.role === 'player1'
        ? Boolean(activeRound?.player1Submitted || activeRound?.player1Choice)
        : Boolean(activeRound?.player2Submitted || activeRound?.player2Choice);

    if (alreadySubmitted) {
      return;
    }

    if (soundEnabled) {
      playSelectSound();
    }

    setSocketError('');
    socketRef.current.emit('submit_choice', {
      guid: game.guid,
      role: currentPlayer.role,
      choice,
    });
  }

  function handleConfirmAbandon() {
    if (
      !socketRef.current ||
      !game?.guid ||
      !currentPlayer?.role ||
      !isConnected ||
      game.status !== 'in_progress'
    ) {
      return;
    }

    setSocketError('');
    socketRef.current.emit('abandon_game', {
      guid: game.guid,
      role: currentPlayer.role,
    });
    setShowAbandonModal(false);
  }

  function handleRequestRematch() {
    if (
      !socketRef.current ||
      !game?.guid ||
      !currentPlayer?.role ||
      !isConnected ||
      (game.status !== 'finished' && game.status !== 'abandoned')
    ) {
      return;
    }

    if (rematchRequestedBy.includes(currentPlayer.role)) {
      return;
    }

    setSocketError('');
    socketRef.current.emit('request_rematch', {
      guid: game.guid,
      role: currentPlayer.role,
    });
  }

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-4 sm:p-6">
        <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-6 sm:p-8 font-black uppercase tracking-wider text-black text-center">
          Se incarca sesiunea de joc...
        </div>
      </main>
    );
  }

  if (error || !game) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-4 sm:p-6">
        <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-6 sm:p-8 max-w-md w-full text-center space-y-5">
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

  const completedRounds = (game.rounds || [])
    .filter((r) => r.player1Choice && r.player2Choice)
    .sort((a, b) => a.roundNumber - b.roundNumber);

  const matchStats = computeMatchStats(completedRounds);

  const historyRounds = (game.rounds || [])
    .filter(
      (r) =>
        (r.player1Choice && r.player2Choice) ||
        (game.status === 'abandoned' && (r.player1Points !== 0 || r.player2Points !== 0))
    )
    .sort((a, b) => a.roundNumber - b.roundNumber);

  const lastCompletedRound =
    completedRounds.length > 0 ? completedRounds[completedRounds.length - 1] : null;

  const currentRoundData =
    (game.rounds || []).find((r) => r.roundNumber === game.currentRound) || null;

  const isPlayer1 = currentPlayer?.role === 'player1';
  const isPlayer2 = currentPlayer?.role === 'player2';
  const isParticipant = isPlayer1 || isPlayer2;

  const p1Submitted = Boolean(
    currentRoundData?.player1Submitted || currentRoundData?.player1Choice
  );
  const p2Submitted = Boolean(
    currentRoundData?.player2Submitted || currentRoundData?.player2Choice
  );

  const p1Disconnected =
    game.status === 'in_progress' && Boolean(game.player1?.reconnectDeadline);
  const p2Disconnected =
    game.status === 'in_progress' && Boolean(game.player2?.reconnectDeadline);
  const p1Countdown = p1Disconnected
    ? formatCountdown(game.player1.reconnectDeadline, nowMs)
    : null;
  const p2Countdown = p2Disconnected
    ? formatCountdown(game.player2.reconnectDeadline, nowMs)
    : null;

  const mySubmitted = isPlayer1 ? p1Submitted : isPlayer2 ? p2Submitted : false;
  const opponentSubmitted = isPlayer1 ? p2Submitted : isPlayer2 ? p1Submitted : false;

  const myRematchRequested = isParticipant && rematchRequestedBy.includes(currentPlayer.role);
  const opponentRole = isPlayer1 ? 'player2' : isPlayer2 ? 'player1' : null;
  const opponentRematchRequested = Boolean(
    opponentRole && rematchRequestedBy.includes(opponentRole)
  );
  const opponentName = isPlayer1 ? game.player2?.name : game.player1.name;

  const isDoubleRound = game.currentRound >= 9;
  const p1Won = game.player1.score > 0;
  const p2Won = (game.player2?.score ?? 0) > 0;
  const abandonedPlayerName =
    game.abandonedBy === 'player1'
      ? game.player1.name
      : game.abandonedBy === 'player2'
        ? game.player2?.name
        : null;

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-3 sm:p-6">
      {showConfetti && (
        <div className="fixed inset-0 z-50 pointer-events-none overflow-hidden">
          {CONFETTI_PIECES.map((piece, index) => (
            <span
              key={index}
              className={`absolute top-0 border border-black animate-confetti-piece ${piece.color}`}
              style={{
                left: piece.left,
                width: piece.width,
                height: piece.height,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
              }}
            />
          ))}
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 px-4 py-3 bg-amber-300 text-black text-xs font-black uppercase tracking-wider text-center sm:text-left border-2 border-black shadow-[4px_4px_0px_0px_#000]">
          {toastMessage}
        </div>
      )}

      {showAbandonModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-5 sm:p-6 max-w-md w-full space-y-4">
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 bg-red-600 text-white text-[11px] font-black uppercase tracking-wider border-2 border-black">
                Confirmare abandon
              </span>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black">
                Esti sigur ca vrei sa abandonezi?
              </h2>
              <p className="text-sm font-medium text-slate-700">
                Daca abandonezi acum, vei pierde toate rundele ramase (-6 puncte/runda, -12 in rundele 9-10), adversarul va primi punctele (+6/+12), iar tu vei primi o penalizare suplimentara de -24 puncte.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAbandonModal(false)}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-white text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-slate-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                Anuleaza
              </button>
              <button
                type="button"
                onClick={handleConfirmAbandon}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-red-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                Da, abandoneaza
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-4 sm:p-8 max-w-2xl w-full space-y-5 sm:space-y-6">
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
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-black">
              <span className="text-red-600">RED</span> + <span className="text-blue-600">BLUE</span>
            </h1>
          </div>

          <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={toggleSound}
                className={`px-2.5 py-1 text-[11px] font-black uppercase border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:bg-amber-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer ${
                  soundEnabled ? 'bg-white text-black' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {soundEnabled ? 'Sunet ON' : 'Sunet OFF'}
              </button>

              <span
                className={`px-2.5 py-1 text-[11px] font-black uppercase border-2 border-black ${
                  isConnected ? 'bg-emerald-300 text-black' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isConnected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>

            <span
              className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-black uppercase tracking-wider border-2 border-black shadow-[2px_2px_0px_0px_#000] ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </span>
          </div>
        </div>

        {game.status === 'waiting' && game.code && (
          <div className="p-3 sm:p-4 bg-slate-100 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-black">
                Cod camera (9 caractere)
              </p>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex-1 sm:flex-none py-1.5 px-3 sm:px-3.5 bg-black text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#fbbf24] hover:bg-amber-300 hover:text-black hover:shadow-[3px_3px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                >
                  {copiedCode ? 'Cod copiat!' : 'Copiaza codul'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 sm:flex-none py-1.5 px-3 sm:px-3.5 bg-blue-600 text-white text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-blue-500 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                >
                  {copiedLink ? 'Link copiat!' : 'Copiaza link'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-9 gap-1 sm:gap-2">
              {game.code.split('').map((char, index) => (
                <div
                  key={index}
                  className="aspect-square flex items-center justify-center bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000] font-mono font-black text-sm sm:text-xl text-black select-all"
                >
                  {char}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-3 sm:gap-4">
          <div className="border-2 border-black bg-red-50 shadow-[4px_4px_0px_0px_#000] flex flex-col justify-between">
            <div className="bg-red-600 text-white px-3 py-2 border-b-2 border-black flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider">Jucator 1</span>
              <div className="flex items-center gap-1.5">
                {game.status === 'in_progress' && (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-black uppercase border border-black ${
                      p1Disconnected
                        ? 'bg-black text-amber-300'
                        : p1Submitted
                          ? 'bg-emerald-300 text-black'
                          : 'bg-white text-black animate-pulse'
                    }`}
                  >
                    {p1Disconnected ? 'Deconectat' : p1Submitted ? 'Pregatit ✓' : 'Gandeste...'}
                  </span>
                )}
                {isPlayer1 && (
                  <span className="px-2 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase border border-black">
                    TU
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg sm:text-xl font-black text-black truncate">{game.player1.name}</p>
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-black uppercase text-slate-600">Scor total</p>
                  <p
                    className={`text-xl sm:text-2xl font-black ${
                      game.player1.score > 0
                        ? 'text-emerald-700'
                        : game.player1.score < 0
                          ? 'text-red-700'
                          : 'text-black'
                    }`}
                  >
                    {formatPoints(game.player1.score)}
                  </p>
                </div>
              </div>

              {lastCompletedRound && (
                <div
                  key={`p1-round-${lastCompletedRound.roundNumber}`}
                  className="pt-2 border-t border-black/20 flex items-center justify-between text-[11px] font-black uppercase animate-round-reveal"
                >
                  <span className="text-slate-600">
                    Runda #{lastCompletedRound.roundNumber}:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-white border border-black ${
                        lastCompletedRound.player1Choice === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                      }`}
                    >
                      {lastCompletedRound.player1Choice}
                    </span>
                    <span
                      className={
                        lastCompletedRound.player1Points > 0 ? 'text-emerald-700' : 'text-red-700'
                      }
                    >
                      ({formatPoints(lastCompletedRound.player1Points)})
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-black text-white border-2 border-black shadow-[3px_3px_0px_0px_#dc2626] flex items-center justify-center font-black text-base sm:text-lg tracking-wider select-none">
              VS
            </div>
          </div>

          <div className="border-2 border-black bg-blue-50 shadow-[4px_4px_0px_0px_#000] flex flex-col justify-between">
            <div className="bg-blue-600 text-white px-3 py-2 border-b-2 border-black flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider">Jucator 2</span>
              <div className="flex items-center gap-1.5">
                {game.status === 'in_progress' && (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-black uppercase border border-black ${
                      p2Disconnected
                        ? 'bg-black text-amber-300'
                        : p2Submitted
                          ? 'bg-emerald-300 text-black'
                          : 'bg-white text-black animate-pulse'
                    }`}
                  >
                    {p2Disconnected ? 'Deconectat' : p2Submitted ? 'Pregatit ✓' : 'Gandeste...'}
                  </span>
                )}
                {isPlayer2 && (
                  <span className="px-2 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase border border-black">
                    TU
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg sm:text-xl font-black text-black truncate">
                  {game.player2?.name || 'Se asteapta...'}
                </p>
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-black uppercase text-slate-600">Scor total</p>
                  <p
                    className={`text-xl sm:text-2xl font-black ${
                      (game.player2?.score ?? 0) > 0
                        ? 'text-emerald-700'
                        : (game.player2?.score ?? 0) < 0
                          ? 'text-red-700'
                          : 'text-black'
                    }`}
                  >
                    {formatPoints(game.player2?.score ?? 0)}
                  </p>
                </div>
              </div>

              {lastCompletedRound && (
                <div
                  key={`p2-round-${lastCompletedRound.roundNumber}`}
                  className="pt-2 border-t border-black/20 flex items-center justify-between text-[11px] font-black uppercase animate-round-reveal"
                >
                  <span className="text-slate-600">
                    Runda #{lastCompletedRound.roundNumber}:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-white border border-black ${
                        lastCompletedRound.player2Choice === 'RED' ? 'bg-red-600' : 'bg-blue-600'
                      }`}
                    >
                      {lastCompletedRound.player2Choice}
                    </span>
                    <span
                      className={
                        lastCompletedRound.player2Points > 0 ? 'text-emerald-700' : 'text-red-700'
                      }
                    >
                      ({formatPoints(lastCompletedRound.player2Points)})
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 bg-slate-50 border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-black uppercase tracking-wider text-black">
              Progres runde
            </p>
            <div className="flex items-center gap-2">
              {game.status === 'in_progress' && isDoubleRound && (
                <span className="px-2 py-0.5 bg-amber-300 text-black text-[11px] font-black uppercase border-2 border-black">
                  Puncte duble x2
                </span>
              )}
              <p className="text-xs font-black uppercase text-slate-700">
                {game.status === 'finished'
                  ? '10 / 10 incheiate'
                  : game.status === 'abandoned'
                    ? `Abandonat in runda ${game.currentRound}`
                    : `Runda ${game.currentRound} / 10`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {TOTAL_ROUNDS.map((round) => {
              const isAbandonedRound =
                game.status === 'abandoned' && round >= game.currentRound;
              const isCompleted =
                game.status === 'finished' || round < game.currentRound;
              const isCurrent =
                game.status !== 'finished' &&
                game.status !== 'abandoned' &&
                round === game.currentRound;

              let boxClass = 'bg-white text-slate-400';
              if (isAbandonedRound) {
                boxClass = 'bg-red-600 text-white';
              } else if (isCompleted) {
                boxClass = 'bg-black text-white';
              } else if (isCurrent) {
                boxClass = 'bg-amber-300 text-black shadow-[2px_2px_0px_0px_#000]';
              }

              return (
                <div
                  key={round}
                  className={`py-1.5 px-1 text-center text-[11px] sm:text-xs font-black border-2 border-black select-none whitespace-nowrap ${boxClass}`}
                >
                  {round}
                  {round >= 9 ? ' x2' : ''}
                </div>
              );
            })}
          </div>

          {socketError && (
            <div className="p-3 bg-red-100 border-2 border-black text-xs font-bold text-red-800">
              {socketError}
            </div>
          )}

          {(p1Disconnected || p2Disconnected) && (
            <div className="p-3 bg-amber-200 border-2 border-black shadow-[3px_3px_0px_0px_#000] space-y-2">
              {p1Disconnected && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-black">
                  <span>
                    {game.player1.name} s-a deconectat. Timp ramas pentru reconectare:
                  </span>
                  <span className="px-2.5 py-1 bg-black text-amber-300 font-mono text-sm border border-black">
                    {p1Countdown}
                  </span>
                </div>
              )}
              {p2Disconnected && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-black">
                  <span>
                    {game.player2?.name} s-a deconectat. Timp ramas pentru reconectare:
                  </span>
                  <span className="px-2.5 py-1 bg-black text-amber-300 font-mono text-sm border border-black">
                    {p2Countdown}
                  </span>
                </div>
              )}
              <p className="text-[11px] font-semibold text-slate-800">
                Daca jucatorul nu revine cu acelasi cod si nume inainte sa expire timpul, partida se abandoneaza automat.
              </p>
            </div>
          )}

          {lastCompletedRound && (
            <div
              key={`banner-round-${lastCompletedRound.roundNumber}`}
              className="p-3 bg-white border-2 border-black shadow-[3px_3px_0px_0px_#000] flex flex-wrap items-center justify-between gap-2 text-xs animate-round-reveal"
            >
              <span className="font-black uppercase text-black">
                Rezultat runda {lastCompletedRound.roundNumber}
                {lastCompletedRound.multiplier > 1 ? ' (x2)' : ''}:
              </span>
              <span className="font-bold text-slate-800">
                {game.player1.name}:{' '}
                <strong
                  className={
                    lastCompletedRound.player1Choice === 'RED' ? 'text-red-600' : 'text-blue-600'
                  }
                >
                  {lastCompletedRound.player1Choice}
                </strong>{' '}
                ({formatPoints(lastCompletedRound.player1Points)})
              </span>
              <span className="font-bold text-slate-800">
                {game.player2?.name}:{' '}
                <strong
                  className={
                    lastCompletedRound.player2Choice === 'RED' ? 'text-red-600' : 'text-blue-600'
                  }
                >
                  {lastCompletedRound.player2Choice}
                </strong>{' '}
                ({formatPoints(lastCompletedRound.player2Points)})
              </span>
            </div>
          )}

          {game.status === 'waiting' && (
            <p className="text-sm font-semibold text-slate-700 text-center pt-1">
              Trimite codul sau link-ul de invitatie celuilalt jucator pentru a incepe duelul.
            </p>
          )}

          {game.status === 'in_progress' && isParticipant && (
            <div className="space-y-3 pt-2 border-t-2 border-black">
              {mySubmitted ? (
                <div className="p-3 bg-amber-100 border-2 border-black text-center text-xs sm:text-sm font-black text-black uppercase">
                  Alegerea ta pentru runda {game.currentRound} a fost trimisa. Se asteapta adversarul...
                </div>
              ) : (
                <>
                  <p className="text-xs font-black uppercase tracking-wider text-center text-black">
                    {opponentSubmitted
                      ? `Adversarul a ales deja in runda ${game.currentRound}! Trimite alegerea ta:`
                      : `Runda ${game.currentRound}: alege cartea ta`}
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => handleSelectChoice('RED')}
                      disabled={!isConnected}
                      className="py-3.5 sm:py-4 px-4 sm:px-5 bg-red-600 text-white font-black text-base sm:text-lg uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-red-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] disabled:opacity-50 transition-all cursor-pointer"
                    >
                      RED
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectChoice('BLUE')}
                      disabled={!isConnected}
                      className="py-3.5 sm:py-4 px-4 sm:px-5 bg-blue-600 text-white font-black text-base sm:text-lg uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-blue-500 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_0px_#000] disabled:opacity-50 transition-all cursor-pointer"
                    >
                      BLUE
                    </button>
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAbandonModal(true)}
                  disabled={!isConnected}
                  className="w-full sm:w-auto px-3.5 py-2 bg-white text-red-700 text-xs font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_#000] hover:bg-red-600 hover:text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 transition-all cursor-pointer"
                >
                  Abandoneaza jocul
                </button>
              </div>
            </div>
          )}

          {(game.status === 'finished' || game.status === 'abandoned') && (
            <div className="p-4 sm:p-5 bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000] space-y-4 animate-round-reveal">
              <div className="text-center space-y-1">
                <p className="text-base sm:text-lg font-black uppercase tracking-wider text-black">
                  {game.status === 'abandoned'
                    ? 'Partida a fost abandonata!'
                    : 'Partida s-a incheiat!'}
                </p>
                {game.status === 'abandoned' && abandonedPlayerName && (
                  <p className="text-xs font-bold text-red-700">
                    {abandonedPlayerName} a abandonat partida (penalizare -24 puncte + rundele ramase).
                  </p>
                )}
                <p className="text-xs font-semibold text-slate-600">
                  Conditie de castig: scor final strict pozitiv (&gt; 0)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-4 border-2 border-black text-center space-y-1 ${
                    p1Won ? 'bg-emerald-100' : 'bg-red-100'
                  }`}
                >
                  <p className="text-xs font-black uppercase text-black">{game.player1.name}</p>
                  <p className="text-2xl font-black text-black">
                    {formatPoints(game.player1.score)} puncte
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`inline-block px-3 py-1 text-xs font-black uppercase border-2 border-black ${
                        p1Won ? 'bg-emerald-400 text-black' : 'bg-red-600 text-white'
                      }`}
                    >
                      {p1Won ? 'CASTIGATOR' : 'PIERZATOR'}
                    </span>
                    {game.status === 'abandoned' && game.abandonedBy === 'player1' && (
                      <span className="inline-block px-2 py-1 text-[10px] font-black uppercase bg-black text-amber-300 border-2 border-black">
                        ABANDON (-24)
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={`p-4 border-2 border-black text-center space-y-1 ${
                    p2Won ? 'bg-emerald-100' : 'bg-red-100'
                  }`}
                >
                  <p className="text-xs font-black uppercase text-black">{game.player2?.name}</p>
                  <p className="text-2xl font-black text-black">
                    {formatPoints(game.player2?.score ?? 0)} puncte
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`inline-block px-3 py-1 text-xs font-black uppercase border-2 border-black ${
                        p2Won ? 'bg-emerald-400 text-black' : 'bg-red-600 text-white'
                      }`}
                    >
                      {p2Won ? 'CASTIGATOR' : 'PIERZATOR'}
                    </span>
                    {game.status === 'abandoned' && game.abandonedBy === 'player2' && (
                      <span className="inline-block px-2 py-1 text-[10px] font-black uppercase bg-black text-amber-300 border-2 border-black">
                        ABANDON (-24)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {matchStats && (
                <div className="p-3 sm:p-4 bg-slate-50 border-2 border-black space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/20 pb-2">
                    <p className="text-xs font-black uppercase tracking-wider text-black">
                      Statistici meci ({matchStats.totalPlayed}{' '}
                      {matchStats.totalPlayed === 1 ? 'runda jucata' : 'runde jucate'})
                    </p>
                    <span className="px-2 py-0.5 bg-amber-300 text-black text-[11px] font-black uppercase border border-black">
                      Cooperare: {matchStats.coopRate}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-1.5 sm:p-2 bg-white border-2 border-black">
                      <p className="text-[10px] font-black uppercase leading-tight text-slate-600">
                        Cooperare (R+R)
                      </p>
                      <p className="text-base sm:text-lg font-black text-emerald-700">
                        {matchStats.coopRounds}
                      </p>
                    </div>
                    <div className="p-1.5 sm:p-2 bg-white border-2 border-black">
                      <p className="text-[10px] font-black uppercase leading-tight text-slate-600">
                        Tradare (R+B)
                      </p>
                      <p className="text-base sm:text-lg font-black text-amber-700">
                        {matchStats.betrayalRounds}
                      </p>
                    </div>
                    <div className="p-1.5 sm:p-2 bg-white border-2 border-black">
                      <p className="text-[10px] font-black uppercase leading-tight text-slate-600">
                        Blocaj (B+B)
                      </p>
                      <p className="text-base sm:text-lg font-black text-red-700">
                        {matchStats.mutualDefectRounds}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-2.5 bg-white border-2 border-black space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase">
                        <span className="truncate text-black">{game.player1.name}</span>
                        <span className="shrink-0">
                          <span className="text-red-600">{matchStats.p1Red} RED</span>
                          {' / '}
                          <span className="text-blue-600">{matchStats.p1Blue} BLUE</span>
                        </span>
                      </div>
                      <div className="h-3 w-full bg-blue-600 border border-black overflow-hidden flex">
                        <div
                          className="h-full bg-red-600 transition-all"
                          style={{ width: `${matchStats.p1RedPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-white border-2 border-black space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase">
                        <span className="truncate text-black">{game.player2?.name}</span>
                        <span className="shrink-0">
                          <span className="text-red-600">{matchStats.p2Red} RED</span>
                          {' / '}
                          <span className="text-blue-600">{matchStats.p2Blue} BLUE</span>
                        </span>
                      </div>
                      <div className="h-3 w-full bg-blue-600 border border-black overflow-hidden flex">
                        <div
                          className="h-full bg-red-600 transition-all"
                          style={{ width: `${matchStats.p2RedPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {isParticipant && game.player2?.name && opponentRematchRequested && !myRematchRequested && (
                <div className="p-3 bg-emerald-100 border-2 border-black text-center text-xs font-black uppercase text-black animate-pulse">
                  {opponentName} vrea revansa! Apasa mai jos ca sa incepeti imediat un meci nou.
                </div>
              )}

              {isParticipant && game.player2?.name && myRematchRequested && !opponentRematchRequested && (
                <div className="p-3 bg-amber-100 border-2 border-black text-center text-xs font-black uppercase text-black">
                  Ai cerut revansa. Se asteapta confirmarea lui {opponentName}...
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                {isParticipant && game.player2?.name && (
                  <button
                    type="button"
                    onClick={handleRequestRematch}
                    disabled={!isConnected || myRematchRequested}
                    className={`w-full sm:w-auto py-3 px-6 text-xs font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer ${
                      opponentRematchRequested && !myRematchRequested
                        ? 'bg-emerald-400 text-black hover:bg-emerald-300 hover:-translate-y-0.5'
                        : myRematchRequested
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-blue-600 text-white hover:bg-blue-500 hover:-translate-y-0.5'
                    }`}
                  >
                    {myRematchRequested
                      ? 'Se asteapta adversarul...'
                      : opponentRematchRequested
                        ? 'Accepta revansa'
                        : 'Revansa (acelasi adversar)'}
                  </button>
                )}

                <Link
                  href="/create"
                  className="inline-block w-full sm:w-auto text-center py-3 px-6 bg-amber-300 text-black text-xs font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_0px_#000] hover:bg-amber-400 hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                >
                  Joaca un meci nou
                </Link>
              </div>
            </div>
          )}
        </div>

        {historyRounds.length > 0 && (
          <ScoreChart
            rounds={historyRounds}
            player1Name={game.player1.name}
            player2Name={game.player2?.name}
            status={game.status}
            abandonedBy={game.abandonedBy}
          />
        )}

        {historyRounds.length > 0 && (
          <div className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000] overflow-hidden">
            <div className="bg-black text-white px-3 sm:px-4 py-2 text-xs font-black uppercase tracking-wider flex items-center justify-between">
              <span>Istoric runde</span>
              <span>{historyRounds.length} / 10</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-black font-black uppercase text-black">
                    <th className="py-2 px-2 sm:px-3 border-r border-black">Runda</th>
                    <th className="py-2 px-2 sm:px-3 border-r border-black">{game.player1.name}</th>
                    <th className="py-2 px-2 sm:px-3 border-r border-black">Puncte P1</th>
                    <th className="py-2 px-2 sm:px-3 border-r border-black">{game.player2?.name}</th>
                    <th className="py-2 px-2 sm:px-3">Puncte P2</th>
                  </tr>
                </thead>
                <tbody>
                  {historyRounds.map((round) => (
                    <tr key={round.roundNumber} className="border-b border-slate-300 font-bold">
                      <td className="py-2 px-2 sm:px-3 border-r border-black font-black">
                        #{round.roundNumber}
                        {round.multiplier > 1 ? ' (x2)' : ''}
                      </td>
                      <td
                        className={`py-2 px-2 sm:px-3 border-r border-black font-black ${
                          round.player1Choice === 'RED'
                            ? 'text-red-600'
                            : round.player1Choice === 'BLUE'
                              ? 'text-blue-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {round.player1Choice || 'ABANDON'}
                      </td>
                      <td
                        className={`py-2 px-2 sm:px-3 border-r border-black font-black ${
                          round.player1Points > 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatPoints(round.player1Points)}
                      </td>
                      <td
                        className={`py-2 px-2 sm:px-3 border-r border-black font-black ${
                          round.player2Choice === 'RED'
                            ? 'text-red-600'
                            : round.player2Choice === 'BLUE'
                              ? 'text-blue-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {round.player2Choice || 'ABANDON'}
                      </td>
                      <td
                        className={`py-2 px-2 sm:px-3 font-black ${
                          round.player2Points > 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatPoints(round.player2Points)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="text-[11px] font-mono text-slate-500 text-center space-y-0.5 break-all">
          {game.status === 'in_progress' && game.code && (
            <p className="font-bold text-slate-700">Cod camera (Rejoin): {game.code}</p>
          )}
          <p>ID sesiune: {game.guid}</p>
        </div>
      </div>
    </main>
  );
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-600 via-slate-900 to-blue-600 p-4 sm:p-6">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0px_0px_#000] p-6 sm:p-8 font-black uppercase tracking-wider text-black text-center">
            Se incarca sesiunea de joc...
          </div>
        </main>
      }
    >
      <GameContent />
    </Suspense>
  );
}