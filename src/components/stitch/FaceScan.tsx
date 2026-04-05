import React from 'react';
import { scanMatches, mockUsers } from './mockData';

interface FaceScanProps {
  readonly children?: React.ReactNode;
  readonly className?: string;
}

export const FaceScan: React.FC<FaceScanProps> = ({
  className = '',
  ...props
}) => {
  return (
    <div className={`relative min-h-screen bg-[#161311] text-[#eae1dd] font-body overflow-hidden ${className}`} {...props}>
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 bg-[#161311]/60 backdrop-blur-xl flex justify-between items-center px-6 h-16">
        <div className="flex items-center">
          <span className="material-symbols-outlined text-[#e9c176] active:scale-95 transition-transform cursor-pointer">menu</span>
        </div>
        <h1 className="text-2xl font-headline tracking-tighter text-[#e9c176]">Strandly</h1>
        <div className="w-8 h-8 rounded-full overflow-hidden border border-[#e9c176]/20">
          <img alt="User profile" className="w-full h-full object-cover" src={mockUsers.currentUser.avatarUrl} />
        </div>
      </header>

      {/* Main Viewport */}
      <main className="relative h-screen w-full flex flex-col pt-16 pb-32">
        <div className="absolute inset-0 z-0">
          <img 
            alt="Camera View" 
            className="w-full h-full object-cover grayscale-[20%] contrast-[110%]" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuC4EjtG7A3FQ-y6L3d0o7M0pAfNkvPEQHMqoH_AhTctXhElA5SMhErmo_22towFnDDtHSPBh41denlLKGyDuRZNaGYBeCyT5yB8_zdPee4chGPDY03QKPq007XazEqT5ESaGqAq7tySXxAS1lVKKdUyeZyWm-a5qxZpPjLCJsLtJSd2usU7msUo6oJcPPRijLdq2VkDoELe3Sa0UgZtGcw5WSgpY2nF15rXTiMKUZRbDLR0vqRyrsSx0itr-s2jJBUChrwRlrkiHK4" 
          />
          <div className="absolute inset-0 bg-black/20"></div>
          {/* Scan Mesh using inline styles as fallback for custom css */}
          <div 
            className="absolute inset-0 opacity-40" 
            style={{
              backgroundImage: 'linear-gradient(rgba(233, 193, 118, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(233, 193, 118, 0.1) 1px, transparent 1px)',
              backgroundSize: '30px 30px',
              maskImage: 'radial-gradient(circle at center, black 30%, transparent 70%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 30%, transparent 70%)'
            }}
          ></div>

          {/* Frame */}
          <div className="absolute inset-x-8 top-1/4 bottom-1/3 border border-[#e9c176]/30 rounded-[3rem] pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 bg-[#e9c176] text-[#412d00] text-[10px] font-bold uppercase tracking-widest rounded-full">
              Analyzing Face Structure
            </div>
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#e9c176] to-transparent opacity-60 shadow-[0_0_15px_#e9c176]"></div>
            <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-[#e9c176] rounded-tl-[3rem]"></div>
            <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-[#e9c176] rounded-tr-[3rem]"></div>
            <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-[#e9c176] rounded-bl-[3rem]"></div>
            <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-[#e9c176] rounded-br-[3rem]"></div>
          </div>
        </div>

        {/* Action Elements over Camera */}
        <div className="fixed top-24 left-6 flex flex-col gap-4 z-20">
          <button className="w-12 h-12 rounded-full backdrop-blur-md bg-[#393431]/60 flex items-center justify-center text-[#e9c176] border border-[#4f4540]/10 active:scale-95 transition-transform cursor-pointer">
            <span className="material-symbols-outlined">flash_on</span>
          </button>
          <button className="w-12 h-12 rounded-full backdrop-blur-md bg-[#393431]/60 flex items-center justify-center text-[#e9c176] border border-[#4f4540]/10 active:scale-95 transition-transform cursor-pointer">
            <span className="material-symbols-outlined">flip_camera_ios</span>
          </button>
        </div>

        {/* Bottom Content Layer */}
        <section className="mt-auto relative z-10 mx-4 mb-8">
          <div className="backdrop-blur-md bg-[#393431]/40 rounded-xl p-6 border border-[#4f4540]/20 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-headline text-2xl text-[#eae1dd]">Scan Matches</h2>
              <div className="flex items-center gap-2 px-3 py-1 bg-[#3e2b00] rounded-full">
                <span className="material-symbols-outlined text-[#e9c176] text-sm">auto_awesome</span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#e9c176]">AI Precise</span>
              </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar -mx-2 px-2">
              {scanMatches.map(match => (
                <div key={match.id} className="flex-shrink-0 w-44 group cursor-pointer">
                  <div className="relative aspect-[3/4] rounded-lg overflow-hidden mb-3 border border-[#4f4540]/10">
                    <img alt={match.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" src={match.imageUrl} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#161311]/80 to-transparent"></div>
                    <div className="absolute bottom-3 left-3 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[#e9c176] text-xs" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
                      <span className="text-[10px] font-bold text-[#eae1dd]">{match.rating.toFixed(1)}</span>
                    </div>
                  </div>
                  <h3 className="font-bold text-sm text-[#eae1dd] leading-tight">{match.name}</h3>
                  <p className="text-xs text-[#d3c4af]/70">{match.specialty}</p>
                </div>
              ))}
            </div>

            <button className="w-full mt-4 py-4 bg-gradient-to-tr from-[#e9c176] to-[#3e2b00] rounded-full text-[#412d00] font-bold text-sm tracking-widest uppercase transition-transform active:scale-95">
              View Comprehensive Report
            </button>
          </div>
        </section>
      </main>

      {/* BottomNavBar */}
      <nav className="fixed bottom-8 left-0 right-0 z-50 flex justify-around items-center px-4 h-20">
        <div className="bg-[#393431]/60 backdrop-blur-2xl w-[90%] max-w-md rounded-full border border-[#4f4540]/20 flex justify-around items-center h-16 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <button className="flex items-center justify-center bg-gradient-to-tr from-[#e9c176] to-[#3e2b00] text-[#412d00] rounded-full w-12 h-12 shadow-[0_0_15px_rgba(233,193,118,0.3)]">
            <span className="material-symbols-outlined">face_5</span>
          </button>
          <button className="flex items-center justify-center text-[#eae1dd]/50 w-12 h-12 hover:text-[#e9c176] transition-all">
            <span className="material-symbols-outlined">content_cut</span>
          </button>
          <button className="flex items-center justify-center text-[#eae1dd]/50 w-12 h-12 hover:text-[#e9c176] transition-all">
            <span className="material-symbols-outlined">auto_awesome</span>
          </button>
          <button className="flex items-center justify-center text-[#eae1dd]/50 w-12 h-12 hover:text-[#e9c176] transition-all">
            <span className="material-symbols-outlined">person</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default FaceScan;
