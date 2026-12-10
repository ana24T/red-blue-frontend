export default function GameLogo({ compact = false }) {
  if (compact) {
    return (
      <div className="relative w-12 h-10 flex items-center justify-center shrink-0">
        <div className="absolute left-0.5 w-7 h-9 bg-red-600 border-2 border-black -rotate-12 shadow-[2px_2px_0px_0px_#000] flex items-center justify-center text-white font-black text-xs select-none">
          R
        </div>
        <div className="absolute right-0.5 w-7 h-9 bg-blue-600 border-2 border-black rotate-12 shadow-[2px_2px_0px_0px_#000] flex items-center justify-center text-white font-black text-xs select-none">
          B
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-24 h-20 mx-auto flex items-center justify-center">
      <div className="absolute left-2 w-12 h-16 bg-red-600 border-2 border-black -rotate-12 shadow-[4px_4px_0px_0px_#000] flex flex-col justify-between p-1.5 text-white select-none">
        <span className="text-[10px] font-black leading-none text-left">R</span>
        <span className="text-lg leading-none text-center">&#9830;</span>
        <span className="text-[10px] font-black leading-none text-right">R</span>
      </div>
      <div className="absolute right-2 w-12 h-16 bg-blue-600 border-2 border-black rotate-12 shadow-[4px_4px_0px_0px_#000] flex flex-col justify-between p-1.5 text-white select-none">
        <span className="text-[10px] font-black leading-none text-left">B</span>
        <span className="text-lg leading-none text-center">&#9824;</span>
        <span className="text-[10px] font-black leading-none text-right">B</span>
      </div>
    </div>
  );
}