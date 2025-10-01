import React from "react";

export default function Header() {
  return (
    <header className="w-full bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-3">
            {/* government crest / logo */}
            <img
              src="/logo/gov-crest.png"
              alt="Government crest"
              className="h-10 w-10 object-contain rounded-sm"
              onError={(e)=>{ e.target.style.display='none'; }} 
            />
            <div>
              <div className="text-xs text-slate-500">Ministry of Tribal Affairs</div>
              <div className="text-sm text-slate-500">Government of India</div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-2xl font-extrabold tracking-wider text-sky-700">SWABHUMI — <span className="text-slate-600">FRA ATLAS</span></div>
            <div className="text-xs text-slate-400">A digital platform for tribal welfare</div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-emerald-700 text-sm">
              <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              System Online
            </div>
            <button className="text-sm px-3 py-1 border rounded-md hover:bg-slate-100">हिन्दी</button>
          </div>
        </div>
      </div>
    </header>
  );
}
