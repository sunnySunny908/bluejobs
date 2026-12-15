'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

function toSlug(val: string, fallback: string): string {
  const cleaned = val
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

export default function JobSearchClient() {
  const router = useRouter();
  const [role, setRole] = useState('');
  const [city, setCity] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const roleSlug = toSlug(role, 'software-engineer');
    const citySlug = toSlug(city, 'india');
    router.push(`/jobs/${roleSlug}-jobs-in-${citySlug}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      style={{
        display: 'flex',
        gap: 10,
        flexWrap: 'wrap',
        background: '#F8FAFC',
        padding: 10,
        borderRadius: 18,
        border: '1px solid #E2E8F0',
        marginTop: 20,
      }}
    >
      <input
        type="text"
        placeholder="Job title or skill (e.g. Payroll, React, Data Analyst)"
        value={role}
        onChange={(e) => setRole(e.target.value)}
        style={{
          flex: '2 1 220px',
          padding: '13px 16px',
          borderRadius: 12,
          border: '1px solid #CBD5E1',
          fontSize: 14,
          fontWeight: 600,
          color: '#0F172A',
          background: '#FFFFFF',
          outline: 'none',
        }}
      />
      <input
        type="text"
        placeholder="City or Remote (e.g. Noida, Bangalore)"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        style={{
          flex: '1 1 160px',
          padding: '13px 16px',
          borderRadius: 12,
          border: '1px solid #CBD5E1',
          fontSize: 14,
          fontWeight: 600,
          color: '#0F172A',
          background: '#FFFFFF',
          outline: 'none',
        }}
      />
      <button
        type="submit"
        style={{
          flex: '0 0 auto',
          background: 'linear-gradient(110deg, #0B1F4B 0%, #1D4ED8 55%, #EA580C 100%)',
          color: '#FFFFFF',
          border: 'none',
          padding: '13px 26px',
          borderRadius: 12,
          fontSize: 14,
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 6px 16px rgba(29,78,216,0.22)',
        }}
      >
        Search Jobs →
      </button>
    </form>
  );
}