import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="bg-white p-8 rounded-2xl shadow-md max-w-md w-full text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            <span className="text-red-600">RED</span> + <span className="text-blue-600">BLUE</span>
          </h1>
          <p className="text-sm text-slate-600">
            Creeaza o sesiune noua sau alatura-te unui joc folosind codul de 9 caractere.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/create"
            className="w-full py-3 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
          >
            Create New Game
          </Link>
          <Link
            href="/join"
            className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition"
          >
            Join Game Session
          </Link>
        </div>
      </div>
    </main>
  );
}