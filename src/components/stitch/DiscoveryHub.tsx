import React from 'react';
import { masterStylists, nearbyStylists, mockUsers } from './mockData';

interface DiscoveryHubProps {
  readonly children?: React.ReactNode;
  readonly className?: string;
}

export const DiscoveryHub: React.FC<DiscoveryHubProps> = ({
  className = '',
  ...props
}) => {
  return (
    <div className={`relative min-h-screen bg-[#1f0f09] text-[#fddbd0] font-body overflow-hidden ${className}`} {...props}>
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 bg-[#1f0f09]/80 backdrop-blur-xl flex justify-between items-center px-6 py-4">
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined text-[#e9c176]">menu</span>
        </div>
        <h1 className="font-headline text-2xl tracking-[0.2em] uppercase text-[#e9c176]">STRANDLY</h1>
        <div className="w-10 h-10 rounded-full overflow-hidden border border-[#4e4639]/30">
          <img alt="User profile" src={mockUsers.currentUser.avatarUrl} />
        </div>
      </header>
      
      <main className="pt-24 pb-32 px-4 max-w-lg mx-auto">
        {/* Story Bar */}
        <section className="mb-10">
          <h2 className="font-headline text-[#d7c3b0] text-sm uppercase tracking-[0.2em] mb-4 px-2">Master Stylists</h2>
          <div className="flex gap-5 overflow-x-auto hide-scrollbar px-2">
            {masterStylists.map((stylist) => (
              <div key={stylist.id} className="flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer group">
                <div className={`p-[2px] rounded-full transition-all duration-300 ${stylist.isActive ? 'bg-gradient-to-tr from-[#e9c176] via-[#c5a059] to-[#e9c176]' : 'bg-[#4e4639]/30 group-hover:bg-[#e9c176]/50'}`}>
                  <div className="p-1 bg-[#1f0f09] rounded-full">
                    <img alt={stylist.name} className="w-16 h-16 rounded-full object-cover" src={stylist.imageUrl} />
                  </div>
                </div>
                <span className="text-[10px] font-label tracking-wider uppercase text-[#d1c5b4]">{stylist.name}</span>
              </div>
            ))}
          </div>
        </section>
        
        {/* Near You Section */}
        <section>
          <div className="flex items-baseline justify-between mb-8 px-2">
            <h2 className="font-headline text-3xl text-[#e9c176]">Near You</h2>
            <span className="text-[10px] font-label tracking-[0.15em] uppercase text-[#d7c3b0]/60">London, UK</span>
          </div>
          
          <div className="space-y-10">
            {/* Card 1 */}
            <div className="relative group cursor-pointer">
              <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#39251e]">
                <img alt={nearbyStylists[0].salon} className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700" src={nearbyStylists[0].imageUrl} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#190a05]/90 via-transparent to-transparent flex flex-col justify-end p-6 rounded-xl">
                <div className="mb-4">
                  <h3 className="font-headline text-2xl text-[#f4dfcb] mb-1">{nearbyStylists[0].name}</h3>
                  <p className="font-body text-sm text-[#d1c5b4]/80 tracking-wide">{nearbyStylists[0].salon}</p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-1 text-[#e9c176]">
                    <span className="material-symbols-outlined text-sm" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
                    <span className="text-xs font-bold tracking-widest">{nearbyStylists[0].rating}</span>
                  </div>
                  <button className="bg-gradient-to-br from-[#e9c176] to-[#c5a059] text-[#412d00] px-6 py-2.5 rounded-full font-label text-[11px] font-bold uppercase tracking-[0.1em] shadow-lg active:scale-95 transition-transform">
                    View Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      {/* BottomNavBar */}
      <nav className="fixed bottom-8 left-0 w-full z-50 flex justify-around items-center px-4">
        <div className="bg-[#2d1b14]/80 backdrop-blur-lg fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md rounded-full border border-[#4e4639]/20 flex justify-around items-center px-4 py-3 shadow-[0_24px_48px_-12px_rgba(25,10,5,0.08)]">
          <button className="flex items-center justify-center bg-gradient-to-br from-[#e9c176] to-[#c5a059] text-[#1f0f09] rounded-full p-3 scale-110 shadow-lg active:scale-90 transition-all">
            <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 1"}}>home</span>
          </button>
          <button className="flex items-center justify-center text-[#d7c3b0] p-3 hover:bg-[#453028] rounded-full transition-all active:scale-90">
            <span className="material-symbols-outlined">barcode_scanner</span>
          </button>
          <button className="flex items-center justify-center text-[#d7c3b0] p-3 hover:bg-[#453028] rounded-full transition-all active:scale-90">
            <span className="material-symbols-outlined">map</span>
          </button>
          <button className="flex items-center justify-center text-[#d7c3b0] p-3 hover:bg-[#453028] rounded-full transition-all active:scale-90">
            <span className="material-symbols-outlined">person</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DiscoveryHub;
