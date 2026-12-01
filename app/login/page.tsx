"use client";
import React, { useEffect, useState } from 'react';
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  useEffect(() => {
    if (typeof document !== 'undefined' && !document.getElementById('jobswitchers-login-styles')) {
      const style = document.createElement('style');
      style.id = 'jobswitchers-login-styles';
      style.textContent = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
* { font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important; letter-spacing: -0.01em; }
h1, h2, h3, h4 { letter-spacing: -0.02em !important; }
`;
      document.head.appendChild(style);
    }
  }, []);
  const { status } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #F8FAFC 0%, #E8F0FE 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '4px solid rgba(0,102,204,0.1)', borderTop: '4px solid #FF6B35', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }}></div>
          <p style={{ color: '#1A1A1A', fontWeight: 600 }}>Checking login status...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #F8FAFC 0%, #E8F0FE 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 24, padding: '40px 32px', maxWidth: 420, width: '100%', boxShadow: '0 25px 50px rgba(0,0,0,0.12)', textAlign: 'center' }}>
               <img src="/logo.png" alt="JobSwitchers" style={{ width: 84, height: 84, objectFit: 'contain', margin: '0 auto 12px auto', display: 'block' }} />
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1A1A1A', marginBottom: 8, letterSpacing: '-0.5px' }}>
          Welcome to JobSwitchers
        </h1>
        <p style={{ fontSize: 15, color: 'rgba(26,26,26,0.6)', marginBottom: 32, lineHeight: 1.6 }}>
          Login with your Google account to upload your CV and get AI-matched jobs instantly.
        </p>
        
        {error && (
          <div style={{ 
            background: 'rgba(239, 68, 68, 0.1)', 
            color: '#EF4444', 
            padding: '12px 16px', 
            borderRadius: 8, 
            marginBottom: 16,
            fontSize: 14,
            fontWeight: 600,
            border: '1px solid rgba(239, 68, 68, 0.2)'
          }}>
            {error}
          </div>
        )}
        
        <button
          onClick={async () => {
            setLoading(true);
            setError(null);
            try {
              await signIn("google", { callbackUrl: "/dashboard" });
            } catch (err) {
              setError("Login failed. Please try again or check your internet connection.");
              setLoading(false);
            }
          }}
          disabled={loading}
          style={{ 
            width: '100%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: 12, 
            background: '#FFFFFF', 
            border: '2px solid rgba(0,0,0,0.1)', 
            borderRadius: 12, 
            padding: '14px 20px', 
            fontSize: 16, 
            fontWeight: 700, 
            color: '#1A1A1A', 
            cursor: 'pointer', 
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)', 
            transition: 'all 0.2s' 
          }}
          onMouseEnter={(e) => { 
            e.currentTarget.style.transform = 'translateY(-2px)'; 
            e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.12)'; 
          }}
          onMouseLeave={(e) => { 
            e.currentTarget.style.transform = 'translateY(0)'; 
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; 
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {loading ? "Signing in..." : "Continue with Google"}
        </button>

        <p style={{ fontSize: 11, color: 'rgba(26,26,26,0.4)', marginTop: 20, lineHeight: 1.5 }}>
          By continuing, you agree to our Terms & Privacy Policy.
        </p>
      </div>
    </div>
  );
}