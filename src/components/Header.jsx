// src/components/Header.jsx
import React from "react";

export default function Header() {
  return (
    <header className="w-full bg-white shadow-sm border-b px-6 py-3 flex items-center justify-between">
      {/* Left: Logo + Ministry text */}
      <div className="flex items-center gap-3">
        <img
          src="/MotaLogo.png"
          alt="Gov Logo"
          className="h-10 w-10 object-contain"
        />
        <div>
          <div className="font-semibold text-gray-900 text-sm">
            Ministry of Tribal Affairs
          </div>
          <div className="text-xs text-gray-500">Government of India</div>
        </div>
      </div>

      {/* Center: Title */}
      <div className="text-center">
        <h1 className="text-xl font-bold text-blue-900 uppercase tracking-wide">
          Swabhumi — FRA Atlas
        </h1>
        <p className="text-xs text-gray-500">
          A digital platform for tribal welfare
        </p>
      </div>

      {/* Right: Status + Language */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-green-50 text-green-800 px-3 py-1 rounded-md text-sm border border-green-200">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          System Online
        </div>
        <button className="px-2 py-1 text-sm border rounded-md hover:bg-gray-100">
          हिन्दी
        </button>
      </div>
    </header>
  );
}
