import React, { useState, useEffect } from 'react';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
  handleFirestoreError,
  OperationType
} from '../firebase';
import {
  LogIn,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Cloud,
  CloudOff,
  CheckCircle2,
  Database,
  Loader2
} from 'lucide-react';

interface UserAuthBarProps {
  onUserChanged?: (user: User | null) => void;
  cloudSyncEnabled?: boolean;
}

export const UserAuthBar: React.FC<UserAuthBarProps> = ({ onUserChanged, cloudSyncEnabled = true }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  useEffect(() => {
    testFirestoreConnection().then((connected) => {
      setDbConnected(connected);
    });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (onUserChanged) onUserChanged(user);
    });
    return () => unsubscribe();
  }, [onUserChanged]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Firebase Auth sign in error:', err);
      alert('Sign in failed: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err: any) {
      console.error('Sign out error:', err);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {/* Cloud Firestore Status Badge */}
      <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px]">
        <Database className={`w-3.5 h-3.5 ${dbConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
        <span className="text-slate-400">Firestore:</span>
        <span className={`font-semibold ${dbConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
          {dbConnected === null ? 'Testing...' : dbConnected ? 'Connected' : 'Ready'}
        </span>
      </div>

      {currentUser ? (
        <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/80">
          {currentUser.photoURL ? (
            <img
              src={currentUser.photoURL}
              alt={currentUser.displayName || 'User'}
              className="w-7 h-7 rounded-lg object-cover border border-purple-500/50"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center text-white text-xs font-bold">
              {currentUser.email ? currentUser.email[0].toUpperCase() : 'U'}
            </div>
          )}
          <div className="text-left hidden sm:block max-w-[120px] truncate">
            <div className="text-xs font-semibold text-slate-200 truncate">
              {currentUser.displayName || currentUser.email?.split('@')[0]}
            </div>
            <div className="text-[10px] font-mono flex items-center gap-1">
              {cloudSyncEnabled ? (
                <>
                  <Cloud className="w-2.5 h-2.5 text-emerald-400" />
                  <span className="text-emerald-400">Sync Active</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-2.5 h-2.5 text-amber-400" />
                  <span className="text-amber-400">Sync Paused</span>
                </>
              )}
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-rose-500/20 hover:text-rose-300 text-slate-400 transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={handleSignIn}
          disabled={isSigningIn}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
          title="Sign in with Google to sync calls and audits"
        >
          {isSigningIn ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LogIn className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">Sign In with Google</span>
          <span className="sm:hidden">Login</span>
        </button>
      )}
    </div>
  );
};
