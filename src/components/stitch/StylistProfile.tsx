import React from 'react';
import { stylistIsabella } from './mockData';

interface StylistProfileProps {
  readonly children?: React.ReactNode;
  readonly className?: string;
}

export const StylistProfile: React.FC<StylistProfileProps> = ({
  className = '',
  ...props
}) => {
  return (
    <div className={`relative min-h-screen bg-[#1f0f09] text-[#fddbd0] font-body antialiased ${className}`} {...props}>
      {/* Hero Background Image */}
      <div className="fixed inset-0 z-0">
        <img alt={stylistIsabella.name} className="w-full h-full object-cover" src={stylistIsabella.imageUrl} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f0f09] via-[#1f0f09]/20 to-transparent"></div>
      </div>
      
      {/* Top Action Row */}
      <nav className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-6 pt-8">
        <button className="w-12 h-12 flex items-center justify-center rounded-full bg-[#1f0f09]/40 backdrop-blur-md text-[#f4dfcb] border border-[#4e4639]/20 active:scale-95 transition-transform">
          <span className="material-symbols-outlined">close</span>
        </button>
        <div className="flex gap-3">
          <button className="w-12 h-12 flex items-center justify-center rounded-full bg-[#1f0f09]/40 backdrop-blur-md text-[#f4dfcb] border border-[#4e4639]/20 active:scale-95 transition-transform">
            <span className="material-symbols-outlined">card_giftcard</span>
          </button>
          <button className="w-12 h-12 flex items-center justify-center rounded-full bg-[#1f0f09]/40 backdrop-blur-md text-[#f4dfcb] border border-[#4e4639]/20 active:scale-95 transition-transform">
            <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 1"}}>favorite</span>
          </button>
        </div>
      </nav>
      
      {/* Main Content Shell */}
      <main className="relative z-10 min-h-[100dvh] flex flex-col justify-end px-4 pb-32">
        {/* Glassmorphism Profile Panel */}
        <div className="bg-[#2d1b14]/70 backdrop-blur-md rounded-[2rem] p-8 shadow-2xl border border-[#4e4639]/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 bg-[#e9c176]/10 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#e9c176] animate-pulse"></span>
              <span className="text-[10px] font-label font-semibold uppercase tracking-[0.12rem] text-[#e9c176]">Online</span>
            </div>
            <div className="flex items-center gap-1 text-[#e9c176]">
              <span className="material-symbols-outlined text-sm" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
              <span className="text-sm font-medium">{stylistIsabella.rating} ({stylistIsabella.reviewsCount} reviews)</span>
            </div>
          </div>
          
          <h1 className="font-headline text-4xl text-[#f4dfcb] mb-2 tracking-tight">{stylistIsabella.name}</h1>
          <p className="text-[#d1c5b4] font-medium text-lg mb-6 italic opacity-90">{stylistIsabella.title}</p>
          
          <div className="flex flex-wrap gap-2 mb-8">
            {stylistIsabella.tags.map((tag) => (
              <span key={tag} className="px-4 py-2 rounded-xl bg-[#2d1b14] text-[#d7c3b0] text-xs font-label uppercase tracking-wider border border-[#4e4639]/10">
                {tag}
              </span>
            ))}
          </div>
          
          <div className="mb-10">
            <h2 className="text-[10px] font-label uppercase tracking-[0.2rem] text-[#c5a059] mb-3">The Atelier Approach</h2>
            <p className="text-[#d7c3b0] leading-relaxed font-light text-base" dangerouslySetInnerHTML={{ __html: stylistIsabella.bio }} />
          </div>
          
          <button className="w-full bg-gradient-to-br from-[#e9c176] to-[#c5a059] py-5 rounded-full text-[#4e3700] font-semibold tracking-wide text-lg shadow-[0_24px_48px_-12px_rgba(25,10,5,0.3)] active:scale-95 transition-transform flex items-center justify-center gap-2">
            <span>Book a Consultation</span>
            <span className="material-symbols-outlined">calendar_month</span>
          </button>
        </div>
      </main>
      
      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-8 pt-4 bg-[#1f0f09]/80 backdrop-blur-xl z-50 rounded-t-3xl border-t border-[#4e4639]/20 shadow-[-10px_-10px_20px_rgba(25,10,5,0.5)]">
        <button className="flex flex-col items-center justify-center text-[#d1c5b4] opacity-70 hover:opacity-100 transition-all">
          <span className="material-symbols-outlined mb-1">auto_awesome</span>
          <span className="text-[10px] uppercase tracking-[0.1rem] font-medium">Atelier</span>
        </button>
        <button className="flex flex-col items-center justify-center text-[#d1c5b4] opacity-70 hover:opacity-100 transition-all">
          <span className="material-symbols-outlined mb-1">calendar_month</span>
          <span className="text-[10px] uppercase tracking-[0.1rem] font-medium">Bookings</span>
        </button>
        <button className="flex flex-col items-center justify-center text-[#e9c176] bg-[#39251e] rounded-full px-4 py-2 transition-all active:scale-90">
          <span className="material-symbols-outlined mb-1" style={{fontVariationSettings: "'FILL' 1"}}>content_cut</span>
          <span className="text-[10px] uppercase tracking-[0.1rem] font-medium">Stylists</span>
        </button>
        <button className="flex flex-col items-center justify-center text-[#d1c5b4] opacity-70 hover:opacity-100 transition-all">
          <span className="material-symbols-outlined mb-1">person</span>
          <span className="text-[10px] uppercase tracking-[0.1rem] font-medium">Profile</span>
        </button>
      </nav>
    </div>
  );
};

export default StylistProfile;
