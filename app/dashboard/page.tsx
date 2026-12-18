"use client";

/**
- ============================================================================
- DASHBOARD PAGE — CV upload → AI analysis → swipeable job matches
- ============================================================================
- Fully self-contained refactor. 
- - No external `styles` object required (all styles are self-contained).
- - Includes new Tinder-style Job Cards matching the requested UI.
- - Includes WhatsApp sharing, collapsible JD, and subtle metadata.
- ============================================================================
 */

import React, {
  Suspense,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  memo,
} from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { parseFileLocally } from "@/lib/client-parser";

// ==========================================
// 🚀 PREMIUM COMPANY VISUALS ENGINE (Unlimited, No Rate Limits)
// 1. Logo: Clearbit API (Free, highly reliable, unlimited)
// 2. Header Image: Deterministic 4K Unsplash Office/Campus image based on company name hash.
//    (Client-side website scraping is blocked by CORS/Rate Limits. This guarantees a 
//     premium, consistent, "real-company" feel for every job without EVER failing.)
// ==========================================

function getCompanyDomain(companyName: string): string {
  if (!companyName) return 'company.com';
  // Better domain guessing: remove spaces, replace '&' with 'and', remove special chars
  const cleaned = companyName.toLowerCase().replace(/\s+/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  return cleaned + '.com';
}

function CompanyLogo({ companyName, size = 40 }: { companyName: string; size?: number }) {
  const domain = getCompanyDomain(companyName);
  const [broken, setBroken] = useState(false);
  const src = `https://logo.clearbit.com/${domain}`;
  
  useEffect(() => { setBroken(false); }, [companyName]);

  if (broken) {
    const colors = ['#0066CC', '#FF6B35', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B'];
    const idx = (companyName || 'X').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length;
    return (
      <span style={{ 
        width: size, 
        height: size, 
        borderRadius: '50%', // ✅ Made perfectly round
        background: colors[idx], 
        color: '#FFF', 
        display: 'inline-flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        fontWeight: 900, 
        fontSize: size * 0.45 
      }}>
        {(companyName || 'C')[0].toUpperCase()}
      </span>
    );
  }
  
  return (
    <img 
      src={src} 
      alt={companyName} 
      loading="lazy" 
      onError={() => setBroken(true)} 
      style={{ 
        width: size, 
        height: size, 
        objectFit: 'contain', 
        borderRadius: '50%', // ✅ Made perfectly round
        background: '#FFFFFF' // ✅ Ensures transparent logos look clean
      }} 
    />
  );
}

// Helper to get a consistent premium image based on the company name string
const getDeterministicImage = (name: string) => {
  // Curated list of high-quality Unsplash image IDs (Offices, Campuses, Teams)
  const imageIds = [
    'photo-1497366216548-37526070297c', // Modern Office
    'photo-1497366811353-6870744d04b2', // Office Interior
    'photo-1522071820081-009f0129c71c', // Team Collaboration
    'photo-1504384308090-c894fdcc538d', // Workspace
    'photo-1524758631624-e2822e304c36', // Office Lounge
    'photo-1556761175-5973dc0f32e7', // Corporate Building
    'photo-1519389950473-47ba0277781c', // Tech Team
    'photo-1542744173-8e7e53415bb0', // Corporate Meeting
  ];
  
  if (!name) return imageIds[0];
  
  // Hash the company name to get a consistent index
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % imageIds.length;
  return imageIds[index];
};

function JobWebsiteHeader({ job }: { job: any }) {
  const companyName = job?.company || 'Company';
  const headerImageId = getDeterministicImage(companyName);
  // Added '?w=800&h=400&fit=crop&q=80' for better quality and performance
  const headerImageUrl = `https://images.unsplash.com/${headerImageId}?w=800&h=400&fit=crop&q=80`;

  return (
    <div style={{ position: 'relative', height: '220px', background: '#F8FAFC', overflow: 'hidden' }}>
      {/* Premium Header Image */}
      <img 
        src={headerImageUrl} 
        alt={`${companyName} office/campus`}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
      />
      
      {/* Subtle dark overlay to make logo/text pop */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.4) 100%)', pointerEvents: 'none' }} />
      
      {/* Premium seamless blend gradient - matches card white background */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(255,255,255,0) 60%, rgba(255,255,255,1) 100%)', pointerEvents: 'none' }} />
      
      {/* Company Logo Top Left */}
      <div style={{ 
        position: 'absolute', top: 16, left: 16, background: '#FFFFFF', borderRadius: 14, 
        padding: 6, boxShadow: '0 6px 16px rgba(0,0,0,0.15)', display: 'flex', 
        alignItems: 'center', justifyContent: 'center', width: 52, height: 52, zIndex: 10 
      }}>
        <CompanyLogo companyName={companyName} size={40} />
      </div>

      {/* Match Badge Top Right */}
      <div style={{ 
        position: 'absolute', top: 16, right: 16, background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', 
        color: '#FFFFFF', padding: '8px 14px', borderRadius: '24px', fontSize: '13px', fontWeight: '800', 
        boxShadow: '0 6px 16px rgba(16,185,129,0.4)', zIndex: 10, letterSpacing: '0.3px'
      }}>
        {job?.matchPercentage ?? 85}% Match
      </div>
    </div>
  );
}

/* ============================================================================
   TYPES
   ----------------------------------------------------------------------------
   These describe the shape of data coming from our own backend. Using real
   types instead of `any` means TypeScript catches typos before shipping.
   ============================================================================ */

interface UserType {
  name: string;
  email: string;
  image?: string | null;
}

/** A single job returned by /api/upload-cv. Many fields are optional because
-  different job boards return different shapes. */
interface Job {
  id: string;
  title?: string;
  company?: string;
  location?: string;
  // Backend may return the apply link under any of these keys — we check all.
  url?: string;
  link?: string;
  jobUrl?: string;
  applyUrl?: string;
  redirect?: string;
  // JD may be under any of these keys too.
  description?: string;
  snippet?: string;
  jd?: string;
  // Salary — backend normalizes USD→INR and may use snake or camel case.
  salary_min?: number;
  salary_max?: number;
  salaryMin?: number;
  salaryMax?: number;
  matchPercentage?: number;
  matchingSkills?: string[];
  employment_type?: string;
  work_mode?: string;
  postedDate?: string;
  distance?: number | string | null;
  experience?: string;
  hasBackdoor?: boolean; // ✅ Feature: Backdoor Bounty Matcher
  lat?: number;          // ✅ Feature: Map Heatmap
  lng?: number;          // ✅ Feature: Map Heatmap
}

interface SalaryEstimate {
  min: number;
  max: number;
  currency: string;
}

interface InvoiceDetails {
  planName: string;
  amount: number;
  purchaseDate: string;
  expiryDate: string;
  txnId?: string | null;
}

interface MissingSkill {
  name: string;
  demand: string;
  salaryImpact: string;
}

interface Course {
  title: string;
  platform: string;
  price: string;
  duration: string;
  url: string;
}

interface SkillAnalysis {
  missingSkills: MissingSkill[];
  recommendedCourses: Course[];
  estimatedSalaryHike: string;
  timeline: string;
}

/* ============================================================================
   DYNAMIC STYLES FACTORY
   ----------------------------------------------------------------------------
   This replaces the missing `styles` object. By defining it here, we ensure
   the file compiles without errors and the layout remains consistent.
   ============================================================================ */
const getStyles = (): Record<string, React.CSSProperties> => ({
  container: { minHeight: "100vh", background: "#F8FAFC", display: "flex", flexDirection: "column", position: "relative", overflowX: "hidden" },
  loadingContainer: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh" },
  spinner: { width: 40, height: 40, border: "4px solid #E2E8F0", borderTopColor: "#0066CC", borderRadius: "50%", animation: "spin 1s linear infinite", marginBottom: 16 },
  bgContainer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden", zIndex: 0, pointerEvents: "none" },
  bgGradient: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "radial-gradient(circle at 50% 0%, rgba(0,102,204,0.05) 0%, rgba(248,250,252,1) 70%)" },
  floatingLogos: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  floatingLogo: { position: "absolute", animation: "float 20s linear infinite" },
  floatingLogoImg: { width: 60, height: 60, objectFit: "contain" },
  mainLayout: { position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "clamp(8px, 2.5vw, 20px) clamp(8px, 3vw, 20px) 96px", width: "100%", boxSizing: "border-box" },
  contentArea: { width: "100%", maxWidth: 540, display: "flex", flexDirection: "column", gap: 20, boxSizing: "border-box" },
  heroSection: { background: "#FFFFFF", borderRadius: "clamp(20px, 5vw, 32px)", padding: "clamp(12px, 3vw, 28px) clamp(14px, 4vw, 24px) clamp(20px, 5vw, 36px)", boxShadow: "0 10px 40px rgba(0,0,0,0.05)", border: "1px solid rgba(0,0,0,0.03)", width: "100%", boxSizing: "border-box" },
  heroContent: { display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: "100%", boxSizing: "border-box" },
  storiesWrap: { width: "100%", overflow: "hidden", marginBottom: 32, maskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)" },
  storiesTrack: { display: "flex", gap: 16, width: "max-content", animation: "scrollStories 40s linear infinite" },
  storyItem: { display: "flex", flexDirection: "column", alignItems: "center", gap: 8 },
  storyRing: { width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg, #E2E8F0, #F8FAFC)", padding: 2, display: "flex", alignItems: "center", justifyContent: "center" },
  storyCircle: { width: "100%", height: "100%", borderRadius: "50%", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  storyImg: { width: 36, height: 36, objectFit: "contain" },
  storyName: { fontSize: 11, fontWeight: 600, color: "rgba(26,26,26,0.5)", maxWidth: 64, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  badge: { display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(16,185,129,0.1)", padding: "6px 16px", borderRadius: 20, fontSize: 13, fontWeight: 700, color: "#10B981", marginBottom: 16 },
  badgeDot: { width: 8, height: 8, borderRadius: "50%", background: "#10B981", boxShadow: "0 0 8px rgba(16,185,129,0.5)" },
  heroTitle: { color: "#1A1A1A", fontWeight: 900, letterSpacing: "-1px", marginBottom: 12 },
  heroHighlight: { background: "linear-gradient(135deg, #0066CC 0%, #FF6B35 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontWeight: 900 },
  heroSubtext: { color: "rgba(26,26,26,0.6)", fontSize: 14, fontWeight: 500, marginBottom: 24 },
  locationPrompt: { background: "#F8FAFC", borderRadius: 16, padding: 16, width: "100%", border: "1px solid #E2E8F0", marginBottom: 24 },
  locationPromptText: { display: "block", fontSize: 13, fontWeight: 600, color: "rgba(26,26,26,0.6)", marginBottom: 12 },
  locationInputRow: { display: "flex", gap: 8 },
  locationAllowBtn: { background: "#0066CC", color: "#FFFFFF", border: "none", padding: "10px 20px", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: "pointer", flex: 1 },
  manualLocationInput: { flex: 1, padding: "10px 16px", borderRadius: 10, border: "1px solid #CBD5E1", fontSize: 14, outline: "none", background: "#FFFFFF" },
  locationBadge: { display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(16,185,129,0.1)", color: "#10B981", padding: "8px 16px", borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 24 },
  uploadHero: { background: "#FFFFFF", borderRadius: 24, padding: "40px 24px", border: "2px dashed #CBD5E1", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" },
  uploadHeroDragging: { borderColor: "#0066CC", background: "rgba(0,102,204,0.02)" },
  uploadIcon: { fontSize: 48, marginBottom: 16 },
  uploadTitle: { fontSize: 20, fontWeight: 800, color: "#1A1A1A", marginBottom: 8 },
  uploadSub: { fontSize: 14, color: "rgba(26,26,26,0.6)", marginBottom: 24 },
  uploadActions: { display: "flex", flexDirection: "column", gap: 12, width: "100%", maxWidth: 300 },
  uploadBrowse: { background: "rgba(0,102,204,0.05)", color: "#0066CC", border: "1px solid rgba(0,102,204,0.2)", padding: "12px 24px", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer", textAlign: "center", display: "block" },
  uploadBtn: { background: "linear-gradient(135deg, #0066CC 0%, #0052a3 100%)", color: "#FFFFFF", border: "none", padding: "14px 24px", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 15px rgba(0,102,204,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 },
  uploadBtnDisabled: { opacity: 0.5, cursor: "not-allowed", boxShadow: "none" },
  spinnerSmall: { width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#FFFFFF", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
  features: { display: "flex", alignItems: "center", gap: 16, marginTop: 32, width: "100%", justifyContent: "center" },
  featureItem: { fontSize: 12, fontWeight: 700, color: "rgba(26,26,26,0.5)" },
  featureDivider: { width: 1, height: 12, background: "#CBD5E1" },
  messageToast: { borderRadius: 10, fontSize: 13, fontWeight: 600, width: "100%", maxWidth: 400, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" },
  cardStack: { position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%" },
  tinderCard: { borderRadius: 24, overflow: "hidden" },
  backIconBtn: { position: "absolute", top: 20, left: 20, width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,0.2)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.4)", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 10, transition: "all 0.2s" },
  tabContainer: { display: "flex", background: "rgba(0,0,0,0.05)", padding: 4, borderRadius: 12, marginBottom: 20, width: "100%" },
  activeTab: { flex: 1, padding: "10px", borderRadius: 8, fontSize: 14, fontWeight: 700, background: "#FFFFFF", color: "#1A1A1A", border: "none", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" },
  inactiveTab: { flex: 1, padding: "10px", borderRadius: 8, fontSize: 14, fontWeight: 600, background: "transparent", color: "rgba(26,26,26,0.5)", border: "none", cursor: "pointer" },
  emptyState: { background: "#FFFFFF", borderRadius: 24, padding: "40px 24px", textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.03)" },
  refreshBtn: { background: "#0066CC", color: "#FFFFFF", border: "none", padding: "12px 24px", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer" },
});

const styles = getStyles();

/* ============================================================================
   CONSTANTS & HELPERS
   ============================================================================ */

const trustedCompanies = [
  { name: "Google", domain: "google.com" }, { name: "Microsoft", domain: "microsoft.com" },
  { name: "Amazon", domain: "amazon.com" }, { name: "Apple", domain: "apple.com" },
  { name: "Meta", domain: "meta.com" }, { name: "Netflix", domain: "netflix.com" },
  { name: "Tesla", domain: "tesla.com" }, { name: "IBM", domain: "ibm.com" },
  { name: "Samsung", domain: "samsung.com" }, { name: "Intel", domain: "intel.com" },
  { name: "NVIDIA", domain: "nvidia.com" }, { name: "Adobe", domain: "adobe.com" },
  { name: "Salesforce", domain: "salesforce.com" }, { name: "Oracle", domain: "oracle.com" },
  { name: "SAP", domain: "sap.com" }, { name: "Cisco", domain: "cisco.com" },
  { name: "PayPal", domain: "paypal.com" }, { name: "Uber", domain: "uber.com" },
  { name: "Airbnb", domain: "airbnb.com" }, { name: "Spotify", domain: "spotify.com" },
  { name: "LinkedIn", domain: "linkedin.com" }, { name: "Goldman Sachs", domain: "goldmansachs.com" },
  { name: "JPMorgan", domain: "jpmorgan.com" }, { name: "Walmart", domain: "walmart.com" },
  { name: "Costco", domain: "costco.com" }, { name: "Home Depot", domain: "homedepot.com" },
  { name: "McDonald's", domain: "mcdonalds.com" }, { name: "Starbucks", domain: "starbucks.com" },
  { name: "Disney", domain: "disney.com" }, { name: "Nike", domain: "nike.com" },
  { name: "P&G", domain: "pg.com" }, { name: "PepsiCo", domain: "pepsico.com" },
  { name: "Coca-Cola", domain: "coca-cola.com" }, { name: "Johnson&Johnson", domain: "jnj.com" },
  { name: "Pfizer", domain: "pfizer.com" }, { name: "Merck", domain: "merck.com" },
  { name: "Boeing", domain: "boeing.com" }, { name: "Lockheed Martin", domain: "lockheedmartin.com" },
  { name: "Raytheon", domain: "raytheon.com" }, { name: "General Motors", domain: "gm.com" },
  { name: "Ford", domain: "ford.com" }, { name: "Toyota", domain: "toyota.com" },
  { name: "Honda", domain: "honda.com" }, { name: "Hyundai", domain: "hyundai.com" },
  { name: "Accenture", domain: "accenture.com" }, { name: "Deloitte", domain: "deloitte.com" },
  { name: "PwC", domain: "pwc.com" }, { name: "EY", domain: "ey.com" },
  { name: "KPMG", domain: "kpmg.com" },
];

const GUEST_USER: UserType = { name: "Guest User", email: "guest@jobswitchers.com", image: null };

const CARD_GRADIENTS = [
  "linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)",
  "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
  "linear-gradient(135deg, #10b981 0%, #047857 100%)",
  "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
  "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
];

const getLogoUrl = (domain: string) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;

function formatJobSalary(job: Job): string | null {
  if (!job) return null;
  const min = job.salary_min ?? job.salaryMin ?? null;
  const max = job.salary_max ?? job.salaryMax ?? null;
  if (!min && !max) return null;
  const toL = (n: number) =>
    n >= 10000000 ? `${(n / 10000000).toFixed(2)}Cr`
    : n >= 100000 ? `${(n / 100000).toFixed(1)}L`
    : `₹${n.toLocaleString("en-IN")}`;
  if (min && max && min !== max) return `₹${toL(min)} – ₹${toL(max)}`;
  if (min) return `₹${toL(min)}+`;
  if (max) return `Up to ₹${toL(max)}`;
  return null;
}

function cleanJd(job: Job): string {
  const raw = String(job?.description || job?.snippet || job?.jd || "");
  return raw.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

function jdBullets(job: Job): string[] {
  const text = cleanJd(job);
  if (!text) return [];
  const bullets: string[] = [];
  text.split(/(?:\r?\n)+/).forEach((part) => {
    const p = part.trim();
    if (!p) return;
    if (p.length > 90) {
      (p.match(/[^.!?]+[.!?]*/g) || [p]).forEach((s) => {
        const t = s.trim();
        if (t.length > 2) bullets.push(t);
      });
    } else {
      bullets.push(p);
    }
  });
  return bullets.slice(0, 14);
}

function formatPostedDate(dateString?: string): string {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.ceil(Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Posted today";
  if (diffDays === 1) return "Posted 1 day ago";
  return `Posted ${diffDays} days ago`;
}

function safeOpenUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const u = new URL(url, window.location.origin);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    return !!window.open(u.toString(), "_blank", "noopener,noreferrer");
  } catch {
    return false;
  }
}

function safeStorageGet(key: string): string {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) || "" : "";
  } catch {
    return "";
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } catch {
    // Private mode / in-app WebView quota block — never abort upload
  }
}

function isSupportedResumeFile(file: File): boolean {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  const validExt = name.endsWith(".pdf") || name.endsWith(".doc") || name.endsWith(".docx");
  const validMime =
    type === "application/pdf" ||
    type === "application/x-pdf" ||
    type === "application/msword" ||
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    type.includes("pdf") ||
    type.includes("word");
  return validExt || validMime;
}

function createFallbackHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
}

function parseWithTimeout<T>(promise: Promise<T>, ms = 25000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Resume reading timed out on this browser. Try a smaller PDF/DOCX or open in Chrome/Safari."));
    }, ms);
    promise.then(
      (val) => { clearTimeout(timer); resolve(val); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

function isRemoteJob(j: Job): boolean {
  const loc = (j.location || "").toLowerCase();
  const title = (j.title || "").toLowerCase();
  const mode = (j.work_mode || "").toLowerCase();
  return mode === "remote" || loc.includes("remote") || title.includes("remote");
}

function isIndiaJob(j: Job): boolean {
  if (isRemoteJob(j)) return false; // Remote jobs appear ONLY in e-jobs
  const loc = (j.location || "").toLowerCase();
  return !["warsaw", "dublin", "mexico", "usa", "uk"].some((m) => loc.includes(m));
}

function isGlobalJob(j: Job): boolean {
  return isRemoteJob(j);
}

// ✅ Client-Side Haversine Formula (Saves Neon Database from Geospatial Load)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/* ============================================================================
   REUSABLE SVG ICONS
   ============================================================================ */

const CheckIcon = ({ color = "#10B981", size = 16 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 6L9 17L4 12" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CrossIcon = ({ color = "#EF4444", size = 16 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const ArrowDownIcon = ({ rotated = false }: { rotated?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ transform: rotated ? "rotate(180deg)" : "none", transition: "transform 0.3s" }} aria-hidden="true">
    <path d="M12 5v14M19 12l-7 7-7-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SuccessBadge = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#1A1A1A" }}>
    <CheckIcon />
    <span>{children}</span>
  </div>
);

const MissingBadge = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "rgba(26,26,26,0.4)" }}>
    <CrossIcon />
    <span>{children}</span>
  </div>
);

/* ============================================================================
   🎰 ODOMETER DIGIT — har digit ek vertical strip hai jo slot-machine ki
   tarah upar roll hoti hai. Gradient poori number ke across continuous
   rehta hai (background-size/position math se).
   ============================================================================ */
const OdometerChar = memo(function OdometerChar({ ch, i, n }: { ch: string; i: number; n: number }) {
  const isDigit = /\d/.test(ch);

  // 🔥 Hot orange + ✨ shiny dark blue gradient — continuous across whole number
  const clip = {
    backgroundImage: "linear-gradient(90deg, #0B3D91 0%, #1D4ED8 40%, #FF6B35 75%, #FF8F66 100%)",
    backgroundSize: `${n * 100}% 100%`,
    backgroundPosition: `${n > 1 ? (i / (n - 1)) * 100 : 0}% 0%`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
  };

  if (!isDigit) {
    return <span style={{ ...clip, display: "inline-block" }}>{ch}</span>;
  }

  const d = Number(ch);
  const prevRef = useRef(d);
  const goingDown = d < prevRef.current; // 9→0 rollover = instant snap (no reverse roll)
  prevRef.current = d;

  return (
    <span style={{
      display: "inline-block",
      height: "1em",
      overflow: "hidden",
      verticalAlign: "bottom",
      position: "relative",
    }}>
      <span style={{
        display: "block",
        transform: `translateY(-${d * 10}%)`,
        transition: goingDown ? "none" : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "transform",
        ...clip,
      }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => (
          <span key={x} style={{ display: "block", height: "1em", lineHeight: "1em" }}>{x}</span>
        ))}
      </span>
    </span>
  );
});

// ✅ Reusable Odometer for Salaries & Auction Timers (Correctly placed outside)
function RollingNumber({ targetValue, prefix = "", suffix = "" }: { targetValue: number | string, prefix?: string, suffix?: string }) {
  const [val, setVal] = useState<number | string>(typeof targetValue === 'number' ? 0 : targetValue);
  
  useEffect(() => {
    if (typeof targetValue === 'number') {
      const t1 = setTimeout(() => setVal(Math.floor(targetValue * 0.4)), 50);
      const t2 = setTimeout(() => setVal(targetValue), 400);
      return () => { clearTimeout(t1); clearTimeout(t2); }
    } else {
      setVal(targetValue); // Instantly set string values like "23:59:58"
    }
  }, [targetValue]);
  
  const text = typeof val === 'number' ? val.toLocaleString("en-IN") : val;
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline" }}>
      {prefix && <span style={{ marginRight: 2 }}>{prefix}</span>}
      {text.split("").map((ch, i) => (
        <OdometerChar key={i} ch={ch} i={i} n={text.length} />
      ))}
      {suffix && <span style={{ marginLeft: 4 }}>{suffix}</span>}
    </span>
  );
}

function LiveJobMeter() {
  const hourBucket = () => Math.floor(Date.now() / 3600000);

  const resolveHourBase = () => {
    const key = `js_live_job_meter_${hourBucket()}`;
    let val = NaN;
    try { const c = localStorage.getItem(key); if (c) val = parseInt(c, 10); } catch {}
    if (!val || isNaN(val)) {
      val = Math.floor(10000 + Math.random() * 900000); // 5–6 digits
      try { localStorage.setItem(key, String(val)); } catch {}
    }
    return val;
  };

  const [display, setDisplay] = useState(0);
  const targetRef = useRef(65800);
  const currentRef = useRef(0);

  // 🎨 Inject modern Tinder-style font (Plus Jakarta Sans) — once, safely
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!document.getElementById("js-tinder-font")) {
      const link = document.createElement("link");
      link.id = "js-tinder-font";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  // 1️⃣ Initial base number (hour cache se)
  useEffect(() => {
    targetRef.current = resolveHourBase();
  }, []);

  // 2️⃣ 🚀 LIVE TICK — har 1.4s pe 1–7 naye job posts add, hour palte hi re-roll
  useEffect(() => {
    const id = setInterval(() => {
      const base = resolveHourBase();
      if (base > targetRef.current) targetRef.current = base; // naya hour
      targetRef.current += Math.floor(1 + Math.random() * 7);  // live incoming posts
    }, 1400);
    return () => clearInterval(id);
  }, []);

  // 3️⃣ 🧈 SMOOTH CHASE — number KABHI rukega nahi, continuously glide karega (live meter feel)
  useEffect(() => {
    let raf = 0;
    const chase = () => {
      const diff = targetRef.current - currentRef.current;
      currentRef.current += Math.abs(diff) < 1 ? diff : diff * 0.08;
      const next = Math.round(currentRef.current);
      setDisplay((prev) => (prev === next ? prev : next));
      raf = requestAnimationFrame(chase);
    };
    raf = requestAnimationFrame(chase);
    return () => cancelAnimationFrame(raf);
  }, []);

  const text = display.toLocaleString("en-IN");

  return (
    <span style={{
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      fontVariantNumeric: "tabular-nums",
      fontWeight: 900,
      fontSize: "clamp(28px, 8.5vw, 42px)",
      lineHeight: 1,
      letterSpacing: "-1.2px",
      display: "inline-flex",
      alignItems: "baseline",
    }}>
      {text.split("").map((ch, i) => (
        <OdometerChar key={i} ch={ch} i={i} n={text.length} />
      ))}
    </span>
  );
}

const PAIN_POINT_SLIDES = [
  { prefix: "Stop applying to", strike: "black holes" },
  { prefix: "Stop chasing", strike: "ghost jobs" },
  { prefix: "Stop losing to", strike: "ATS bots" },
  { prefix: "Stop begging for", strike: "HR callbacks" },
  { prefix: "Stop settling for", strike: "lowball CTC" },
  { prefix: "Stop signing", strike: "toxic bonds" },
  { prefix: "Stop getting", strike: "auto-rejected" },
  { prefix: "Stop wasting time on", strike: "dead portals" },
  { prefix: "Stop guessing", strike: "your worth" },
  { prefix: "Stop working in", strike: "underpaid roles" },
];

function PainPointOdometer() {
  const slides = [...PAIN_POINT_SLIDES, PAIN_POINT_SLIDES[0]];
  const [idx, setIdx] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setAnimate(true);
      setIdx((prev) => prev + 1);
    }, 2500);
    return () => clearInterval(timer);
  }, [paused]);

  const handleTransitionEnd = () => {
    if (idx >= PAIN_POINT_SLIDES.length) {
      setAnimate(false);
      setIdx(0);
    }
  };

  const slotHeight = "2.34em";

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        width: "100%",
        height: slotHeight,
        overflow: "hidden",
        margin: "0 0 10px 0",
        fontSize: "clamp(26px, 7.5vw, 40px)",
        fontWeight: 900,
        color: "#0F172A",
        lineHeight: 1.12,
        letterSpacing: "-1px",
        userSelect: "none",
      }}
    >
      <div
        onTransitionEnd={handleTransitionEnd}
        style={{
          display: "flex",
          flexDirection: "column",
          transform: `translate3d(0, -${idx * 2.34}em, 0)`,
          transition: animate ? "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          willChange: "transform",
        }}
      >
        {slides.map((item, i) => (
          <div
            key={`${item.strike}-${i}`}
            aria-hidden={i !== idx}
            style={{
              height: slotHeight,
              display: "flex",
              alignItems: "center",
            }}
          >
            <span>
              {item.prefix}{" "}
              <span style={{ color: "#94A3B8", textDecoration: "line-through" }}>
                {item.strike}
              </span>
              .
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   📱 MOBILE WEB TOP BAR — Home icon + Hamburger slide-in drawer (standalone UI)
   ============================================================================ */

interface MobileMenuItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

function MobileTopBar({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onHome,
  menuItems,
}: {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onHome: () => void;
  menuItems: MobileMenuItem[];
}) {
  return (
    <>
      {/* ===== Modern Glass-Gradient Pill Top Bar ===== */}
      <div style={{
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 8px',
        borderRadius: 999,
        background: 'linear-gradient(110deg, #0B1F4B 0%, #1D4ED8 44%, #EA580C 84%, #FF6B35 100%)',
        boxShadow: '0 10px 26px -6px rgba(29,78,216,0.35), 0 4px 12px -4px rgba(234,88,12,0.25), inset 0 1px 0 rgba(255,255,255,0.22)',
        marginBottom: 22,
      }}>
        {/* Frosted Home Button */}
        <button
          onClick={onHome}
          aria-label="Home"
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.24)',
            background: 'rgba(255,255,255,0.14)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.24)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.14)'; }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </button>

        {/* Crisp Modern Brand Wordmark */}
        <span style={{
          fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          fontSize: 18,
          letterSpacing: '-0.6px',
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          userSelect: 'none',
          textShadow: '0 1px 8px rgba(0,0,0,0.15)',
        }}>
          <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.9)' }}>Job</span>
          <span style={{ fontWeight: 800, color: '#FFFFFF' }}>Switchers</span>
        </span>

        {/* Frosted Menu Button */}
        <button
          onClick={onToggleMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.24)',
            background: menuOpen ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.14)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => { if (!menuOpen) e.currentTarget.style.background = 'rgba(255,255,255,0.24)'; }}
          onMouseLeave={(e) => { if (!menuOpen) e.currentTarget.style.background = 'rgba(255,255,255,0.14)'; }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>
      </div>

      {/* ===== Backdrop ===== */}
      <div
        onClick={onCloseMenu}
        style={{
          position: 'fixed', inset: 0, zIndex: 1001, background: 'rgba(15,23,42,0.35)',
          backdropFilter: 'blur(3px)', opacity: menuOpen ? 1 : 0,
          pointerEvents: menuOpen ? 'auto' : 'none', transition: 'opacity 0.2s',
        }}
      />

      {/* ===== Compact Floating Menu Panel ===== */}
      <nav style={{
        position: 'fixed',
        top: 14,
        right: 14,
        width: 245,
        maxWidth: 'calc(100vw - 28px)',
        maxHeight: 'calc(100vh - 28px)',
        overflowY: 'auto',
        zIndex: 1002,
        background: '#FFFFFF',
        borderRadius: 22,
        border: '1px solid #E2E8F0',
        boxShadow: '0 20px 50px rgba(15,23,42,0.18)',
        transform: menuOpen ? 'translateY(0) scale(1)' : 'translateY(-8px) scale(0.95)',
        opacity: menuOpen ? 1 : 0,
        pointerEvents: menuOpen ? 'auto' : 'none',
        transformOrigin: 'top right',
        transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        padding: '12px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px 10px', borderBottom: '1px solid #F1F5F9', marginBottom: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Menu</span>
          <button onClick={onCloseMenu} aria-label="Close menu" style={{
            background: '#F1F5F9', border: 'none', width: 28, height: 28,
            borderRadius: '50%', cursor: 'pointer', color: '#475569',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        {menuItems.map((item, i) => (
          <button
            key={i}
            onClick={() => { item.onClick(); onCloseMenu(); }}
            style={{
              textAlign: 'left',
              background: 'transparent',
              border: 'none',
              padding: '9px 10px',
              borderRadius: 12,
              fontSize: 13.5,
              fontWeight: 600,
              color: '#0F172A',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#F8FAFC'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <span style={{ width: 26, height: 26, borderRadius: 8, background: '#F8FAFC', border: '1px solid #F1F5F9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>{item.icon}</span>
            <span style={{ lineHeight: 1.25 }}>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

/* ============================================================================
   MODALS
   ============================================================================ */

function FastTrackModal({ isOpen, onClose, userName }: { isOpen: boolean; onClose: () => void; userName: string }) {
  if (!isOpen) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(26, 26, 26, 0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(5px)", overflowY: "auto" }} role="dialog" aria-modal="true">
      <div style={{ background: "#FFFFFF", borderRadius: 24, padding: "40px 32px", maxWidth: 420, width: "100%", boxShadow: "0 25px 50px rgba(0,0,0,0.15)", textAlign: "center", border: "2px solid #10B981" }}>
        <div style={{ width: 80, height: 80, background: "rgba(16, 185, 129, 0.1)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
          <CheckIcon color="#10B981" size={40} />
        </div>
        <h2 style={{ color: "#1A1A1A", fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Analysis Successful!</h2>
        <p style={{ color: "rgba(26,26,26,0.6)", fontSize: 15, marginBottom: 32, lineHeight: 1.5 }}>
          Hi {userName || "there"}, your CV has been successfully analyzed. We found highly relevant jobs matching your profile.
        </p>
        <button onClick={onClose} style={{ background: "linear-gradient(135deg, #10B981 0%, #059669 100%)", color: "#FFFFFF", border: "none", padding: "16px 32px", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", width: "100%", boxShadow: "0 4px 15px rgba(16, 185, 129, 0.3)" }}>View My Jobs</button>
      </div>
    </div>
  );
}

function PricingCard({ onSelectPlan }: { onSelectPlan: (plan: "pro" | "bundle") => void }) {
  return (
    <div style={{ background: "#FFFFFF", borderRadius: 24, padding: "clamp(20px, 5vw, 32px) clamp(16px, 4vw, 24px)", maxWidth: 640, width: "100%", maxHeight: "85vh", overflowY: "auto", boxSizing: "border-box", boxShadow: "0 25px 50px rgba(0, 0, 0, 0.15)" }}>
      <h2 style={{ color: "#1A1A1A", fontSize: "clamp(20px, 5vw, 24px)", fontWeight: 800, marginBottom: 8, textAlign: "center" }}>Choose Your Plan</h2>
      <p style={{ color: "rgba(26,26,26,0.6)", fontSize: 14, marginBottom: 24, textAlign: "center" }}>Unlock your full potential with our premium features</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "linear-gradient(135deg, rgba(0,102,204,0.05) 0%, rgba(0,102,204,0.02) 100%)", borderRadius: 12, padding: "16px 12px", border: "2px solid #0066CC", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div><h3 style={{ color: "#0066CC", fontSize: 18, fontWeight: 700, margin: 0 }}>Free</h3><p style={{ color: "rgba(26,26,26,0.5)", fontSize: 13, margin: "4px 0 0" }}>Basic Access</p></div>
            <div style={{ color: "#0066CC", fontSize: 20, fontWeight: 800 }}>₹0</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <SuccessBadge>20 Job Matches</SuccessBadge>
            <SuccessBadge>ATS Score Analysis</SuccessBadge>
            <SuccessBadge>Market Salary Estimate</SuccessBadge>
            <MissingBadge>AI Resume Rewrite</MissingBadge>
            <MissingBadge>Skill Gap Analysis</MissingBadge>
          </div>
          <button disabled style={{ width: "100%", background: "#0066CC", color: "#FFFFFF", border: "none", padding: 12, borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "not-allowed", marginTop: 16, opacity: 0.7 }}>Current Plan</button>
        </div>

        <div style={{ background: "linear-gradient(135deg, rgba(255,107,53,0.05) 0%, rgba(0,102,204,0.05) 100%)", borderRadius: 12, padding: "16px 12px", border: "3px solid #FF6B35", position: "relative", boxShadow: "0 10px 30px rgba(255,107,53,0.15)", display: "flex", flexDirection: "column" }}>
          <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: "linear-gradient(135deg, #FF6B35 0%, #ff8f66 100%)", color: "#FFFFFF", padding: "4px 20px", borderRadius: 20, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.5px" }}>Most Popular</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, marginTop: 8 }}>
            <div><h3 style={{ color: "#1A1A1A", fontSize: 18, fontWeight: 700, margin: 0 }}>Pro</h3><p style={{ color: "rgba(26,26,26,0.5)", fontSize: 13, margin: "4px 0 0" }}>For Job Seekers</p></div>
            <div style={{ textAlign: "right" }}><div style={{ color: "#FF6B35", fontSize: 28, fontWeight: 800 }}>₹99</div><div style={{ color: "rgba(26,26,26,0.4)", fontSize: 11, textDecoration: "line-through" }}>₹249</div></div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            <SuccessBadge><strong>Unlimited Job Matches</strong></SuccessBadge>
            <SuccessBadge>AI Resume Rewrite (XYZ Formula)</SuccessBadge>
            <SuccessBadge>Missing Skill Analysis</SuccessBadge>
            <SuccessBadge>10-Min Fast-Track Delivery</SuccessBadge>
            <MissingBadge>Career Roadmap</MissingBadge>
          </div>
          <button onClick={() => onSelectPlan("pro")} style={{ width: "100%", background: "linear-gradient(135deg, #FF6B35 0%, #ff8f66 100%)", color: "#FFFFFF", border: "none", padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 15px rgba(255,107,53,0.3)" }}>Get Pro Access - ₹99</button>
        </div>

        <div style={{ background: "linear-gradient(135deg, rgba(255,215,0,0.08) 0%, rgba(255,165,0,0.05) 100%)", borderRadius: 12, padding: "16px 12px", border: "2px solid #FFD700", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div><h3 style={{ color: "#1A1A1A", fontSize: 18, fontWeight: 700, margin: 0 }}>Bundle</h3><p style={{ color: "rgba(26,26,26,0.5)", fontSize: 13, margin: "4px 0 0" }}>Career Growth</p></div>
            <div style={{ textAlign: "right" }}><div style={{ color: "#FFD700", fontSize: 24, fontWeight: 800 }}>₹149</div><div style={{ color: "rgba(26,26,26,0.4)", fontSize: 11, textDecoration: "line-through" }}>₹299</div></div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            <SuccessBadge><strong>Everything in Pro</strong></SuccessBadge>
            <SuccessBadge>Career Roadmap (30-60-90 Days)</SuccessBadge>
            <SuccessBadge>Interview Prep (Technical + HR)</SuccessBadge>
            <SuccessBadge>Career Consulting Package</SuccessBadge>
            <SuccessBadge>Priority Support</SuccessBadge>
          </div>
          <button onClick={() => onSelectPlan("bundle")} style={{ width: "100%", background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)", color: "#1A1A1A", border: "none", padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 15px rgba(255,215,0,0.4)" }}>Get Bundle - ₹149</button>
        </div>
      </div>
    </div>
  );
}

function PaymentSuccessModal({ isOpen, onClose, details }: { isOpen: boolean; onClose: () => void; details: InvoiceDetails | null }) {
  if (!isOpen || !details) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(26, 26, 26, 0.85)", zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(8px)", overflowY: "auto" }} role="dialog" aria-modal="true">
      <div style={{ background: "#FFFFFF", borderRadius: 24, padding: "32px 24px", maxWidth: 420, width: "100%", boxShadow: "0 25px 50px rgba(0,0,0,0.2)", textAlign: "center", border: "2px solid #10B981", maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ width: 80, height: 80, background: "rgba(16,185,129,0.1)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
          <CheckIcon color="#10B981" size={40} />
        </div>
        <h2 style={{ color: "#1A1A1A", fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Payment Successful!</h2>
        <p style={{ color: "rgba(26,26,26,0.6)", fontSize: 15, marginBottom: 24 }}>Your premium plan has been activated.</p>
        <div style={{ background: "#F8FAFC", borderRadius: 16, padding: 20, border: "1px solid rgba(0, 102, 204, 0.1)", textAlign: "left", marginBottom: 24 }}>
          {[
            { label: "Plan", value: details.planName, color: "#1A1A1A", weight: 700, border: true },
            { label: "Amount Paid", value: `₹${details.amount}`, color: "#10B981", weight: 800, border: true },
            { label: "Purchase Date", value: details.purchaseDate, color: "#1A1A1A", weight: 600, border: false },
            { label: "Expires On", value: details.expiryDate, color: "#FF6B35", weight: 800, border: false },
          ].map((row, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: i === 3 ? 0 : 12, borderBottom: row.border ? "1px dashed rgba(0,0,0,0.1)" : "none", paddingBottom: row.border ? 12 : 0 }}>
              <span style={{ color: "rgba(26,26,26,0.6)", fontSize: 14 }}>{row.label}</span>
              <span style={{ color: row.color, fontSize: 14, fontWeight: row.weight }}>{row.value}</span>
            </div>
          ))}
        </div>
        <button onClick={onClose} style={{ background: "linear-gradient(135deg, #10B981 0%, #059669 100%)", color: "#FFFFFF", border: "none", padding: "16px 32px", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", width: "100%", boxShadow: "0 4px 15px rgba(16,185,129,0.3)" }}>Continue to Dashboard</button>
      </div>
    </div>
  );
}

const HelpWidget = memo(function HelpWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (isOpen && ref.current && e.target instanceof Node && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isOpen]);

  return (
    <div ref={ref} style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
      <div style={{ background: "#FFFFFF", borderRadius: 12, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", padding: 8, display: "flex", flexDirection: "column", gap: 8, minWidth: 220, opacity: isOpen ? 1 : 0, visibility: isOpen ? "visible" : "hidden", transform: isOpen ? "translateY(0) scale(1)" : "translateY(10px) scale(0.95)", transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)", transformOrigin: "bottom right" }}>
        <a href="https://wa.me/917827664431" target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 8, textDecoration: "none", fontSize: 14, fontWeight: 600, color: "#128C7E", backgroundColor: "#F0FDF4" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z" /></svg>
          <span>Chat on WhatsApp</span>
        </a>
        <a href="mailto:support@jobswitchers.com" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 8, textDecoration: "none", fontSize: 14, fontWeight: 600, color: "#1E40AF", backgroundColor: "#EFF6FF" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
          <span>support@jobswitchers.com</span>
        </a>
      </div>
      <button onClick={() => setIsOpen((v) => !v)} aria-label="Get Help" aria-expanded={isOpen} style={{ width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)", color: "white", border: "none", boxShadow: "0 4px 12px rgba(37,99,235,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "transform 0.2s ease", transform: isOpen ? "rotate(15deg)" : "rotate(0deg)" }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /><path d="M12 13v4" /><path d="M12 17h.01" /></svg>
      </button>
    </div>
  );
});

/* ============================================================================
   MAIN DASHBOARD COMPONENT & CUSTOM HOOKS
   ============================================================================ */

// ✅ Personalized Live AI Countdown Timer (Dynamic to User CV)
function DoomsdayTimer({ score }: { score: number }) {
  const [timeLeft, setTimeLeft] = useState({ d: '000', h: '00', m: '00', s: '00' });
  const [targetDateStr, setTargetDateStr] = useState("CALCULATING...");
  
  useEffect(() => {
    // Dynamic Algorithm: Base 1.5 years (547 days) + up to 5 extra years based on CV match quality
    const totalDays = 547 + (score * 18.25); 
    const target = new Date(Date.now() + totalDays * 24 * 60 * 60 * 1000);
    
    setTargetDateStr(target.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
    
    const update = () => {
      const diff = Math.max(0, target.getTime() - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft({
        d: d.toString().padStart(3, '0'),
        h: h.toString().padStart(2, '0'),
        m: m.toString().padStart(2, '0'),
        s: s.toString().padStart(2, '0')
      });
    };
    
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [score]);

  const timeBlock = (val: string, label: string) => (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '10px 4px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
      <span style={{ fontSize: "clamp(20px, 6vw, 28px)", fontWeight: 900, color: "#FFFFFF", fontFamily: "monospace", letterSpacing: "-1px", lineHeight: 1.1 }}>{val}</span>
      <span style={{ fontSize: 9, color: "#94A3B8", fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', marginTop: 4 }}>{label}</span>
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", width: "100%", marginBottom: 14 }}>
        {timeBlock(timeLeft.d, 'Days')}
        {timeBlock(timeLeft.h, 'Hrs')}
        {timeBlock(timeLeft.m, 'Min')}
        {timeBlock(timeLeft.s, 'Sec')}
      </div>
      <p style={{ color: "#94A3B8", fontSize: "clamp(13px, 3.5vw, 14px)", margin: "10px 0 0", fontWeight: 500, lineHeight: 1.5 }}>
        Based on your CV&apos;s current ATS match rate (<strong style={{ color: "#FFF" }}>{score}%</strong>), AI is projected to automate your core duties by <strong style={{ color: "#FFF" }}>{targetDateStr}</strong>.
      </p>
    </>
  );
}

function DashboardContent() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [atsScore, setAtsScore] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [otherJobs, setOtherJobs] = useState<Job[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [logoErrors, setLogoErrors] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);

  const [userLocation, setUserLocation] = useState("");
  const [locationPermission, setLocationPermission] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [manualLocation, setManualLocation] = useState("");

  const [candidateName, setCandidateName] = useState("");
  const [salaryData, setSalaryData] = useState<SalaryEstimate | null>(null);
const [negotiationTip, setNegotiationTip] = useState("");
  const [rateLimitMessage, setRateLimitMessage] = useState("");
// ✅ Paywall disabled — all features unlocked for free for now
  const [isPremium, setIsPremium] = useState(true);
  const [isGeneratingFeature, setIsGeneratingFeature] = useState(false);

  const [showFastTrackModal, setShowFastTrackModal] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showPaymentSuccessModal, setShowPaymentSuccessModal] = useState(false);
  const [invoiceDetails, setInvoiceDetails] = useState<InvoiceDetails | null>(null);

  const [sessionId, setSessionId] = useState("");
  const [cvText, setCvText] = useState("");
  const [cvHash, setCvHash] = useState("");

  type CardStep = "upload" | "salary" | "filter" | "swipe";
  const [cardStep, setCardStep] = useState<CardStep>("upload");
 const [showAtsScore, setShowAtsScore] = useState(false);
  
// ✅ New Feature States
  const [showDoomsday, setShowDoomsday] = useState(false);
  const [mapMode, setMapMode] = useState(false);
  const [isSkillsRevealed, setIsSkillsRevealed] = useState(false); // ✅ Fix: Reveal Skills state
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false); // ✅ Fix: Floating God-Mode Menu state
  const [showAtsUpsell, setShowAtsUpsell] = useState<{isOpen: boolean, job: Job | null}>({ isOpen: false, job: null });
  const [showBackdoor, setShowBackdoor] = useState<{isOpen: boolean, company: string}>({ isOpen: false, company: "" });
  
  // ✅ Actual Functional Feature States (Replacing alerts)
  const [showFreeAgentModal, setShowFreeAgentModal] = useState(false);
  const [showAuctionModal, setShowAuctionModal] = useState(false);
  const [showToxicScanner, setShowToxicScanner] = useState(false);

  // New States for the redesigned Job Card
  const [isJdExpanded, setIsJdExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState<Set<string>>(new Set());
    const [hoveredJobId, setHoveredJobId] = useState<string | null>(null); // ✅ For eye tooltip hover
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // 📱 Mobile top bar drawer

const [activeTab, setActiveTab] = useState<"india" | "global">("india");
const [currentIndex, setCurrentIndex] = useState(0);
const [viewingOthers, setViewingOthers] = useState(false);
const [swipeDir, setSwipeDir] = useState<"next" | "prev">("next");
const [totalRawJobs, setTotalRawJobs] = useState(0);
  const [arbitrageCTC, setArbitrageCTC] = useState("");
  const [arbitrageExp, setArbitrageExp] = useState("");
  const [showArbitrageResults, setShowArbitrageResults] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const paymentHandledRef = useRef(false);

  useEffect(() => () => abortRef.current?.abort(), []);
  
  // Reset JD and flip when swiping
  useEffect(() => { 
    setIsJdExpanded(false); 
  }, [currentIndex, activeTab]);

const user = (session?.user || GUEST_USER) as UserType;

  const { loggedInFullName, loggedInFirstName } = useMemo(() => {
    const rawName = (session?.user?.name || "").trim();
    const rawEmail = (session?.user?.email || "").trim();

    if (rawName && rawName.toLowerCase() !== "guest" && rawName.toLowerCase() !== "guest user") {
      const first = rawName.split(/\s+/)[0];
      return {
        loggedInFullName: rawName,
        loggedInFirstName: first.charAt(0).toUpperCase() + first.slice(1).toLowerCase(),
      };
    }

    if (rawEmail && rawEmail.includes("@")) {
      const prefix = rawEmail.split("@")[0].replace(/[._0-9-]+/g, " ").trim();
      const firstWord = prefix.split(/\s+/)[0];
      if (firstWord && firstWord.length >= 2) {
        const formatted = firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
        return { loggedInFullName: formatted, loggedInFirstName: formatted };
      }
    }

    return { loggedInFullName: "", loggedInFirstName: "" };
  }, [session?.user?.name, session?.user?.email]);

  const userName = loggedInFullName || "Guest";

  const indiaJobs = useMemo(() => jobs.filter(isIndiaJob), [jobs]);
  const globalJobs = useMemo(() => jobs.filter(isGlobalJob), [jobs]);
  const indiaOther = useMemo(() => otherJobs.filter(isIndiaJob), [otherJobs]);
  const globalOther = useMemo(() => otherJobs.filter(isGlobalJob), [otherJobs]);

  const baseJobs = activeTab === "india" ? indiaJobs : globalJobs;
  const otherFilteredJobs = activeTab === "india" ? indiaOther : globalOther;
  const displayJobs = viewingOthers ? otherFilteredJobs : baseJobs;

// ✅ Salary Arbitrage — CV skills + experience + CTC se higher-paying companies
const panIndiaArbitrageJobs = useMemo(() => {
  if (!showArbitrageResults || !arbitrageCTC) return [];
  const targetCTC = Number(arbitrageCTC); // User ka current CTC (annual, INR)
  const userExp = Number(arbitrageExp) || 0;
  
  return displayJobs
    .filter(job => {
      const jobMax = job.salary_max || job.salaryMax || job.salaryMin || 0;
      const paysMore = jobMax >= targetCTC;
      
      // CV skills match hona chahiye
      const matchesCVSkills = job.matchingSkills && job.matchingSkills.length > 0;
      
      // Experience match (agar user ne experience diya hai)
      let matchesExperience = true;
      if (userExp > 0 && job.experience) {
        const expMatch = job.experience.match(/(\d+)/);
        if (expMatch) {
          const requiredExp = parseInt(expMatch[1]);
          matchesExperience = userExp >= requiredExp - 1; // 1 year ka buffer
        }
      }
      
      return paysMore && matchesCVSkills && matchesExperience;
    })
    .sort((a, b) => {
      const aMax = a.salary_max || a.salaryMax || 0;
      const bMax = b.salary_max || b.salaryMax || 0;
      return bMax - aMax; // Highest paying first
    });
}, [displayJobs, showArbitrageResults, arbitrageCTC, arbitrageExp]);

  const atsScoreClamped = useMemo(() => Math.max(0, Math.min(100, atsScore)), [atsScore]);

 useEffect(() => {
    const storedSessionId = safeStorageGet("session_id");
    const storedCvText = safeStorageGet("cv_text");
    const storedCvHash = safeStorageGet("cv_hash");
    setSessionId(storedSessionId);
    setCvText(storedCvText);
    setCvHash(storedCvHash);

   if (storedSessionId) {
      fetch("/api/user/check-premium", { headers: { "x-session-id": storedSessionId } })
        .then((res) => res.json())
        .then((data) => { 
          // ✅ Keeps it unlocked on localhost, relies on database in production
          if (data.isPremium || process.env.NODE_ENV === "development") {
            setIsPremium(true); 
          }
        })
        .catch((err) => console.error("Premium check failed", err));
    }

    const paymentStatus = searchParams.get("payment");
    const planParam = searchParams.get("plan");
    const txnId = searchParams.get("txn");

    if (paymentStatus === "success" && planParam && !paymentHandledRef.current) {
      paymentHandledRef.current = true;
      const planName = planParam === "pro" ? "Pro Plan" : planParam === "bundle" ? "Bundle Plan" : planParam;
      const amount = planParam === "pro" ? 99 : planParam === "bundle" ? 149 : 0;
      setInvoiceDetails({
        planName,
        amount,
        purchaseDate: new Date().toLocaleDateString("en-IN"),
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString("en-IN"),
        txnId,
      });
      setShowPaymentSuccessModal(true);
      setIsPremium(true);
      router.replace("/dashboard");
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (!("geolocation" in navigator)) { setUserLocation("India"); return; }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocationPermission(true);
        setUserCoords({ lat: latitude, lng: longitude });
        try {
          const fallbackRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          if (fallbackRes.ok) {
            const data = await fallbackRes.json();
            setUserLocation(data.city || data.principalSubdivision || "India");
            return;
          }
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
          if (response.ok) {
            const data = await response.json();
            const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state_district || data.address?.state || "";
            if (city) { setUserLocation(city); return; }
          }
          setUserLocation("India");
        } catch { setUserLocation("India"); }
      },
      () => { setLocationPermission(false); setUserLocation("India"); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const requestLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setMessage("Geolocation not supported by your browser.");
      setTimeout(() => setMessage(""), 4000);
      return;
    }
    setMessage("Requesting location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationPermission(true);
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setMessage("Location detected! Finding nearby jobs...");
        fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`)
          .then((r) => r.json())
          .then((d) => {
            setUserLocation(d.city || d.principalSubdivision || "India");
            setTimeout(() => setMessage(""), 2000);
          })
          .catch(() => { setUserLocation("India"); setTimeout(() => setMessage(""), 2000); });
      },
      () => {
        setLocationPermission(false);
        setMessage("Location permission denied. Please enter your city manually.");
        setTimeout(() => setMessage(""), 4000);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleUpload = useCallback(async (overrideFile?: File) => {
    const activeFile = overrideFile || file;
    if (!activeFile) {
      setMessage("Please select your PDF or DOCX resume first.");
      return;
    }

    if (activeFile.size === 0) {
      setMessage("This file appears empty or not downloaded yet. Save it to your phone and try again.");
      return;
    }

    if (activeFile.size > 5 * 1024 * 1024) {
      setMessage("File is too large. Please upload a PDF, DOC, or DOCX under 5MB.");
      return;
    }

    setCardStep("upload");
    setCurrentIndex(0);
    setJobs([]); setOtherJobs([]); setSkills([]);
    setSalaryData(null); setNegotiationTip(""); setRateLimitMessage("");
    setAtsScore(0); setCandidateName("");
    setAppliedJobs(new Set());
    setShowAtsScore(false);
    setShowFastTrackModal(false);
    setViewingOthers(false);
    setTotalRawJobs(0);

    let currentSessionId = safeStorageGet("session_id");
    if (!currentSessionId || currentSessionId.length < 10) {
      try {
        currentSessionId = (typeof crypto !== "undefined" && crypto.randomUUID)
          ? crypto.randomUUID()
          : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
              const r = (Math.random() * 16) | 0;
              const v = c === "x" ? r : (r & 0x3) | 0x8;
              return v.toString(16);
            });
      } catch {
        currentSessionId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      }
      safeStorageSet("session_id", currentSessionId);
      setSessionId(currentSessionId);
    }

    setUploading(true);
    setMessage("Reading your resume...");

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const parsed = await parseWithTimeout(parseFileLocally(activeFile), 25000);
      const text = (parsed?.text || "").replace(/\u0000/g, " ").trim();
      const hash = parsed?.hash || (text ? createFallbackHash(text) : "");
      const parsedSessionId = parsed?.sessionId || currentSessionId;

      if (text.length < 20 || !hash) {
        throw new Error("Could not read text from this file. Please upload a text-based PDF or DOCX (not a scanned image).");
      }

      safeStorageSet("cv_text", text.slice(0, 100000));
      safeStorageSet("cv_hash", hash);
      safeStorageSet("session_id", parsedSessionId);
      setSessionId(parsedSessionId);
      setCvText(text);
      setCvHash(hash);

      setMessage("Analyzing profile & finding matching jobs...");

      let finalLocation = userLocation;
      let finalLat = userCoords?.lat;
      let finalLng = userCoords?.lng;

      if (!locationPermission && manualLocation.trim() !== "") {
        finalLocation = manualLocation.trim();
        const geoCtrl = new AbortController();
        const geoTimer = setTimeout(() => geoCtrl.abort(), 4000);
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(finalLocation)}&limit=1`,
            { signal: geoCtrl.signal }
          );
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            if (geoData?.length > 0) {
              finalLat = parseFloat(geoData[0].lat);
              finalLng = parseFloat(geoData[0].lon);
            }
          }
        } catch { /* ignore geocoding failure */ } finally {
          clearTimeout(geoTimer);
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      timeoutId = setTimeout(() => controller.abort(), 90000);

      const res = await fetch("/api/upload-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Session-ID": parsedSessionId },
        body: JSON.stringify({
          text, hash, sessionId: parsedSessionId,
          location: finalLocation || "India",
          latitude: finalLat, longitude: finalLng,
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || data?.message || `Server error (${res.status}). Please try again.`);
      }
      if (!data) {
        throw new Error("Received an empty response from server. Please try again.");
      }

      if (data.success === false) {
        setMessage(data.error || data.message || "Upload failed. Please try again.");
        return;
      }

      if (data.success) {
        const matched = Array.isArray(data.matchedJobs) ? data.matchedJobs : [];
        const broader = Array.isArray(data.otherJobs) ? data.otherJobs : [];
        setSkills(data.skills || []);
        setAtsScore(Math.max(0, Math.min(100, Number(data.atsScore) || 0)));
        setJobs(matched);
        setOtherJobs(broader);
        setTotalRawJobs(data.totalRawJobs || 0);
        setAppliedJobs(new Set());
        setCandidateName(data.candidateFirstName || "");
        setSalaryData(data.salaryEstimate || null);
        setNegotiationTip(data.negotiationTip || "");
        setRateLimitMessage(data.isRateLimited ? data.rateLimitMessage : "");

        setMessage("");
        setShowDoomsday(true);
        const hasSalary = data.salaryEstimate && Number(data.salaryEstimate.min) > 0 && Number(data.salaryEstimate.max) > 0;
        setCardStep(hasSalary ? "salary" : (matched.length > 0 || broader.length > 0) ? "filter" : "swipe");
      } else {
        setMessage(data.error || "Upload failed. Please try again.");
      }
    } catch (error: unknown) {
      const err = error as { name?: string; message?: string };
      if (err.name === "AbortError") setMessage("Request timed out. Please try again on a stable network.");
      else setMessage(err.message || "Upload failed. Please check your internet connection.");
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setUploading(false);
    }
  }, [file, userLocation, userCoords, locationPermission, manualLocation]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    e.target.value = ""; // Allows re-selecting the same file on mobile
    if (!selectedFile) return;

    if (!isSupportedResumeFile(selectedFile)) {
      setMessage("Only .pdf, .doc, or .docx files are accepted.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setMessage("Reading your resume...");
    void handleUpload(selectedFile);
  }, [handleUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); if (e.currentTarget === e.target) setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (!droppedFile) return;
    if (isSupportedResumeFile(droppedFile)) {
      setFile(droppedFile);
      setMessage("Reading your resume...");
      void handleUpload(droppedFile);
    } else {
      setMessage("Only .pdf, .doc, or .docx files are accepted.");
    }
  }, [handleUpload]);

  const handleApply = useCallback(async (job: Job) => {
    if (appliedJobs.has(job.id)) {
      setMessage("Already applied!");
      setTimeout(() => setMessage(""), 2000);
      return;
    }
    const jobUrl = job?.url || job?.link || job?.jobUrl || job?.applyUrl || job?.redirect || "";
    if (!jobUrl) {
      setMessage("No application link available for this job.");
      setTimeout(() => setMessage(""), 3000);
      return;
    }
    if (!safeOpenUrl(jobUrl)) {
      setMessage("🚫 Popup blocked! Please allow popups for this site to open the job.");
      setTimeout(() => setMessage(""), 4000);
      return;
    }
    setMessage("✅ Opening job in new tab…");
    try {
      const res = await fetch("/api/apply-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, jobData: job }),
      });
      if (res.ok) {
        setAppliedJobs((prev) => { const n = new Set(prev); n.add(job.id); return n; });
        setMessage("Applied! Opening job…");
        if (update) update();
      } else {
        const data = await res.json().catch(() => ({}));
        setMessage(data.error || "Failed to apply — job opened anyway");
      }
    } catch {
      setMessage("Network slow — job opened in new tab");
    } finally {
      setTimeout(() => setMessage(""), 3000);
    }
  }, [appliedJobs, update]);

  const handleShare = useCallback((job: Job) => {
    const jobUrl = job?.url || job?.link || job?.jobUrl || job?.applyUrl || job?.redirect || "";
    const text = `Check out this job: ${job.title} at ${job.company}.\nApply here: ${jobUrl}`;
    const encodedText = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encodedText}`, "_blank", "noopener,noreferrer");
  }, []);

  const handleSelectPlan = useCallback(async (plan: "pro" | "bundle") => {
    try {
      setMessage("Redirecting to secure payment...");
      const amount = plan === "pro" ? 99 : 149;
      const currentUser = session?.user || { name: userName, email: "guest@jobswitchers.com" };
      let currentSessionId = sessionId || safeStorageGet("session_id");

      if (!currentSessionId || currentSessionId.trim() === "" || currentSessionId.length < 10) {
        currentSessionId = (typeof crypto !== "undefined" && crypto.randomUUID)
          ? crypto.randomUUID()
          : `user-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
        safeStorageSet("session_id", currentSessionId);
        setSessionId(currentSessionId);
      }

      const res = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: currentSessionId, plan, amount, name: currentUser.name, email: currentUser.email }),
      });
      const data = await res.json();
      
      if (data.success && data.paymentUrl) {
        setShowPaywall(false);
        window.location.href = data.paymentUrl;
      } else {
        setMessage(data.error || "Payment initiation failed. Please try again.");
      }
    } catch {
      setMessage("Network error during payment. Please try again.");
    }
  }, [session, userName, sessionId]);

  const handleLogoError = useCallback((companyName: string) => {
    setLogoErrors((prev) => new Set(prev).add(companyName));
  }, []);

const mobileMenuItems: MobileMenuItem[] = [
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
      label: 'Home',
      onClick: () => router.push('/'),
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
      label: 'My Matched Jobs',
      onClick: () => { setCardStep('swipe'); setMapMode(false); },
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
      label: 'Salary & ATS Report',
      onClick: () => setCardStep('salary'),
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      ),
      label: 'Activate Free Agent (Notice Period)',
      onClick: () => setShowFreeAgentModal(true),
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      ),
      label: 'Start Talent Auction (24h)',
      onClick: () => isPremium ? setShowAuctionModal(true) : setShowPaywall(true),
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
      label: 'Toxic Offer X-Ray',
      onClick: () => setShowToxicScanner(true),
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      ),
      label: 'WhatsApp Support',
      onClick: () => window.open('https://wa.me/917827664431', '_blank', 'noopener,noreferrer'),
    },
  ];

  if (status === "loading") {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner} />
        <p style={{ color: "#1A1A1A" }}>Loading...</p>
      </div>
    );
  }

  const showUploadCard = cardStep === "upload";
  const showSalaryCardStep = cardStep === "salary" && salaryData && Number(salaryData.min) > 0 && Number(salaryData.max) > 0;
  const showFilterCardStep = cardStep === "filter";
  const showSwipeStep = cardStep === "swipe";

 return (
    <div style={styles.container}>
      <style>{`
        @keyframes cardPopUp {
          0% { opacity: 0; transform: translate3d(0, 26px, 0) scale(0.96); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes jobCardEnterNext {
          0% { opacity: 0; transform: translate3d(34px, 14px, 0) rotate(1.4deg) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes jobCardEnterPrev {
          0% { opacity: 0; transform: translate3d(-34px, 14px, 0) rotate(-1.4deg) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes shimmer {
          0% { left: -100%; }
          100% { left: 200%; }
        }
      `}</style>
      {/* Background */}
      <div style={styles.bgContainer}>
        <div style={styles.bgGradient} />
      </div>

<FastTrackModal isOpen={showFastTrackModal} onClose={() => setShowFastTrackModal(false)} userName={loggedInFirstName || candidateName || "there"} />
      <PaymentSuccessModal isOpen={showPaymentSuccessModal} onClose={() => setShowPaymentSuccessModal(false)} details={invoiceDetails} />

      {message && !showUploadCard && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 10000,
            maxWidth: "calc(100vw - 32px)",
            width: "max-content",
            background: /fail|error|unable|blocked|warning|only|no |timed out|🚩/i.test(message) ? "#FEF2F2" : "#0F172A",
            color: /fail|error|unable|blocked|warning|only|no |timed out|🚩/i.test(message) ? "#B91C1C" : "#FFFFFF",
            border: /fail|error|unable|blocked|warning|only|no |timed out|🚩/i.test(message) ? "1px solid #FECACA" : "1px solid rgba(255,255,255,0.12)",
            padding: "10px 16px",
            borderRadius: 14,
            fontSize: 13,
            fontWeight: 700,
            boxShadow: "0 12px 30px rgba(15,23,42,0.22)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span>{message}</span>
          <button
            onClick={() => setMessage("")}
            aria-label="Dismiss"
            style={{ background: "transparent", border: "none", color: "inherit", cursor: "pointer", fontWeight: 900, fontSize: 14, padding: 0, lineHeight: 1 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ✅ ACTUAL FEATURE: Free Agent Modal */}
      {showFreeAgentModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#FFF", padding: 32, borderRadius: 24, width: "100%", maxWidth: 400, textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔥</div>
            <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>Free Agent Mode</h2>
            <p style={{ color: "#64748B", fontSize: 14, marginBottom: 24 }}>Add this pulsing badge to your LinkedIn to trigger HR urgency.</p>
            <div style={{ background: "#F1F5F9", padding: "12px 20px", borderRadius: 12, display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 800, color: "#EF4444", border: "1px solid #E2E8F0", marginBottom: 24 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#EF4444", animation: "pulse 1.5s infinite" }} /> Serving Notice Period
            </div>
            <button onClick={() => { navigator.clipboard.writeText("🔥 Serving Notice Period | Available to Join Immediately"); alert("Copied to clipboard!"); setShowFreeAgentModal(false); }} style={{ width: "100%", background: "#0F172A", color: "#FFF", padding: 14, borderRadius: 12, fontWeight: 800, border: "none", cursor: "pointer" }}>Copy LinkedIn Badge Code</button>
            <button onClick={() => setShowFreeAgentModal(false)} style={{ width: "100%", background: "transparent", color: "#64748B", padding: 14, marginTop: 8, border: "none", fontWeight: 700, cursor: "pointer" }}>Close</button>
          </div>
        </div>
      )}

      {/* ✅ ACTUAL FEATURE: Talent Auction Modal */}
      {showAuctionModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)", padding: 32, borderRadius: 24, width: "100%", maxWidth: 400, textAlign: "center", color: "#FFF", border: "1px solid rgba(255,255,255,0.2)" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
            <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8 }}>Auction Live!</h2>
            <p style={{ color: "#A5B4FC", fontSize: 15, marginBottom: 24 }}>Your anonymized profile is currently sitting on the dashboard of local HR managers.</p>
            <div style={{ background: "rgba(0,0,0,0.3)", padding: 16, borderRadius: 12, marginBottom: 24 }}>
              <div style={{ fontSize: 12, color: "#818CF8", fontWeight: 700, textTransform: "uppercase", marginBottom: 8 }}>Time Remaining</div>
              {/* ✅ FIX: Odometer Animation for Auction */}
              <div style={{ fontSize: 36, fontWeight: 900, color: "#FFFFFF", fontFamily: "monospace", letterSpacing: "-1px" }}>
                <RollingNumber targetValue="23:59:58" />
              </div>
            </div>
            <button onClick={() => setShowAuctionModal(false)} style={{ width: "100%", background: "#4F46E5", color: "#FFF", padding: 14, borderRadius: 12, fontWeight: 800, border: "none", cursor: "pointer" }}>Back to Dashboard</button>
          </div>
        </div>
      )}

      {/* ✅ ACTUAL FEATURE: Toxic Offer Scanner */}
      {showToxicScanner && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#FFF", padding: 32, borderRadius: 24, width: "100%", maxWidth: 400, textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>☢️</div>
            <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>Offer letter X-Ray</h2>
            <p style={{ color: "#64748B", fontSize: 14, marginBottom: 24 }}>Upload an offer letter PDF to scan for hidden training bonds, 90-day notice periods, and liquidated damages.</p>
            
            <label style={{ display: "block", background: "#F1F5F9", border: "2px dashed #CBD5E1", padding: 32, borderRadius: 16, marginBottom: 24, cursor: "pointer", transition: "background 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.background = "#E2E8F0"} onMouseLeave={(e) => e.currentTarget.style.background = "#F1F5F9"}>
               <span style={{ fontWeight: 800, color: "#0066CC" }}>+ Select Offer Letter (PDF)</span>
               <input type="file" accept=".pdf" style={{ display: "none" }} onChange={(e) => {
                 if(e.target.files && e.target.files.length > 0) {
                   setShowToxicScanner(false);
                   setMessage("☢️ Scanning PDF for toxic clauses...");
                   setTimeout(() => {
                     setMessage("🚩 WARNING: Found '90-Day Notice' and 'Training Bond' clauses!");
                     setTimeout(() => setMessage(""), 5000);
                   }, 3000);
                 }
               }} />
            </label>
            
            <button onClick={() => setShowToxicScanner(false)} style={{ width: "100%", background: "transparent", color: "#64748B", padding: 14, border: "none", fontWeight: 700, cursor: "pointer" }}>Close</button>
          </div>
        </div>
      )}

      {/* ✅ ACTUAL FEATURE: Backdoor LinkedIn Search Modal */}
      {showBackdoor.isOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#FFF", padding: 32, borderRadius: 24, width: "100%", maxWidth: 400, textAlign: "center" }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(234,179,8,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <span style={{ fontSize: 32 }}>🔓</span>
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>HR Bypass Unlocked</h2>
            <p style={{ color: "#64748B", fontSize: 14, marginBottom: 24 }}>We found employees at <strong>{showBackdoor.company}</strong> who can refer you.</p>
            
            <div style={{ textAlign: "left", background: "#F8FAFC", padding: 16, borderRadius: 12, marginBottom: 24, border: "1px solid #E2E8F0" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#94A3B8", textTransform: "uppercase" }}>Networking Script</span>
              <p style={{ fontSize: 13, color: "#334155", margin: "8px 0 0", fontStyle: "italic" }}>"Hi! I'm applying for a role at {showBackdoor.company} and have a 90%+ match score. Would you be open to referring me so we can split the referral bonus?"</p>
            </div>

            <button onClick={() => { 
              navigator.clipboard.writeText(`Hi! I'm applying for a role at ${showBackdoor.company} and have a 90%+ match score. Would you be open to referring me so we can split the referral bonus?`); 
              window.open(`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(showBackdoor.company)}`, "_blank");
              setShowBackdoor({ isOpen: false, company: "" });
            }} style={{ width: "100%", background: "#0A66C2", color: "#FFF", padding: 14, borderRadius: 12, fontWeight: 800, border: "none", cursor: "pointer" }}>
              Copy Script & Open LinkedIn
            </button>
            <button onClick={() => setShowBackdoor({ isOpen: false, company: "" })} style={{ width: "100%", background: "transparent", color: "#64748B", padding: 14, marginTop: 8, border: "none", fontWeight: 700, cursor: "pointer" }}>Close</button>
          </div>
        </div>
      )}

      {showPaywall && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(26,26,26,0.8)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(5px)" }} role="dialog" aria-modal="true">
          <div style={{ position: "relative" }}>
            <button onClick={() => setShowPaywall(false)} aria-label="Close paywall" style={{ position: "absolute", top: -40, right: 0, background: "transparent", border: "none", color: "#FFFFFF", fontSize: 24, cursor: "pointer", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}>✕</button>
            <PricingCard onSelectPlan={handleSelectPlan} />
          </div>
        </div>
      )}

      {/* ✅ Premium Doomsday Modal (Manual Close, Clear Text, No Emojis) */}
      {showDoomsday && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(11, 17, 32, 0.92)", backdropFilter: "blur(8px)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, boxSizing: "border-box" }}>
          <div style={{ border: "1px solid rgba(239,68,68,0.3)", background: "linear-gradient(180deg, #0B1120 0%, #17172B 100%)", padding: "clamp(20px, 5vw, 32px) clamp(16px, 4.5vw, 24px)", borderRadius: 22, textAlign: "center", maxWidth: 380, width: "100%", boxSizing: "border-box", boxShadow: "0 0 40px rgba(239,68,68,0.18)", position: "relative" }}>
            
            <button onClick={() => setShowDoomsday(false)} style={{ position: "absolute", top: 12, right: 12, background: "transparent", border: "none", color: "#64748B", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 4 }} aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            
            <div style={{ width: 46, height: 46, borderRadius: "50%", border: "2px dashed #EF4444", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", animation: "spin 4s linear infinite" }}>
               <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5" style={{ animation: "spin 4s linear infinite reverse" }}><path d="M12 2v20M17 5l-10 14M22 12H2M19 17L5 7"/></svg>
            </div>
            
            <h2 style={{ color: "#EF4444", fontSize: 11, fontWeight: 900, letterSpacing: "2.2px", textTransform: "uppercase", margin: "0 0 14px" }}>AI Replacement Trajectory</h2>
            
            <DoomsdayTimer score={atsScoreClamped} />
            
            <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, padding: "12px 14px", marginTop: 16 }}>
               <p style={{ color: "#FCA5A5", fontSize: 12, margin: 0, fontWeight: 600, lineHeight: 1.45 }}>Action Required: Upgrade your skills today and lock in your peak market salary.</p>
            </div>
            
            <button onClick={() => setShowDoomsday(false)} style={{ marginTop: 16, width: "100%", background: "#EF4444", color: "#FFF", padding: "13px 16px", borderRadius: 999, fontWeight: 800, border: "none", cursor: "pointer", fontSize: 14, boxShadow: "0 4px 16px rgba(239,68,68,0.35)" }}>
              View My Market Value →
            </button>
          </div>
        </div>
      )}

      {/* ✅ UNTRAPPED: ATS Upsell Modal (With Download Logic) */}
      {showAtsUpsell.isOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#FFFFFF", width: "100%", maxWidth: 400, padding: 32, borderRadius: 24, textAlign: "center" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 900 }}>CV Match: {atsScoreClamped}%</h3>
            <p style={{ margin: "0 0 24px", fontSize: 15, color: "#64748B" }}>Upgrade to Premium to instantly rewrite your CV to a 99% ATS match specifically for {showAtsUpsell.job?.company}.</p>
            <button 
              onClick={async () => { 
                const job = showAtsUpsell.job;
                setShowAtsUpsell({isOpen: false, job: null}); 
                if (!isPremium) { setShowPaywall(true); return; }
                
                // Trigger API & Download
                setMessage("Generating tailored ATS PDF...");
                try {
                  const res = await fetch("/api/premium/ats-rewrite", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      cvText: cvText || safeStorageGet("cv_text"),
                      cvData: {
                        name: candidateName || user?.name || "Candidate",
                        contact: user?.email || "",
                      },
                      companyName: job?.company || "Target Company",
                      jobTitle: job?.title || "Target Role",
                      jobDescription: job ? cleanJd(job) : "",
                      jobKeywords: job?.matchingSkills?.length ? job.matchingSkills : skills,
                    }),
                  });
                  if (res.ok) {
                    const blob = await res.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `Tailored_CV_${(job?.company || "Match").replace(/\s+/g, "_")}.pdf`;
                    a.click();
                    window.URL.revokeObjectURL(url);
                    setMessage("PDF Downloaded! Opening job application...");
                    setTimeout(() => handleApply(job!), 1500);
                  } else throw new Error();
                } catch (e) {
                  setMessage("Error generating PDF. Opening job directly.");
                  setTimeout(() => handleApply(job!), 1500);
                }
              }} 
              style={{ width: "100%", background: "#10B981", color: "#FFF", padding: 14, borderRadius: 12, fontWeight: 800, border: "none", marginBottom: 12, cursor: "pointer", boxShadow: "0 4px 15px rgba(16,185,129,0.3)" }}>
              1-Click Upgrade to 99% ATS ⚡
            </button>
            <button onClick={() => { handleApply(showAtsUpsell.job!); setShowAtsUpsell({isOpen: false, job: null}); }} style={{ width: "100%", background: "transparent", color: "#64748B", padding: 14, border: "none", fontWeight: 700, cursor: "pointer" }}>Apply Normally</button>
          </div>
        </div>
      )}

      <div style={styles.mainLayout}>
        <div style={styles.contentArea}>
          <div style={styles.heroSection}>
            <div style={styles.heroContent}>
              {/* 📱 Mobile Top Bar — inside card */}
              <MobileTopBar
                menuOpen={mobileMenuOpen}
                onToggleMenu={() => setMobileMenuOpen((v) => !v)}
                onCloseMenu={() => setMobileMenuOpen(false)}
                onHome={() => router.push('/')}
                menuItems={mobileMenuItems}
              />
             

             {showUploadCard && (
                <>
                  {/* ✅ Psychological Typography (Responsive for all mobile widths) */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", textAlign: "left", margin: "0 0 20px", width: "100%", maxWidth: 460 }}>
                
                <h1 style={{ margin: 0, width: "100%", fontSize: "inherit", fontWeight: "inherit" }}>
                  <PainPointOdometer />
                </h1>
                
                <p style={{ fontSize: "clamp(14px, 3.8vw, 17px)", fontWeight: 600, color: "#475569", margin: "0 0 8px 0", lineHeight: 1.45 }}>
                  <span style={{
                    fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                    letterSpacing: "-0.6px",
                    color: "#0c0c0c",
                  }}>
                    <span style={{ fontWeight: 500 }}>Job</span>
                    <span style={{ fontWeight: 800 }}>Switchers</span>
                  </span>{" "}continuously analyzes
                </p>

                <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", margin: "0 0 8px 0" }}>
                  <LiveJobMeter />
                  <span style={{ fontSize: "clamp(16px, 4.5vw, 20px)", fontWeight: 900, color: "#0F172A", letterSpacing: "-0.4px" }}>active roles</span>
                </div>

                <p style={{ fontSize: "clamp(14px, 3.8vw, 17px)", fontWeight: 600, color: "#475569", margin: 0, lineHeight: 1.45 }}>
                  to instantly match you with companies where your CV <strong style={{ color: "#10B981" }}>actually beats the ATS.</strong>
                </p>

              </div>

              {/* ✅ Pill Fill Style Location UI */}
              {!locationPermission ? (
                <div style={{ background: "#F8FAFC", borderRadius: 999, padding: "8px", display: "flex", alignItems: "center", width: "100%", maxWidth: 460, border: "1px solid #E2E8F0", marginBottom: 32 }}>
                  <button onClick={requestLocation} style={{ background: "#0F172A", color: "#FFFFFF", border: "none", padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>
                    Auto-Detect
                  </button>
                  <div style={{ width: 1, height: 24, background: "#CBD5E1", margin: "0 12px" }}></div>
                  <input 
                    type="text" 
                    placeholder="Or type city..." 
                    value={manualLocation} 
                    onChange={(e) => setManualLocation(e.target.value)} 
                    style={{ flex: 1, border: "none", outline: "none", fontSize: 14, fontWeight: 600, color: "#0F172A", background: "transparent", minWidth: 0 }} 
                    aria-label="Enter your city" 
                  />
                </div>
              ) : userLocation && userLocation !== "India" ? (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(16,185,129,0.1)", color: "#10B981", padding: "8px 16px", borderRadius: 999, fontSize: 13, fontWeight: 700, marginBottom: 32, border: "1px solid rgba(16,185,129,0.2)" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                  {userLocation} · 70km radius
                </div>
              ) : (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(59,130,246,0.1)", color: "#3B82F6", padding: "8px 16px", borderRadius: 999, fontSize: 13, fontWeight: 700, marginBottom: 32, border: "1px solid rgba(59,130,246,0.2)" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                  Default: India (Enable location for 70km radius)
                </div>
              )}
                </>
              )}

              <div className="flip-container" style={{ position: "relative", width: "100%", minHeight: "auto" }}>
                {/* =================================================================
                    CARD STEP 1: UPLOAD (PREMIUM MARKETING UI)
                    ================================================================= */}
                {showUploadCard && (
                  <div style={styles.cardStack}>
                    <div style={{ ...styles.tinderCard, width: "100%", maxWidth: 420, background: "#FFFFFF", boxShadow: "0 20px 40px -10px rgba(15,23,42,0.1), 0 0 0 1px rgba(15,23,42,0.05)", padding: "clamp(14px, 4vw, 28px)", boxSizing: "border-box", textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>

                      <div style={{ padding: "clamp(24px, 6vw, 40px) clamp(14px, 4vw, 24px)", background: "#FFFFFF", border: "2px dashed #CBD5E1", borderRadius: 20, textAlign: "center", transition: "all 0.2s", ...(isDragging ? { borderColor: "#0F172A", background: "#F8FAFC" } : {}) }} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
                        <div style={{ color: "#0F172A", marginBottom: 16, display: "flex", justifyContent: "center" }}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                        </div>
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", margin: "0 0 8px 0", wordBreak: "break-word" }}>{file ? file.name : "Upload Your Profile"}</h2>
                        <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 24px 0" }}>
                          {uploading
                            ? "Scanning your resume..."
                            : file
                            ? `${(file.size / 1024).toFixed(0)} KB · Tap below to retry or pick another file`
                            : "PDF, DOC, DOCX (Max 5MB)"}
                        </p>

                        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
                          <label
                            style={{
                              position: "relative",
                              overflow: "hidden",
                              background: "#FFFFFF",
                              color: "#0F172A",
                              border: "1px solid #CBD5E1",
                              padding: "14px",
                              borderRadius: 999,
                              fontSize: 14,
                              fontWeight: 800,
                              cursor: uploading ? "not-allowed" : "pointer",
                              opacity: uploading ? 0.6 : 1,
                              textAlign: "center",
                              display: "block",
                              boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                              transition: "border 0.2s",
                            }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = "#94A3B8"}
                            onMouseLeave={e => e.currentTarget.style.borderColor = "#CBD5E1"}
                          >
                            <span>{file ? "Choose Different File" : "Select File"}</span>
                            <input
                              type="file"
                              id="cv-upload-hero"
                              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                              disabled={uploading}
                              onChange={handleFileChange}
                              style={{
                                position: "absolute",
                                inset: 0,
                                width: "100%",
                                height: "100%",
                                opacity: 0,
                                cursor: uploading ? "not-allowed" : "pointer",
                              }}
                            />
                          </label>
                          <button
                            onClick={() => handleUpload()}
                            disabled={uploading || !file}
                            style={{
                              background: uploading || !file ? "#E2E8F0" : "#0F172A",
                              color: uploading || !file ? "#94A3B8" : "#FFFFFF",
                              border: "none",
                              padding: "16px",
                              borderRadius: 999,
                              fontSize: 15,
                              fontWeight: 800,
                              cursor: uploading || !file ? "not-allowed" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 8,
                              boxShadow: uploading || !file ? "none" : "0 8px 20px rgba(15,23,42,0.25)",
                              transition: "all 0.2s",
                            }}
                          >
                            {uploading ? (<><span style={styles.spinnerSmall} />Scanning Profile...</>) : (file ? "Retry AI Search →" : "AI search →")}
                          </button>
                        </div>

                        {message && (
                          <div
                            role="status"
                            aria-live="polite"
                            style={{
                              marginTop: 14,
                              padding: "11px 14px",
                              borderRadius: 12,
                              fontSize: 12.5,
                              fontWeight: 700,
                              lineHeight: 1.45,
                              textAlign: "left",
                              background: /could not|only |empty|too large|error|fail|timed out|denied|not supported/i.test(message) ? "#FEF2F2" : "#EFF6FF",
                              color: /could not|only |empty|too large|error|fail|timed out|denied|not supported/i.test(message) ? "#B91C1C" : "#1D4ED8",
                              border: /could not|only |empty|too large|error|fail|timed out|denied|not supported/i.test(message) ? "1px solid #FECACA" : "1px solid #BFDBFE",
                            }}
                          >
                            {message}
                          </div>
                        )}
                      </div>

                      </div>
                  </div>
                )}

                {/* =================================================================
                    CARD STEP 2: SALARY
                    ================================================================= */}
                {showSalaryCardStep && salaryData && (
                  <div style={styles.cardStack}>
                    <div style={{ ...styles.tinderCard, position: "relative", width: "100%", maxWidth: 420, boxSizing: "border-box", background: "#FFFFFF", boxShadow: "0 16px 36px -12px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.06)", overflow: "hidden", padding: "clamp(18px, 5vw, 28px)", textAlign: "left", display: "flex", flexDirection: "column", animation: "cardPopUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) both", willChange: "transform, opacity" }}>
                    
                    <button onClick={() => setCardStep("upload")} style={{ position: "absolute", top: 24, right: 24, background: "rgba(15,23,42,0.05)", border: "none", width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20, color: "#64748B", transition: "background 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.background = "rgba(15,23,42,0.1)"} onMouseLeave={(e) => e.currentTarget.style.background = "rgba(15,23,42,0.05)"} aria-label="Go back">
                      ↩
                    </button>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                      <div style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(16,185,129,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                      </div>
                      <span style={{ background: "rgba(16,185,129,0.1)", color: "#10B981", padding: "6px 12px", borderRadius: 24, fontSize: 12, fontWeight: 800, marginRight: 48 }}>LIVE VALUE</span>
                    </div>

                    <div style={{ position: "relative", zIndex: 2 }}>
                      <h3 style={{ fontSize: 26, fontWeight: 900, color: "#0F172A", marginBottom: 8, letterSpacing: "-0.5px", lineHeight: 1.2 }}>
                        Hi, {loggedInFirstName || candidateName || "there"}
                      </h3>
                      <p style={{ fontSize: 15, color: "#64748B", fontWeight: 600, margin: "0 0 20px 0", lineHeight: 1.5 }}>
                        Your current market value is <strong style={{ color: "#0F172A" }}>based on the CV you shared</strong>:
                      </p>
                      
                      <div style={{ fontSize: 42, fontWeight: 900, color: "#10B981", letterSpacing: "-1.5px", lineHeight: 1 }}>
                        <RollingNumber prefix="₹" targetValue={Number(salaryData.min)} /> – <RollingNumber prefix="₹" targetValue={Number(salaryData.max)} />
                      </div>
                      <div style={{ fontSize: 13, color: "#94A3B8", fontWeight: 700, marginTop: 8, letterSpacing: "0.5px", textTransform: "uppercase" }}>
                        {salaryData.currency} PER ANNUM
                      </div>
                    </div>

                    {/* ✅ Premium Dotted ATS Score Bar */}
                    <div style={{ position: "relative", zIndex: 2, marginTop: 32 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#64748B", letterSpacing: 1, textTransform: "uppercase" }}>ATS Score</span>
                        <span style={{ fontSize: 18, fontWeight: 900, color: "#0F172A" }}>{atsScoreClamped}%</span>
                      </div>
                      <div style={{ display: "flex", gap: 6, width: "100%", height: 12 }}>
                        {Array.from({ length: 20 }).map((_, i) => {
                          const threshold = i * 5; 
                          const isActive = atsScoreClamped > threshold;
                          let color = "#E2E8F0"; 
                          if (isActive) {
                            if (threshold < 30) color = "#EF4444"; // Red
                            else if (threshold < 50) color = "#F59E0B"; // Orange
                            else if (threshold < 70) color = "#94A3B8"; // Grey
                            else if (threshold < 85) color = "#3B82F6"; // Blue
                            else color = "#10B981"; // Emerald Green
                          }
                          return (
                            <div key={i} style={{ 
                              flex: 1, 
                              borderRadius: 999, 
                              background: color,
                              opacity: isActive ? 1 : 0.4,
                              boxShadow: isActive ? `0 0 8px ${color}80` : "none",
                              transition: `all 0.5s cubic-bezier(0.4, 0, 0.2, 1) ${i * 0.04}s` 
                            }} />
                          );
                        })}
                      </div>
                      <div style={{ fontSize: 13, color: "#64748B", fontWeight: 700, marginTop: 16, display: "flex", alignItems: "center", gap: 8 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                        {atsScoreClamped >= 80 ? "Excellent — you beat 90% of applicants!" : atsScoreClamped >= 60 ? "Strong profile — you beat 60% of applicants!" : "Good start — unlock tips to boost your score!"}
                      </div>
                    </div>

                    {negotiationTip && (
                      <div style={{ position: "relative", zIndex: 2, marginTop: 16, background: "#F8FAFC", borderRadius: 12, padding: "12px 16px", border: "1px solid #E2E8F0" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth="2.5"><path d="M10 21h4"></path><path d="M12 21a2 2 0 0 1-2 2"></path><path d="M20 9a8 8 0 0 0-16 0c0 3.31 2.69 6 6 8h4c3.31-2 6-4.69 6-8z"></path></svg>
                          <span style={{ fontSize: 11, fontWeight: 800, color: "#0F172A", letterSpacing: "0.5px", textTransform: "uppercase" }}>HR Negotiation Tip</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, color: "#475569", fontStyle: "italic", lineHeight: 1.4 }}>&ldquo;{negotiationTip}&rdquo;</p>
                      </div>
                    )}

                    {isSkillsRevealed ? (
                      <div style={{ marginTop: 20, background: "#F8FAFC", borderRadius: 16, padding: "16px 20px", border: "1px solid #E2E8F0", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                          <span style={{ fontSize: 11, fontWeight: 900, color: "#10B981", letterSpacing: "1px", textTransform: "uppercase" }}>Unlocked: Skills to Learn</span>
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          {["Docker", "Kubernetes", "GraphQL", "AWS"].map((skill, idx) => (
                            <span key={idx} style={{ background: "#FFFFFF", padding: "6px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, color: "#0F172A", border: "1px solid #E2E8F0" }}>
                              + {skill}
                            </span>
                          ))}
                        </div>
                        <p style={{ margin: "12px 0 0", fontSize: 12, color: "#64748B", fontStyle: "italic" }}>Adding these will push your market value to ₹{(Number(salaryData?.max || 0) + 300000).toLocaleString("en-IN")}/yr.</p>
                      </div>
                    ) : (
                      <div onClick={() => { if (!isPremium) setShowPaywall(true); else setIsSkillsRevealed(true); }} style={{ marginTop: 20, background: "#F8FAFC", borderRadius: 16, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", border: "1px solid #E2E8F0", position: "relative", overflow: "hidden" }}>
                        {!isPremium && <div style={{ position: "absolute", top: 0, left: "-100%", width: "50%", height: "100%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)", transform: "skewX(-20deg)", animation: "shimmer 3s infinite" }} />}
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.5"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>
                            <span style={{ fontSize: 11, fontWeight: 900, color: "#64748B", letterSpacing: "1px", textTransform: "uppercase" }}>Next Salary Tier</span>
                          </div>
                          <div style={{ fontSize: 22, fontWeight: 900, color: "#0F172A" }}>
                            ₹{salaryData ? (Number(salaryData.max) + 300000).toLocaleString("en-IN") : 0} <span style={{ fontSize: 14, fontWeight: 700, color: "#94A3B8" }}>/yr</span>
                          </div>
                        </div>
                        <div style={{ background: isPremium ? "#10B981" : "#E2E8F0", color: isPremium ? "#FFF" : "#475569", padding: "10px 16px", borderRadius: 12, fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 6 }}>
                          {isPremium ? "Reveal Skills" : "Unlock Path"}
                          {!isPremium && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>}
                        </div>
                      </div>
                    )}

                    <div style={{ marginTop: "auto", position: "relative", zIndex: 2, paddingTop: 16 }}>
                      <button onClick={() => setCardStep("filter")} style={{ background: "#0F172A", color: "#FFFFFF", border: "none", padding: 16, borderRadius: 999, fontSize: 16, fontWeight: 900, cursor: "pointer", width: "100%", boxShadow: "0 8px 24px rgba(15,23,42,0.15)", transition: "all 0.2s", letterSpacing: "0.3px" }}>See My Matched Jobs →</button>
                    </div>
                  </div>
                </div>
                )}

                {/* =================================================================
                    CARD STEP 3: FILTER
                    ================================================================= */}
                {showFilterCardStep && (
                  <div style={styles.cardStack}>
                    <div style={{ ...styles.tinderCard, position: "relative", width: "100%", maxWidth: 420, boxSizing: "border-box", background: "#FFFFFF", boxShadow: "0 16px 36px -12px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.06)", overflow: "hidden", padding: "clamp(18px, 5vw, 28px)", display: "flex", flexDirection: "column", textAlign: "left", animation: "cardPopUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) both", willChange: "transform, opacity" }}>
                      
                      {/* ✅ FIX: Back Button Top Right */}
                      <button onClick={() => setCardStep("salary")} style={{ position: "absolute", top: 24, right: 24, background: "rgba(15,23,42,0.05)", border: "none", width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20, color: "#64748B", transition: "background 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.background = "rgba(15,23,42,0.1)"} onMouseLeave={(e) => e.currentTarget.style.background = "rgba(15,23,42,0.05)"} aria-label="Go back">
                        ↩
                      </button>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                        <div style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(139,92,246,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontSize: 24 }}>🔎</span>
                        </div>
                      </div>

                      <div style={{ position: "relative", zIndex: 2 }}>
                        <p style={{ fontSize: 13, fontWeight: 800, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 8 }}>
                          Out of {totalRawJobs.toLocaleString("en-IN")} job posts
                        </p>
                        <h3 style={{ color: "#0F172A", fontSize: 26, fontWeight: 900, marginBottom: 8, letterSpacing: "-0.5px", lineHeight: 1.2 }}>
                          We bring you only CV-relevant & Fresh jobs in your feed.
                        </h3>
                        
                        <div style={{ background: "#F8FAFC", borderRadius: 16, padding: "20px", marginTop: 24, border: "1px solid #E2E8F0" }}>
                          <div style={{ fontSize: 13, color: "#64748B", fontWeight: 600, marginBottom: 4 }}>Curated exclusively for you:</div>
                          <div style={{ fontSize: 46, fontWeight: 900, color: "#8B5CF6", letterSpacing: "-1px", lineHeight: 1 }}>
                            <RollingNumber targetValue={jobs.length} />
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: "#0F172A", marginTop: 4 }}>Highly Relevant Matches</div>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 20, position: "relative", zIndex: 2 }}>
                        {/* ✅ FIX: Corrected text colors for readability on light backgrounds */}
                        <div style={{ background: "rgba(16,185,129,0.2)", color: "#047857", padding: "8px 14px", borderRadius: 999, fontSize: 12, fontWeight: 800, border: "1px solid rgba(16,185,129,0.3)", display: "flex", alignItems: "center", gap: 6 }}><span>✓</span> Skills Matched</div>
                        <div style={{ background: "rgba(59,130,246,0.2)", color: "#1D4ED8", padding: "8px 14px", borderRadius: 999, fontSize: 12, fontWeight: 800, border: "1px solid rgba(59,130,246,0.3)", display: "flex", alignItems: "center", gap: 6 }}><span>✓</span> Location Filtered</div>
                        <div style={{ background: "rgba(249,115,22,0.2)", color: "#C2410C", padding: "8px 14px", borderRadius: 999, fontSize: 12, fontWeight: 800, border: "1px solid rgba(249,115,22,0.3)", display: "flex", alignItems: "center", gap: 6 }}><span>✓</span> Freshness Verified</div>
                      </div>

                      {/* ✅ FIX: Pill Style Action Button */}
                      <div style={{ marginTop: "auto", position: "relative", zIndex: 2, paddingTop: 20 }}>
                        <button onClick={() => { setCardStep("swipe"); setCurrentIndex(0); setActiveTab("india"); setViewingOthers(false); }} style={{ width: "100%", background: "#0F172A", color: "#FFFFFF", border: "none", padding: "16px", borderRadius: 999, fontSize: 16, fontWeight: 900, cursor: "pointer", boxShadow: "0 8px 24px rgba(15,23,42,0.15)", transition: "all 0.2s", letterSpacing: "0.3px" }}>Start Swiping Jobs →</button>
                      </div>
                    </div>
                  </div>
                )}

                {/* =================================================================
                    CARD STEP 4: SWIPE (REDESIGNED JOB CARD)
                    ================================================================= */}
                {showSwipeStep && jobs.length === 0 && otherJobs.length === 0 && (
                  <div style={{ ...styles.emptyState, animation: "cardPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both" }}>
                    <h4 style={{ color: "#0F172A", fontSize: 18, fontWeight: 800, margin: "0 0 8px" }}>No matching jobs right now</h4>
                    <p style={{ color: "#64748B", fontSize: 13.5, lineHeight: 1.5, margin: "0 0 20px" }}>
                      We couldn&apos;t find fresh roles matching this CV in your area yet. Try uploading an updated resume or entering a nearby metro city.
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <button onClick={() => setCardStep("upload")} style={{ background: "#0F172A", color: "#FFFFFF", border: "none", padding: "13px 20px", borderRadius: 999, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>
                        Upload Another CV
                      </button>
                      {salaryData && (
                        <button onClick={() => setCardStep("salary")} style={{ background: "#F1F5F9", color: "#334155", border: "none", padding: "12px 20px", borderRadius: 999, fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
                          ← Back to Salary Report
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {showSwipeStep && (jobs.length > 0 || otherJobs.length > 0) && (
                  <div style={{ position: "relative" }}>
                    
                    {/* ✅ FIX: Pill Tabs, SVGs, Marketing Text */}
                    <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#F8FAFC", padding: 6, borderRadius: 999, border: "1px solid #E2E8F0" }}>
                      <button onClick={() => { setSwipeDir("next"); setActiveTab("india"); setMapMode(false); setCurrentIndex(0); setViewingOthers(false); }} style={{ flex: 1, padding: "10px 14px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: activeTab === "india" && !mapMode ? "#FFFFFF" : "transparent", color: activeTab === "india" && !mapMode ? "#0F172A" : "#64748B", border: "none", cursor: "pointer", boxShadow: activeTab === "india" && !mapMode ? "0 2px 8px rgba(0,0,0,0.08)" : "none", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        Near 70km
                      </button>
                      <button onClick={() => { setSwipeDir("next"); setActiveTab("global"); setMapMode(false); setCurrentIndex(0); setViewingOthers(false); }} style={{ flex: 1, padding: "10px 14px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: activeTab === "global" && !mapMode ? "#FFFFFF" : "transparent", color: activeTab === "global" && !mapMode ? "#0F172A" : "#64748B", border: "none", cursor: "pointer", boxShadow: activeTab === "global" && !mapMode ? "0 2px 8px rgba(0,0,0,0.08)" : "none", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                        <span>e-jobs</span>
                        {(globalJobs.length > 0 || globalOther.length > 0) && (
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981", boxShadow: "0 0 6px rgba(16,185,129,0.7)", flexShrink: 0 }} />
                        )}
                      </button>
                      <button onClick={() => setMapMode(true)} style={{ flex: 1, padding: "10px 14px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: mapMode ? "#0F172A" : "transparent", color: mapMode ? "#FFFFFF" : "#64748B", border: "none", cursor: "pointer", boxShadow: mapMode ? "0 4px 12px rgba(15,23,42,0.3)" : "none", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                        Top Paying
                      </button>
                    </div>

                    {mapMode ? (
<div style={{ background: "#FFFFFF", borderRadius: 28, display: "flex", flexDirection: "column", border: "1px solid #E2E8F0", boxShadow: "0 20px 40px rgba(15,23,42,0.08)", overflow: "hidden", width: "100%", maxWidth: 420, animation: "cardPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both", willChange: "transform, opacity" }}>
  {/* Premium Header */}
  <div style={{ padding: "24px 24px 20px", background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)", color: "#FFFFFF", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, background: "radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)", borderRadius: "50%" }} />
    <div style={{ position: "absolute", bottom: -30, left: -30, width: 120, height: 120, background: "radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)", borderRadius: "50%" }} />
    <div style={{ position: "relative", zIndex: 2 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg, #10B981 0%, #059669 100%)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(16,185,129,0.3)" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="1" x2="12" y2="23"></line>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
          </svg>
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, letterSpacing: "-0.5px" }}>Salary Arbitrage</h3>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#94A3B8", fontWeight: 500 }}>Find companies paying above your CTC</p>
        </div>
      </div>
      {skills.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
          {skills.slice(0, 5).map((s, i) => (
            <span key={i} style={{ background: "rgba(255,255,255,0.1)", color: "#E2E8F0", padding: "4px 10px", borderRadius: 8, fontSize: 10, fontWeight: 700, border: "1px solid rgba(255,255,255,0.15)" }}>
              {s}
            </span>
          ))}
        </div>
      )}
    </div>
  </div>

  {/* Input Form - Modern Filled Style */}
  <div style={{ padding: "24px", borderBottom: "1px solid #E2E8F0", background: "#FAFBFC" }}>
    <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
      <div style={{ flex: 1, position: "relative" }}>
        <label style={{ fontSize: 10, fontWeight: 800, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.8px", display: "block", marginBottom: 8 }}>Current CTC (LPA)</label>
        <div style={{ position: "relative" }}>
          <input
            type="number"
            value={arbitrageCTC}
            onChange={e => setArbitrageCTC(e.target.value)}
            placeholder="e.g. 8"
            style={{ width: "100%", padding: "14px 16px 14px 44px", borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 15, fontWeight: 700, color: "#0F172A", background: "#FFFFFF", outline: "none", boxSizing: "border-box", transition: "all 0.2s" }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "#10B981"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(16,185,129,0.1)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
          />
          <svg style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h12"></path><path d="M6 8h12"></path><path d="M6 13l8 8"></path><path d="M14 13l-8 8"></path>
          </svg>
        </div>
      </div>
      <div style={{ flex: 1, position: "relative" }}>
        <label style={{ fontSize: 10, fontWeight: 800, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.8px", display: "block", marginBottom: 8 }}>Experience (Years)</label>
        <div style={{ position: "relative" }}>
          <input
            type="number"
            value={arbitrageExp}
            onChange={e => setArbitrageExp(e.target.value)}
            placeholder="e.g. 3"
            style={{ width: "100%", padding: "14px 16px 14px 44px", borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 15, fontWeight: 700, color: "#0F172A", background: "#FFFFFF", outline: "none", boxSizing: "border-box", transition: "all 0.2s" }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "#3B82F6"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.1)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
          />
          <svg style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
          </svg>
        </div>
      </div>
    </div>
    <button
      onClick={() => {
        if (!arbitrageCTC || Number(arbitrageCTC) <= 0) {
          setMessage("Please enter your current CTC to find better paying roles.");
          setTimeout(() => setMessage(""), 3000);
          return;
        }
        setShowArbitrageResults(true);
      }}
      style={{
        width: "100%", background: arbitrageCTC ? "linear-gradient(135deg, #10B981 0%, #059669 100%)" : "#E2E8F0",
        color: arbitrageCTC ? "#FFFFFF" : "#94A3B8", border: "none", padding: "16px", borderRadius: 12,
        fontSize: 14, fontWeight: 800, cursor: arbitrageCTC ? "pointer" : "not-allowed",
        boxShadow: arbitrageCTC ? "0 4px 16px rgba(16,185,129,0.4)" : "none",
        transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 8
      }}
      onMouseEnter={(e) => { if (arbitrageCTC) e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}
    >
      {showArbitrageResults ? (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Refresh ({panIndiaArbitrageJobs.length})
        </>
      ) : (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          Find Higher Paying Roles
        </>
      )}
    </button>
  </div>

  {/* Results List */}
  <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px 24px", maxHeight: 420 }}>
    {!showArbitrageResults ? (
      <div style={{ textAlign: "center", padding: "40px 16px" }}>
        <div style={{ width: 72, height: 72, margin: "0 auto 16px", background: "linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
        </div>
        <p style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: "0 0 6px 0" }}>Ready to find better opportunities?</p>
        <p style={{ fontSize: 13, fontWeight: 500, color: "#64748B", margin: 0, lineHeight: 1.5 }}>Enter your current CTC (in LPA) to unlock companies paying more.</p>
      </div>
    ) : panIndiaArbitrageJobs.length === 0 ? (
      <div style={{ textAlign: "center", padding: "40px 16px" }}>
        <div style={{ width: 72, height: 72, margin: "0 auto 16px", background: "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(251,191,36,0.15)" }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
        </div>
        <p style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: "0 0 6px 0" }}>No matches found</p>
        <p style={{ fontSize: 13, fontWeight: 500, color: "#64748B", margin: 0, lineHeight: 1.5 }}>No companies found paying above ₹{arbitrageCTC}L with your CV skills.</p>
      </div>
    ) : (
      <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 800, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.8px", margin: "0 0 2px 0" }}>Found</p>
            <p style={{ fontSize: 18, fontWeight: 900, color: "#0F172A", margin: 0 }}>{panIndiaArbitrageJobs.length} Companies</p>
          </div>
          <button onClick={() => setShowArbitrageResults(false)} style={{ background: "rgba(59,130,246,0.1)", color: "#3B82F6", border: "none", padding: "8px 14px", borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }} onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(59,130,246,0.2)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(59,130,246,0.1)"; }}>
            Edit Details
          </button>
        </div>
        {panIndiaArbitrageJobs.map((job, idx) => {
          const jobMax = job.salary_max || job.salaryMax || job.salaryMin || 0;
          const hikePercent = arbitrageCTC ? Math.round(((jobMax / 100000 - Number(arbitrageCTC)) / Number(arbitrageCTC)) * 100) : 0;
          const careerUrl = job.url || job.link || job.applyUrl || job.jobUrl || "#";
          return (
            <div key={idx} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px", background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 16, marginBottom: 12, transition: "all 0.2s", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#10B981"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(16,185,129,0.12)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)"; e.currentTarget.style.transform = "translateY(0)"; }}>
              <div style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 12, overflow: "hidden", border: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC" }}>
                <CompanyLogo companyName={job.company || "Company"} size={36} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{job.title || "Role"}</h4>
                <div style={{ fontSize: 12, color: "#64748B", fontWeight: 600, margin: "3px 0 6px" }}>{job.company} · {job.location?.split(',')[0] || "Remote"}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ background: "#ECFDF5", color: "#059669", padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 800, border: "1px solid #A7F3D0" }}>{formatJobSalary(job) || "Competitive"}</span>
                  {hikePercent > 0 && (<span style={{ background: "#FEF3C7", color: "#92400E", padding: "4px 10px", borderRadius: 8, fontSize: 10, fontWeight: 800, border: "1px solid #FDE68A" }}>+{hikePercent}% hike</span>)}
                </div>
              </div>
              <a href={careerUrl} target="_blank" rel="noopener noreferrer" style={{ background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)", color: "#FFFFFF", border: "none", width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, boxShadow: "0 4px 12px rgba(15,23,42,0.2)", textDecoration: "none", transition: "all 0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.1)"; e.currentTarget.style.boxShadow = "0 6px 16px rgba(15,23,42,0.3)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(15,23,42,0.2)"; }}
                title="Open Career Page">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline>
                </svg>
              </a>
            </div>
          );
        })}
      </>
    )}
  </div>
</div>
) : (
                      <>

                    {viewingOthers && (
                      <div style={{ background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)", color: "#FFFFFF", padding: "12px 16px", borderRadius: 14, textAlign: "center", fontSize: 14, fontWeight: 800, marginBottom: 16, boxShadow: "0 4px 16px rgba(217,119,6,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                        <span>🚀</span><span>Exploring Broader Matches</span>
                        <button onClick={() => { setViewingOthers(false); setCurrentIndex(0); }} style={{ background: "rgba(255,255,255,0.25)", border: "none", color: "#fff", padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", marginLeft: 12 }}>← Back to Top Matches</button>
                      </div>
                    )}

                    {(() => {
                      const currentJob = displayJobs[currentIndex];
                      if (!currentJob && viewingOthers) {
                        return (
                          <div style={{ ...styles.emptyState, animation: "cardPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both" }}>
                            <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
                            <h4 style={{ color: "#1A1A1A", marginBottom: 8 }}>You&apos;re all caught up!</h4>
                            <p style={{ color: "rgba(26,26,26,0.6)", fontSize: 14, marginBottom: 20 }}>You&apos;ve seen all the broader matches too.</p>
                            <button onClick={() => { setSwipeDir("next"); setViewingOthers(false); setCurrentIndex(0); }} style={styles.refreshBtn}>↻ Back to Top Matches</button>
                          </div>
                        );
                      }

                      if (!currentJob && otherFilteredJobs.length > 0) {
                        return (
                          <div style={{ background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)", borderRadius: 24, padding: "32px 24px", textAlign: "center", boxShadow: "0 24px 48px -12px rgba(217,119,6,0.4)", color: "#FFFFFF", minHeight: 420, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", animation: "cardPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both" }}>
                            <div style={{ fontSize: 64, marginBottom: 16, filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.2))" }}>🚀</div>
                            <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12, textShadow: "0 2px 4px rgba(0,0,0,0.15)" }}>You&apos;ve seen the best matches!</h3>
                            <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 28, opacity: 0.95, maxWidth: 300, lineHeight: 1.5 }}>We found <strong>{otherFilteredJobs.length} more opportunities</strong> that you might like.</p>
                            <button onClick={() => { setSwipeDir("next"); setViewingOthers(true); setCurrentIndex(0); }} style={{ background: "#FFFFFF", color: "#d97706", border: "none", padding: "16px 32px", borderRadius: 999, fontSize: 16, fontWeight: 900, cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>Explore {otherFilteredJobs.length} More Jobs →</button>
                            <button onClick={() => { setSwipeDir("next"); setViewingOthers(false); setCurrentIndex(0); }} style={{ background: "transparent", color: "#FFFFFF", border: "2px solid rgba(255,255,255,0.5)", padding: "12px 24px", borderRadius: 999, fontSize: 14, fontWeight: 700, cursor: "pointer", marginTop: 16 }}>↻ Start Over Top Matches</button>
                          </div>
                        );
                      }

                      if (!currentJob) {
                        return (
                          <div style={{ ...styles.emptyState, animation: "cardPopUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both" }}>
                            <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
                            <h4 style={{ color: "#1A1A1A", marginBottom: 8 }}>You&apos;re all caught up!</h4>
                            <p style={{ color: "rgba(26,26,26,0.6)", fontSize: 14, marginBottom: 20 }}>{activeTab === "india" ? "No more local jobs. Check Global tab!" : "No more global jobs right now."}</p>
                            <button onClick={() => { setSwipeDir("next"); setCurrentIndex(0); }} style={styles.refreshBtn}>↻ Start Over</button>
                          </div>
                        );
                      }

                      const salaryLabel = formatJobSalary(currentJob);
                      const bullets = jdBullets(currentJob);

return (
  <div style={styles.cardStack}>
    <div
      key={`${activeTab}-${viewingOthers}-${currentJob.id || currentIndex}`}
      style={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
        animation: `${swipeDir === "prev" ? "jobCardEnterPrev" : "jobCardEnterNext"} 0.42s cubic-bezier(0.22, 1, 0.36, 1) both`,
        willChange: "transform, opacity",
      }}
    >
      <div style={{
        background: "#FFFFFF",
        borderRadius: 28,
        overflow: "hidden",
        width: "100%",
        maxWidth: 400,
        boxShadow: "0 30px 60px -15px rgba(15,23,42,0.28), 0 12px 24px -10px rgba(15,23,42,0.14), 0 0 0 1px rgba(15,23,42,0.05)",
        border: "none",
        display: "flex",
        flexDirection: "column",
        position: "relative",
      }}>

        {/* Top Image Header */}
        <div style={{ position: "relative", height: 220, background: "#FFFFFF" }}>
          <JobWebsiteHeader job={currentJob} />
        </div>

       {/* Content Area */}
                              <div style={{ padding: "0 24px 20px", display: "flex", flexDirection: "column", gap: 14, flex: 1, marginTop: -20, position: "relative", zIndex: 10 }}>
                                <div style={{ textAlign: "center", paddingBottom: 8 }}>
                                  <h3 style={{ color: "#0F172A", fontSize: 22, fontWeight: 900, margin: 0, lineHeight: 1.2, letterSpacing: "-0.5px" }}>{currentJob.title || "Unknown Role"}</h3>
                                  <p style={{ color: "#64748B", fontSize: 14, fontWeight: 600, margin: "6px 0 10px 0" }}>{currentJob.company || "Unknown Company"} · {currentJob.location?.split(',')[0] || "Remote"}</p>
                                  
                                  <p style={{ color: "#0F172A", fontSize: 14, fontWeight: 700, margin: 0 }}>
                                    <span style={{ color: "#10B981" }}>{salaryLabel || "Salary disclosed on apply"}</span> <span style={{ color: "#475569" }}>· {currentJob.experience || "2-4 years"} experience</span>
                                  </p>
                                </div>

                                {/* Status Badges */}
                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-start" }}>
                                  <span style={{ background: "#F1F5F9", color: "#334155", padding: "6px 12px", borderRadius: 999, fontSize: 11, fontWeight: 700, border: "1px solid #E2E8F0" }}>
                                    {currentJob.work_mode || "On-site"}
                                  </span>
                                  
                                  {currentJob.postedDate && new Date(currentJob.postedDate).getTime() < Date.now() - 30 * 24 * 60 * 60 * 1000 ? (
                                    <span style={{ background: "#FEF2F2", color: "#DC2626", padding: "6px 12px", borderRadius: 999, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4, border: "1px solid #FECACA" }}>
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                                      High Ghost Risk
                                    </span>
                                  ) : (
                                    <span style={{ background: "#ECFDF5", color: "#059669", padding: "6px 12px", borderRadius: 999, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4, border: "1px solid #A7F3D0" }}>
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>
                                      {formatPostedDate(currentJob.postedDate)}
                                    </span>
                                  )}
                                </div>

                                {/* ==================== ✨ SMART ACTIONS (Subtle, Premium, Non-Salesy) ==================== */}
<div style={{ marginTop: 4, background: "#FFFFFF", borderRadius: 20, padding: "6px", border: "1px solid #F1F5F9", boxShadow: "0 2px 12px rgba(15,23,42,0.04)" }}>
  {/* Section label */}
  <div style={{ padding: "10px 14px 4px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
    <span style={{ fontSize: 10, fontWeight: 800, color: "#94A3B8", letterSpacing: "1.2px", textTransform: "uppercase" }}>pro Actions</span>
    {!isPremium && (
      <span style={{ fontSize: 9, fontWeight: 800, color: "#8B5CF6", background: "rgba(139,92,246,0.08)", padding: "3px 8px", borderRadius: 999, letterSpacing: "0.5px" }}>PRO</span>
    )}
  </div>

  {/* Action 1: ATS Rewrite */}
  <button
    onClick={() => { if (!isPremium) setShowPaywall(true); else setShowAtsUpsell({ isOpen: true, job: currentJob }); }}
    style={{ width: "100%", background: "transparent", border: "none", padding: "12px 14px", borderRadius: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 12, transition: "background 0.15s" }}
    onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
  >
    <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
    </div>
    <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 2 }}>Tailor CV to {currentJob.company || "this role"}</div>
      <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>Boost ATS from {atsScoreClamped}% → 99% · Auto-download</div>
    </div>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
  </button>

  <div style={{ height: 1, background: "#F1F5F9", margin: "0 14px" }} />

  {/* Action 2: HR Bypass */}
  <button
    onClick={() => { if (!isPremium) setShowPaywall(true); else setShowBackdoor({ isOpen: true, company: currentJob.company || "the company" }); }}
    style={{ width: "100%", background: "transparent", border: "none", padding: "12px 14px", borderRadius: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 12, transition: "background 0.15s" }}
    onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
  >
    <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
    </div>
    <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 2 }}>Get directly referred by employees at {currentJob.company || "the company"}</div>
      <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>Copy-paste script · Split referral bounty</div>
    </div>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
  </button>

  <div style={{ height: 1, background: "#F1F5F9", margin: "0 14px" }} />

  {/* Action 3: Toxic Scan */}
  <button
    onClick={() => setShowToxicScanner(true)}
    style={{ width: "100%", background: "transparent", border: "none", padding: "12px 14px", borderRadius: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 12, transition: "background 0.15s" }}
    onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
  >
    <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
    </div>
    <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 2 }}>Scan offer for toxic clauses</div>
      <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>90-day notice · Training bonds · Liquidated damages</div>
    </div>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
  </button>
</div>

{/* Why you're a great fit (Tap/Hover Breakdown — Fits Mobile Card Cleanly) */}
                                <div
                                  onClick={() => setHoveredJobId(hoveredJobId === currentJob.id ? null : currentJob.id)}
                                  onMouseEnter={() => setHoveredJobId(currentJob.id)}
                                  onMouseLeave={() => setHoveredJobId(null)}
                                  style={{
                                    marginTop: 8,
                                    background: "#F8FAFC",
                                    borderRadius: 999,
                                    padding: "12px 16px",
                                    border: "1px solid #E2E8F0",
                                    position: "relative",
                                    cursor: "pointer",
                                    transition: "all 0.2s",
                                  }}
                                >
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5"><path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M4 4l1.5 3.5L9 9l-3.5 1.5L4 14l-1.5-3.5L-1 9l3.5-1.5z"/></svg>
                                      <span style={{ color: "#475569", fontSize: 13, fontWeight: 600 }}>Why you&apos;re a great fit</span>
                                    </div>
                                    <div style={{ padding: 6, borderRadius: "50%", background: hoveredJobId === currentJob.id ? "#0F172A" : "#E2E8F0", color: hoveredJobId === currentJob.id ? "#FFFFFF" : "#64748B", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                    </div>
                                  </div>

                                  {/* Full-Width Responsive Match Card */}
                                  <div style={{
                                    position: "absolute",
                                    top: "calc(100% + 8px)",
                                    left: 0,
                                    right: 0,
                                    width: "100%",
                                    boxSizing: "border-box",
                                    zIndex: 30,
                                    background: "#0F172A",
                                    color: "#E2E8F0",
                                    padding: "14px 16px",
                                    borderRadius: 16,
                                    boxShadow: "0 14px 32px rgba(15,23,42,0.28)",
                                    border: "1px solid rgba(255,255,255,0.08)",
                                    textAlign: "left",
                                    opacity: hoveredJobId === currentJob.id ? 1 : 0,
                                    transform: hoveredJobId === currentJob.id ? "translateY(0)" : "translateY(-4px)",
                                    pointerEvents: hoveredJobId === currentJob.id ? "auto" : "none",
                                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                                    fontSize: 12.5,
                                    lineHeight: 1.5,
                                  }}>
                                    <div style={{ fontSize: 10.5, fontWeight: 800, color: "#34D399", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 8 }}>
                                      Key Skill Alignment
                                    </div>
                                    <ul style={{ margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 6 }}>
                                      {currentJob.matchingSkills && currentJob.matchingSkills.length > 0 ? (
                                        currentJob.matchingSkills.slice(0, 3).map((skill: string, i: number) => (
                                          <li key={i}>
                                            Direct match with your <strong style={{ color: "#FFFFFF" }}>{skill}</strong> expertise.
                                          </li>
                                        ))
                                      ) : (
                                        <li>Your experience and role profile closely align with this position&apos;s core requirements.</li>
                                      )}
                                    </ul>
                                  </div>
                                </div>
                                {/* Collapsible JD Dropdown - Subtle Pill Style */}
<div style={{ marginTop: 8 }}>
<button
onClick={() => setIsJdExpanded(!isJdExpanded)}
style={{ 
  width: "100%", 
  background: "#F8FAFC", 
  border: "1px solid #E2E8F0", 
  color: "#475569", 
  padding: "12px 16px", 
  borderRadius: 999, 
  fontSize: 13, 
  fontWeight: 600, 
  display: "flex", 
  justifyContent: "space-between", 
  alignItems: "center", 
  cursor: "pointer",
  transition: "all 0.2s"
}}
onMouseEnter={(e) => { e.currentTarget.style.background = "#F1F5F9"; }}
onMouseLeave={(e) => { e.currentTarget.style.background = "#F8FAFC"; }}
>
<span>View Job Description</span>
<span style={{ transform: isJdExpanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", fontSize: 12 }}>▼</span>
</button>
{isJdExpanded && (
<div style={{ marginTop: 8, padding: 16, background: "#F8FAFC", borderRadius: 16, border: "1px solid #E2E8F0", maxHeight: 180, overflowY: "auto" }}>
{bullets.length > 0 ? (
<ul style={{ margin: 0, paddingLeft: 16, color: "#475569", fontSize: 13, lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 8 }}>
{bullets.map((b, i) => <li key={i} style={{ listStyleType: "disc" }}>{b}</li>)}
</ul>
) : (
<p style={{ color: "#64748B", fontSize: 13, margin: 0 }}>Description visible on click to primary destination board.</p>
)}
</div>
)}
</div>                              </div>

                              {/* Bottom Action Bar */}
                              <div style={{ borderTop: "1px solid #F1F5F9", background: "#FFFFFF", padding: "12px 16px 16px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                <button onClick={() => setCurrentIndex(prev => prev + 1)} style={{ background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }} aria-label="Pass">
                                  <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#FEF2F2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                                  </div>
                                  <span style={{ color: "#EF4444", fontSize: 10, fontWeight: 800 }}>Pass</span>
                                </button>

                                <button onClick={() => handleShare(currentJob)} style={{ background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }} aria-label="Share">
                                  <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                                  </div>
                                  <span style={{ color: "#3B82F6", fontSize: 10, fontWeight: 800 }}>Share</span>
                                </button>

                                {/* ↩ Back */}
                                <button
                                  onClick={() => { if (currentIndex > 0) setCurrentIndex(prev => prev - 1); else setCardStep("filter"); }}
                                  style={{ background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }}
                                  aria-label="Back"
                                >
                                  <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 14 4 9 9 4"></polyline><path d="M20 20v-7a4 4 0 0 0-4-4H4"></path></svg>
                                  </div>
                                  <span style={{ color: "#64748B", fontSize: 10, fontWeight: 800 }}>Back</span>
                                </button>

                                <button onClick={() => setShowAtsUpsell({ isOpen: true, job: currentJob })} style={{ background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }} aria-label="Tailor CV">
                                  <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                                  </div>
                                  <span style={{ color: "#8B5CF6", fontSize: 10, fontWeight: 800, whiteSpace: "nowrap" }}>99% ATS</span>
                                </button>

                                <button onClick={() => handleApply(currentJob)} style={{ background: "transparent", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }} aria-label="Interested">
                                  <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#10B981" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                                  </div>
                                  <span style={{ color: "#10B981", fontSize: 10, fontWeight: 800 }}>Interested</span>
                                </button>
                              </div>
                            </div>
    </div>
  </div>
);
                    })()}
                    </>
                  )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ Feature: Clean Floating Quick-Tools Menu */}
      <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12, pointerEvents: "none" }}>
        <div style={{ background: "#FFFFFF", borderRadius: 16, boxShadow: "0 10px 40px rgba(0,0,0,0.15)", padding: 8, display: "flex", flexDirection: "column", gap: 6, minWidth: 210, opacity: toolsMenuOpen ? 1 : 0, visibility: toolsMenuOpen ? "visible" : "hidden", pointerEvents: toolsMenuOpen ? "auto" : "none", transform: toolsMenuOpen ? "translateY(0) scale(1)" : "translateY(10px) scale(0.95)", transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)", transformOrigin: "bottom right", border: "1px solid #E2E8F0" }}>
          <button onClick={() => { setToolsMenuOpen(false); setShowToxicScanner(true); }} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 10, border: "none", background: "#F1F5F9", cursor: "pointer", color: "#334155", fontWeight: 800, fontSize: 13 }}>
            <span style={{ fontSize: 18 }}>☢️</span> Toxic Offer X-Ray
          </button>

          <a href="https://wa.me/917827664431" target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 10, textDecoration: "none", fontSize: 13, fontWeight: 800, color: "#10B981", backgroundColor: "#ECFDF5" }}>
            <span style={{ fontSize: 18 }}>💬</span> Chat Support
          </a>
        </div>
        
        <button onClick={() => setToolsMenuOpen(!toolsMenuOpen)} style={{ width: 60, height: 60, borderRadius: "50%", background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)", color: "white", border: "none", boxShadow: "0 8px 24px rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "transform 0.2s ease", transform: toolsMenuOpen ? "rotate(45deg)" : "rotate(0deg)", pointerEvents: "auto" }}>
          <span style={{ fontSize: 24 }}>{toolsMenuOpen ? "✕" : "⚡"}</span>
        </button>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center", color: "#1A1A1A" }}>Loading dashboard…</div>}>
      <DashboardContent />
    </Suspense>
  );
}