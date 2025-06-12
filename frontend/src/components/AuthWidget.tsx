"use client"

import { useState } from 'react';
import { motion } from 'framer-motion';

export function AuthWidget() {
  const [isSignIn, setIsSignIn] = useState(true);
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="backdrop-blur-xl bg-white/80 rounded-2xl p-8 w-[400px] shadow-2xl border border-gray-100"
    >
      <div className="flex justify-between mb-8">
        <button
          onClick={() => setIsSignIn(true)}
          className={`px-6 py-3 rounded-xl text-lg font-medium transition-all ${
            isSignIn
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Sign In
        </button>
        <button
          onClick={() => setIsSignIn(false)}
          className={`px-6 py-3 rounded-xl text-lg font-medium transition-all ${
            !isSignIn
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Sign Up
        </button>
      </div>

      <form className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 placeholder-gray-400 text-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 placeholder-gray-400 text-lg"
          />
        </div>
        {!isSignIn && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
            <input
              type="password"
              placeholder="Confirm your password"
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 placeholder-gray-400 text-lg"
            />
          </div>
        )}
        <button
          type="submit"
          className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 text-white rounded-xl transition-all shadow-lg shadow-indigo-200 text-lg font-medium mt-6"
        >
          {isSignIn ? 'Sign In' : 'Sign Up'}
        </button>
      </form>

      {isSignIn && (
        <p className="mt-6 text-sm text-center text-gray-600">
          <a href="#" className="text-indigo-600 hover:text-indigo-700 font-medium">
            Forgot your password?
          </a>
        </p>
      )}
    </motion.div>
  );
} 