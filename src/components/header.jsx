'use client';
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const Header = () => {
  const router = useRouter();

  return (
    <header className="bg-white shadow-sm">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <span className="text-2xl">🖼️</span>
            <span className="text-xl font-bold text-gray-800">ImageTools</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            <Link 
              href="/compress" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Compress
            </Link>
            <Link 
              href="/resize" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Resize
            </Link>
            <Link 
              href="/batch" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Batch
            </Link>
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            <Link 
              href="/login" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Login
            </Link>
            <Link 
              href="/signup" 
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Sign Up
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-gray-600 hover:text-gray-900">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Mobile Menu (hidden by default) */}
        <div className="hidden md:hidden mt-4">
          <div className="flex flex-col space-y-4">
            <Link 
              href="/compress" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Compress
            </Link>
            <Link 
              href="/resize" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Resize
            </Link>
            <Link 
              href="/batch" 
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              Batch
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;