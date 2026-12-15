import type { Metadata } from 'next';
import Link from 'next/link';
import JobSearchClient from './JobSearchClient';
import {
  SEO_ROLES,
  SEO_CITIES,
  SEO_MODIFIERS,
  formatLabel,
  type RoleProfile,
} from '@/lib/seo-taxonomy';

export const revalidate = 86400; // Refresh every 24h (ISR)

export const metadata: Metadata = {
  title: 'Browse All Jobs in India (2026) — By Role, City, WFH & Fresher | JobSwitchers',
  description:
    'Search fresh, ATS-verified jobs across India by role, city, work-from-home, and fresher categories. Upload your CV on JobSwitchers for instant AI matching and salary benchmarks.',
  alternates: { canonical: 'https://jobswitchers.com/jobs' },
  openGraph: {
    title: 'Browse All Jobs in India | JobSwitchers',
    description:
      'Find fresh jobs across IT, Finance, Payroll, Data, Marketing, HR, and Remote India with instant ATS resume scoring.',
    url: 'https://jobswitchers.com/jobs',
    siteName: 'JobSwitchers',
    type: 'website',
  },
};

export default function JobsDirectoryPage() {
  const year = new Date().getFullYear();

  const rolesByCategory = SEO_ROLES.reduce<Record<string, RoleProfile[]>>((acc, role) => {
    if (!acc[role.category]) acc[role.category] = [];
    acc[role.category].push(role);
    return acc;
  }, {});

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: `All Jobs Directory in India (${year}) — JobSwitchers`,
        url: 'https://jobswitchers.com/jobs',
        description:
          'Complete directory of fresh jobs in India organized by role, city, fresher, internship, and work-from-home categories.',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://jobswitchers.com' },
          { '@type': 'ListItem', position: 2, name: 'Browse Jobs', item: 'https://jobswitchers.com/jobs' },
        ],
      },
    ],
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#F8FAFC',
        color: '#0F172A',
        padding: '20px 16px 64px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Modern Glass-Gradient Pill Navbar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            borderRadius: 999,
            background: 'linear-gradient(110deg, #0B1F4B 0%, #1D4ED8 44%, #EA580C 84%, #FF6B35 100%)',
            boxShadow: '0 10px 26px -6px rgba(29,78,216,0.3)',
          }}
        >
          <Link
            href="/"
            style={{
              textDecoration: 'none',
              fontSize: 18,
              letterSpacing: '-0.6px',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.9)' }}>Job</span>
            <span style={{ fontWeight: 800, color: '#FFFFFF' }}>Switchers</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none', fontSize: 13.5, fontWeight: 600 }}>
              Home
            </Link>
            <Link
              href="/dashboard"
              style={{
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#FFFFFF',
                padding: '7px 14px',
                borderRadius: 999,
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              AI Matcher →
            </Link>
          </div>
        </header>

        {/* Hero + Live Search */}
        <section
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 'clamp(22px, 5vw, 38px)',
            border: '1px solid #E2E8F0',
            boxShadow: '0 10px 30px rgba(15,23,42,0.05)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              background: '#ECFDF5',
              color: '#059669',
              fontSize: 12,
              fontWeight: 800,
              padding: '6px 12px',
              borderRadius: 999,
              marginBottom: 14,
            }}
          >
            Updated {year} · Fresh Roles Only (&lt;14 Days)
          </div>
          <h1
            style={{
              fontSize: 'clamp(26px, 6vw, 40px)',
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: '-1px',
              margin: '0 0 12px',
            }}
          >
            Browse Jobs Across India &amp; Remote
          </h1>
          <p style={{ fontSize: 15.5, color: '#475569', lineHeight: 1.6, margin: 0, maxWidth: 680 }}>
            Search any role and city to view live salary benchmarks and ATS keyword guides—or{' '}
            <Link href="/dashboard" style={{ color: '#1D4ED8', fontWeight: 700, textDecoration: 'none' }}>
              upload your CV
            </Link>{' '}
            to let JobSwitchers AI match you automatically.
          </p>

          <JobSearchClient />
        </section>

        {/* Work Type & Experience Modifiers */}
        <section
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 'clamp(20px, 4vw, 32px)',
            border: '1px solid #E2E8F0',
          }}
        >
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 14px' }}>
            Browse by Work Type &amp; Experience
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {SEO_MODIFIERS.map((mod) => (
              <Link
                key={mod.slug}
                href={`/jobs/${mod.slug}-software-engineer-jobs-in-india`}
                style={{
                  display: 'block',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 16,
                  padding: '14px 16px',
                  textDecoration: 'none',
                  color: '#0F172A',
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 800, color: '#1D4ED8', marginBottom: 4 }}>
                  {mod.label} Jobs →
                </div>
                <div style={{ fontSize: 12.5, color: '#64748B', lineHeight: 1.4 }}>{mod.desc}</div>
              </Link>
            ))}
          </div>
        </section>

        {/* Roles Grouped by Category */}
        <section
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 'clamp(20px, 4vw, 32px)',
            border: '1px solid #E2E8F0',
          }}
        >
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 20px' }}>
            Browse Jobs by Role &amp; Industry
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {Object.entries(rolesByCategory).map(([category, roles]) => (
              <div key={category}>
                <h3
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#64748B',
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    margin: '0 0 12px',
                  }}
                >
                  {category}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                  {roles.map((role) => (
                    <Link
                      key={role.slug}
                      href={`/jobs/${role.slug}-jobs-in-india`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        borderRadius: 14,
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        textDecoration: 'none',
                        color: '#0F172A',
                      }}
                    >
                      <span style={{ fontSize: 14, fontWeight: 700 }}>{role.title}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: '#059669', whiteSpace: 'nowrap', marginLeft: 8 }}>
                        ₹{role.avgSalaryLpa[0]}–{role.avgSalaryLpa[1]}L
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Browse by City */}
        <section
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 'clamp(20px, 4vw, 32px)',
            border: '1px solid #E2E8F0',
          }}
        >
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 14px' }}>
            Browse Jobs by City (70km Radius)
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SEO_CITIES.map((city) => (
              <Link
                key={city}
                href={`/jobs/software-engineer-jobs-in-${city}`}
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#1D4ED8',
                  background: '#EFF6FF',
                  border: '1px solid #DBEAFE',
                  padding: '8px 14px',
                  borderRadius: 999,
                  textDecoration: 'none',
                }}
              >
                Jobs in {city === 'remote' ? 'Remote (India)' : formatLabel(city)}
              </Link>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer style={{ textAlign: 'center', paddingTop: 12, color: '#94A3B8', fontSize: 12.5 }}>
          © {year} JobSwitchers — AI-powered job matching, ATS optimization &amp; salary intelligence.
        </footer>
      </div>
    </main>
  );
}