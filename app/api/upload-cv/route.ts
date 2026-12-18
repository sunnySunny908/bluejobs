import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { buildCandidateMatchProfile, evaluateJobRelevance } from '@/lib/job-matcher';

export const maxDuration = 60;

// ==================== TYPES ====================
interface CityCoord {
  name: string;
  lat: number;
  lon: number;
}

interface NormalizedJob {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  postedDate: string;
  work_mode: string;
  employment_type: string;
  source: string;
  salary_min: number | null;
  salary_max: number | null;
  distance: number | null;
  matchPercentage?: number;
  matchReason?: string;
  matchingSkills?: string[];
  _fullText?: string;
}

// ==================== CONSTANTS ====================
const MAJOR_CITIES: CityCoord[] = [
  { name: 'Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'Noida', lat: 28.5355, lon: 77.391 },
  { name: 'Greater Noida', lat: 28.4744, lon: 77.504 },
  { name: 'Gurgaon', lat: 28.4595, lon: 77.0266 },
  { name: 'Gurugram', lat: 28.4595, lon: 77.0266 },
  { name: 'Faridabad', lat: 28.4089, lon: 77.3178 },
  { name: 'Ghaziabad', lat: 28.6692, lon: 77.4538 },
  { name: 'Chandigarh', lat: 30.7333, lon: 76.7794 },
  { name: 'Lucknow', lat: 26.8467, lon: 80.9462 },
  { name: 'Kanpur', lat: 26.4499, lon: 80.3319 },
  { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
  { name: 'Jodhpur', lat: 26.2389, lon: 73.0243 },
  { name: 'Udaipur', lat: 24.5854, lon: 73.7125 },
  { name: 'Dehradun', lat: 30.3165, lon: 78.0322 },
  { name: 'Meerut', lat: 28.9845, lon: 77.7064 },
  { name: 'Agra', lat: 27.1767, lon: 78.0081 },
  { name: 'Varanasi', lat: 25.3176, lon: 82.9739 },
  { name: 'Patna', lat: 25.6093, lon: 85.1376 },
  { name: 'Ranchi', lat: 23.3441, lon: 85.3096 },
  { name: 'Guwahati', lat: 26.1445, lon: 91.7362 },
  { name: 'Bhubaneswar', lat: 20.2961, lon: 85.8245 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'Thane', lat: 19.2183, lon: 72.9781 },
  { name: 'Navi Mumbai', lat: 19.033, lon: 73.0297 },
  { name: 'Ulhasnagar', lat: 19.2215, lon: 73.1645 },
  { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  { name: 'Nashik', lat: 19.9975, lon: 73.7898 },
  { name: 'Nagpur', lat: 21.1458, lon: 79.0882 },
  { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
  { name: 'Surat', lat: 21.1702, lon: 72.8311 },
  { name: 'Vadodara', lat: 22.3072, lon: 73.1812 },
  { name: 'Goa', lat: 15.2993, lon: 74.124 },
  { name: 'Bangalore', lat: 12.9716, lon: 77.5946 },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  { name: 'Coimbatore', lat: 11.0168, lon: 76.9558 },
  { name: 'Kochi', lat: 9.9312, lon: 76.2673 },
  { name: 'Trivandrum', lat: 8.5241, lon: 76.9366 },
  { name: 'Mysore', lat: 12.2958, lon: 76.6394 },
  { name: 'Visakhapatnam', lat: 17.6868, lon: 83.2185 },
  { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  { name: 'Bhopal', lat: 23.2599, lon: 77.4126 },
  { name: 'Indore', lat: 22.7196, lon: 75.8577 },
  { name: 'Raipur', lat: 21.2514, lon: 81.6296 },
  { name: 'Amritsar', lat: 31.634, lon: 74.8723 },
  { name: 'Ludhiana', lat: 30.901, lon: 75.8573 },
];

const STOP_WORDS = new Set([
  'the', 'and', 'is', 'in', 'to', 'of', 'a', 'for', 'with', 'on', 'as', 'by', 'this', 'that', 'it',
  'from', 'or', 'an', 'be', 'are', 'was', 'were', 'been', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'at', 'not', 'but', 'if', 'so',
  'professional', 'summary', 'experience', 'objective', 'profile', 'career', 'team', 'work', 'role',
]);

// ==================== UTILITIES ====================
function stripHtml(html: string): string {
  return (html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function safeTimestamp(dateStr?: string): number {
  if (!dateStr) return Date.now();
  const ts = new Date(dateStr).getTime();
  return Number.isFinite(ts) ? ts : Date.now();
}

function isJobFresh(dateStr?: string, maxDays = 14): boolean {
  if (!dateStr) return true;
  const ts = new Date(dateStr).getTime();
  if (!Number.isFinite(ts)) return true;
  return Date.now() - ts <= maxDays * 24 * 60 * 60 * 1000;
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res.ok ? res : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ==================== SALARY, MODE & DISTANCE HELPERS ====================
function extractJobSalary(title: string, description: string): { min: number | null; max: number | null } {
  const text = `${title} ${description}`.toLowerCase();

  const usdExplicit = text.match(
    /(?:\$\s*([\d,]+(?:\.\d+)?)\s*(k)?\s*(?:-|to|–|—)\s*\$?\s*([\d,]+(?:\.\d+)?)\s*(k)?)|(?:([\d,]+(?:\.\d+)?)\s*(k)?\s*(?:-|to|–|—)\s*([\d,]+(?:\.\d+)?)\s*(k)?\s*usd\b)/i
  );
  if (usdExplicit) {
    const rawMin = usdExplicit[1] || usdExplicit[5];
    const kMin = usdExplicit[2] || usdExplicit[6];
    const rawMax = usdExplicit[3] || usdExplicit[7];
    const kMax = usdExplicit[4] || usdExplicit[8];
    let min = parseFloat(rawMin.replace(/,/g, ''));
    let max = parseFloat(rawMax.replace(/,/g, ''));
    if (kMin || kMax) {
      if (min < 1000) min *= 1000;
      if (max < 1000) max *= 1000;
    }
    if (min >= 10000 && max >= min && max <= 500000) {
      return { min: Math.round(min * 83), max: Math.round(max * 83) };
    }
  }

  const lpaMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:-|to|–|—)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lac)\b/i);
  if (lpaMatch) {
    const min = parseFloat(lpaMatch[1]);
    const max = parseFloat(lpaMatch[2]);
    if (min >= 1 && max >= min && max <= 200) {
      return { min: Math.round(min * 100000), max: Math.round(max * 100000) };
    }
  }

  const inrMatch = text.match(/(?:₹|inr|rs\.?)\s*([\d,]+)\s*(?:-|to|–|—)\s*(?:₹|inr|rs\.?)?\s*([\d,]+)/i);
  if (inrMatch) {
    const min = parseFloat(inrMatch[1].replace(/,/g, ''));
    const max = parseFloat(inrMatch[2].replace(/,/g, ''));
    if (min >= 100000 && max >= min && max <= 50000000) {
      return { min, max };
    }
  }

  return { min: null, max: null };
}

function getWorkMode(location: string, title: string, description: string): string {
  const text = `${location} ${title} ${description}`.toLowerCase();
  if (/\bremote\b/.test(text)) return 'Remote';
  if (/\bhybrid\b/.test(text)) return 'Hybrid';
  return 'On-site';
}

function getEmploymentType(contractTime?: string, title = '', description = ''): string {
  const ct = (contractTime || '').toLowerCase();
  if (ct.includes('full')) return 'Full-time';
  if (ct.includes('part')) return 'Part-time';
  if (ct.includes('contract') || ct.includes('temp')) return 'Contract';
  if (ct.includes('intern')) return 'Internship';

  const text = `${title} ${description}`.toLowerCase();
  if (/\bpart[\s-]?time\b/.test(text)) return 'Part-time';
  if (/\b(contract|freelance|temporary)\b/.test(text)) return 'Contract';
  if (/\bintern(ship)?\b/.test(text)) return 'Internship';
  return 'Full-time';
}

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function getNearbyCities(lat: number, lon: number, radiusKm = 70): string[] {
  return MAJOR_CITIES.filter((c) => calculateDistanceKm(lat, lon, c.lat, c.lon) <= radiusKm).map((c) => c.name);
}

function computeJobDistance(jobLocation: string, userCoords: { lat: number; lon: number } | null): number | null {
  if (!userCoords || !jobLocation) return null;
  const locLower = jobLocation.toLowerCase();
  const matchedCity = MAJOR_CITIES.find((c) => locLower.includes(c.name.toLowerCase()));
  if (!matchedCity) return null;
  return calculateDistanceKm(userCoords.lat, userCoords.lon, matchedCity.lat, matchedCity.lon);
}

// ==================== CV NLP EXTRACTION ====================
function extractCandidateFirstName(text: string): string {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const head = emailMatch ? text.slice(0, emailMatch.index).trim() : text.slice(0, 40).trim();
  const words = head.replace(/[^a-zA-Z\s]/g, ' ').trim().split(/\s+/);
  const first = words[0];
  if (first && first.length >= 2 && first.length <= 20 && !STOP_WORDS.has(first.toLowerCase())) {
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  }
  return '';
}

function extractDynamicRole(text: string): { primaryRole: string; secondaryRoles: string[] } {
  const rolePatterns = [
    /(?:worked as|role of|position of|experience as|currently|formerly|designation\s*:)\s+(?:a|an)?\s*([A-Z][a-zA-Z\s\-&/]{2,45}?)(?:\s+at|\s+in|\s+with|,|\.|\||\n|$)/gi,
    /\b([A-Z][a-zA-Z\s\-&/]{2,40}?\s+(?:Manager|Officer|Analyst|Director|Lead|Specialist|Engineer|Developer|Consultant|Coordinator|Administrator|Executive|Head|Associate|Architect|Accountant|Auditor|Recruiter|Designer|Counsel|Lawyer|Controller|Strategist|Planner|Buyer|Underwriter|Actuary|Owner|Researcher|Writer|Editor|Trainer|Counselor|Representative|Producer|Marketer|Secretary|Advisor|Scientist|Sourcer|Generalist|Partner))\b/g,
  ];

  const found: string[] = [];
  for (const pattern of rolePatterns) {
    let m: RegExpExecArray | null;
    while ((m = pattern.exec(text)) !== null) {
      const cleaned = m[1].replace(/\s+/g, ' ').trim();
      if (cleaned.length >= 4 && cleaned.length <= 50) found.push(cleaned);
    }
  }

  const unique = [...new Set(found)].slice(0, 5);
  return {
    primaryRole: unique[0] || 'Professional',
    secondaryRoles: unique.slice(1),
  };
}

function detectDynamicIndustry(domain: string): string[] {
  const map: Record<string, string[]> = {
    software_frontend_mobile: ['Frontend & Mobile Engineering'],
    software_backend_systems: ['Software & Systems Engineering'],
    data_analytics_bi: ['Data Analytics & Business Intelligence'],
    ai_ml_data_science: ['Artificial Intelligence & Data Science'],
    cloud_devops_infra: ['Cloud Infrastructure & DevOps'],
    cybersecurity_grc: ['Cybersecurity & GRC'],
    qa_automation_testing: ['Software Quality & Test Automation'],
    erp_enterprise_apps: ['Enterprise Apps & ERP Consulting'],
    product_program_mgmt: ['Product & Program Management'],
    design_creative_ux: ['UI/UX Design & Creative'],
    accounting_audit_tax: ['Accounting, Audit & Taxation'],
    payroll_comp_benefits: ['Global Payroll & Compensation'],
    corporate_finance_ib_fpna: ['Corporate Finance, FP&A & Investment Banking'],
    banking_insurance_fintech: ['Banking, Insurance & FinTech'],
    legal_corporate_governance: ['Corporate Legal & Governance'],
    hr_talent_people: ['Human Resources & Talent Acquisition'],
    b2b_enterprise_sales: ['B2B & Enterprise Sales'],
    customer_success_account_mgmt: ['Customer Success & Account Management'],
    digital_growth_marketing: ['Digital & Performance Marketing'],
    brand_content_pr_comms: ['Content, Brand & Corporate Communications'],
    strategy_management_consulting: ['Strategy & Management Consulting'],
    supply_chain_procurement_ops: ['Supply Chain, Procurement & Operations'],
    customer_support_bpo_kpo: ['Customer Experience & BPO/KPO'],
    core_engineering_pharma_edu: ['Core Engineering, Healthcare & Education'],
  };
  return map[domain] || ['General Corporate'];
}

function calculateExperienceTimeline(text: string) {
  const currentYear = new Date().getFullYear();
  // Exclude Academic Projects dates when calculating work experience
  const withoutProjects = text.replace(
    /\n\s*(?:ACADEMIC PROJECTS?|PROJECTS?)\s*\n[\s\S]*?(?=\n\s*(?:EDUCATION|CERTIFICATIONS?|SKILLS|EXPERIENCE|LANGUAGES)\s*\n|$)/gi,
    '\n'
  );

  const dateRangeRegex =
    /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-/]+)?(19\d{2}|20\d{2})\s*(?:-|to|–|—)\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-/]+)?(19\d{2}|20\d{2}|Present|Till\s*date|Current)/gi;

  let totalMonths = 0;
  let roleCount = 0;
  let m: RegExpExecArray | null;

  while ((m = dateRangeRegex.exec(withoutProjects)) !== null) {
    const startYear = parseInt(m[1], 10);
    const endRaw = m[2].toLowerCase();
    const endYear = /present|till|current/.test(endRaw) ? currentYear : parseInt(m[2], 10);
    if (endYear >= startYear && endYear - startYear <= 40) {
      totalMonths += (endYear - startYear) * 12;
      roleCount++;
    }
  }

  const explicitMatch = withoutProjects.match(/(\d+(?:\.\d+)?)\s*\+?\s*years?\s*(?:of\s+)?(?:experience|exp)?/i);
  const explicitYears = explicitMatch ? Math.round(parseFloat(explicitMatch[1])) : 0;
  const totalYears = Math.max(Math.round(totalMonths / 12), explicitYears);

  const lower = text.toLowerCase();
  const leadershipExperience = /\b(led|head of|director|vp|vice president|spearheaded|cfo|cto|cmo|coo)\b/.test(lower);
  const managementExperience = /\b(managed|supervised|team of|mentored)\b/.test(lower);
  const progressionScore = Math.min(roleCount * 15, 100);
  const careerProgression = progressionScore >= 45 ? 'High Growth' : progressionScore >= 15 ? 'Steady Growth' : 'Stable';

  return {
    totalExperienceYears: totalYears,
    relevantExperienceYears: totalYears,
    leadershipExperience,
    managementExperience,
    careerProgression,
    progressionScore,
  };
}

function calculateAdvancedATSScore(text: string, skills: string[]) {
  const lower = text.toLowerCase();
  let score = 0;
  const explanations: string[] = [];

  const headings = ['summary', 'experience', 'education', 'skills', 'projects'];
  const foundHeadings = headings.filter((h) => lower.includes(h)).length;
  score += (foundHeadings / headings.length) * 20;
  if (foundHeadings >= 4) explanations.push('Strong resume section structure');

  const metricsCount = (text.match(/\d+%|\$\d+|₹\d+|\d+\+?\s*(?:years|months|clients|team|respondents|hours)/gi) || []).length;
  score += Math.min((metricsCount / 3) * 30, 30);
  if (metricsCount >= 2) explanations.push('Quantifiable achievements detected');

  score += Math.min((skills.length / 8) * 25, 25);
  if (skills.length >= 6) explanations.push('Comprehensive industry skill set');

  const verbs = ['developed', 'led', 'managed', 'processed', 'resolved', 'optimized', 'implemented', 'audited', 'handled', 'designed', 'collected'];
  const verbCount = verbs.filter((v) => lower.includes(v)).length;
  score += (verbCount / verbs.length) * 15;
  if (verbCount >= 3) explanations.push('Strong action-oriented language');

  if (/\b(bachelor|master|b\.?tech|b\.?c\.?a|m\.?b\.?a|m\.?m\.?s|b\.?com|c\.?a|l\.?l\.?b|degree|university)\b/i.test(lower)) {
    score += 10;
    explanations.push('Education clearly stated');
  }

  return { score: Math.min(100, Math.round(score)), explanations };
}

function estimateAdvancedSalary(
  role: string,
  experienceData: ReturnType<typeof calculateExperienceTimeline>,
  seniority: string,
  coreSkillCount: number
) {
  const years = experienceData.totalExperienceYears;
  let baseSalary = 300000;

  if (years === 0) baseSalary = 320000;
  else if (years <= 2) baseSalary = 420000 + years * 100000;
  else if (years <= 5) baseSalary = 600000 + (years - 2) * 160000;
  else if (years <= 8) baseSalary = 1100000 + (years - 5) * 220000;
  else baseSalary = 1750000 + (years - 8) * 250000;

  if (['Manager', 'Director', 'VP'].includes(seniority)) baseSalary += 450000;
  if (/software|data|devops|cloud|architect|ai|product|investment|chartered/i.test(role)) baseSalary += 250000;
  if (experienceData.leadershipExperience || experienceData.managementExperience) baseSalary += 180000;
  baseSalary += Math.min(coreSkillCount, 8) * 45000;

  const min = Math.max(3, Math.round((baseSalary * 0.9) / 100000));
  const max = Math.max(min + 2, Math.round((baseSalary * 1.15) / 100000));

  return {
    min,
    max,
    currency: 'LPA',
    confidence: 'High',
    reasoning: `Based on ${years}+ years as ${role} (${seniority}) with ${coreSkillCount} verified domain skills.`,
    marketTrend: 'Growing',
    comparableProfiles: [],
    factors: { strengths: 'Verified role & skill alignment', weaknesses: '', marketPosition: 'Competitive' },
  };
}

function buildNegotiationTip(role: string, skills: string[], salaryMax: number): string {
  const topTwo = skills.slice(0, 2).join(' and ');
  if (topTwo) {
    return `Anchor your expected CTC around ₹${salaryMax} LPA by highlighting your hands-on impact in ${topTwo}.`;
  }
  return `Anchor your expected CTC near ₹${salaryMax} LPA and emphasize measurable outcomes from your ${role} experience.`;
}

/**
 * Strict India eligibility check:
 * 1. Rejects any job whose location/title explicitly locks it to a non-Indian country (e.g. "Remote - Mexico", "Remote - US").
 * 2. Requires explicit India/APAC/Global/Anywhere eligibility.
 */
function isIndiaEligibleForRemoteJob(job: NormalizedJob): boolean {
  const locTitle = `${job.location} ${job.title}`.toLowerCase();
  const fullBlob = `${locTitle} ${job._fullText || job.description}`.toLowerCase();

  // 1. Hard location-field country lock check (catches "Remote - Mexico", "Remote - UK", "Remote - Germany", etc.)
  const foreignLocationLock = /\b(usa|u\.s\.|united states|mexico|canada|brazil|argentina|colombia|chile|latam|uk|united kingdom|england|london|ireland|germany|berlin|france|paris|spain|madrid|netherlands|amsterdam|poland|romania|ukraine|portugal|italy|sweden|europe|emea|australia|new zealand|singapore|japan|korea|north america|south america|americas)\b/i;
  if (foreignLocationLock.test(locTitle)) {
    return false;
  }

  // 2. Description restriction blocklist
  const descBlocklist = [
    'us only', 'united states only', 'north america only', 'us citizen', 'green card',
    'w2', 'us work authorization', 'must be located in us', 'must reside in us',
    'eu only', 'uk only', 'canada only', 'latam only', 'emea only',
  ];
  if (descBlocklist.some((b) => fullBlob.includes(b))) {
    return false;
  }

  // 3. Explicit allowlist
  const allowlist = ['india', 'ist', 'asia', 'apac', 'global', 'worldwide', 'anywhere', 'remote (global)', 'utc+5'];
  return allowlist.some((a) => fullBlob.includes(a));
}

// ==================== JOB FETCHERS ====================
async function fetchFromAdzuna(searchTerms: string[], locations: string[]): Promise<NormalizedJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const apiKey = process.env.ADZUNA_API_KEY;
  if (!appId || !apiKey) return [];

  const targetLocations = locations.filter((l) => l.toLowerCase() !== 'remote').slice(0, 2);
  if (targetLocations.length === 0) targetLocations.push('India');

  const tasks: Promise<NormalizedJob[]>[] = [];
  for (const loc of targetLocations) {
    // Run up to 4 role/domain queries per location so Indian non-tech & tech roles both return rich local results
    for (const term of searchTerms.slice(0, 4)) {
      const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${appId}&app_key=${apiKey}&results_per_page=25&what=${encodeURIComponent(term)}&where=${encodeURIComponent(loc)}&max_days_old=14&content-type=application/json`;
      tasks.push(
        (async () => {
          const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 10000);
          if (!res) return [];
          const data = await res.json();
          return (data.results || []).map((job: any): NormalizedJob => {
            const desc = stripHtml(job.description || '');
            return {
              id: `adzuna-${job.id}`,
              title: job.title || 'Unknown Role',
              company: job.company?.display_name || 'Unknown Company',
              location: job.location?.display_name || loc,
              url: job.redirect_url || '#',
              description: desc.slice(0, 500),
              _fullText: desc,
              postedDate: job.created || new Date().toISOString(),
              work_mode: getWorkMode(job.location?.display_name || '', job.title || '', desc),
              employment_type: getEmploymentType(job.contract_time, job.title, desc),
              source: 'Adzuna',
              salary_min: job.salary_min || null,
              salary_max: job.salary_max || null,
              distance: null,
            };
          });
        })()
      );
    }
  }

  const settled = await Promise.allSettled(tasks);
  return settled.filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled').flatMap((r) => r.value);
}

async function fetchFromGreenhouse(searchTerms: string[]): Promise<NormalizedJob[]> {
  const companies = ['airbnb', 'coinbase', 'notion', 'figma', 'canva', 'stripe', 'dropbox', 'zendesk', 'hubspot', 'uber', 'atlassian', 'shopify', 'github', 'gitlab', 'deel', 'rippling'];
  const terms = searchTerms.slice(0, 3).map((t) => t.toLowerCase());

  const settled = await Promise.allSettled(
    companies.map(async (company) => {
      const res = await fetchWithTimeout(`https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`, {}, 5000);
      if (!res) return [];
      const data = await res.json();
      return (data.jobs || [])
        .filter((j: any) => {
          const blob = `${j.title || ''} ${j.content || ''}`.toLowerCase();
          return terms.some((t) => blob.includes(t)) && isJobFresh(j.updated_at);
        })
        .slice(0, 6)
        .map((j: any): NormalizedJob => {
          const desc = stripHtml(j.content || '');
          const salary = extractJobSalary(j.title || '', desc);
          return {
            id: `gh-${company}-${j.id}`,
            title: j.title || 'Unknown Role',
            company: company.charAt(0).toUpperCase() + company.slice(1),
            location: j.location?.name || 'Remote',
            url: j.absolute_url || '#',
            description: desc.slice(0, 500),
            _fullText: desc,
            postedDate: j.updated_at || new Date().toISOString(),
            work_mode: getWorkMode(j.location?.name || '', j.title || '', desc),
            employment_type: getEmploymentType(undefined, j.title, desc),
            source: 'Greenhouse',
            salary_min: salary.min,
            salary_max: salary.max,
            distance: null,
          };
        });
    })
  );

  return settled.filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled').flatMap((r) => r.value);
}

async function fetchFromLever(searchTerms: string[]): Promise<NormalizedJob[]> {
  const companies = ['uber', 'coinbase', 'notion', 'airbnb', 'shopify', 'grammarly', 'coursera', 'figma', 'dropbox', 'spotify'];
  const terms = searchTerms.slice(0, 3).map((t) => t.toLowerCase());

  const settled = await Promise.allSettled(
    companies.map(async (company) => {
      const res = await fetchWithTimeout(`https://api.lever.co/v0/postings/${company}?mode=json`, {}, 5000);
      if (!res) return [];
      const data = await res.json();
      return (Array.isArray(data) ? data : [])
        .filter((j: any) => {
          const blob = `${j.text || ''} ${j.description || ''}`.toLowerCase();
          return terms.some((t) => blob.includes(t)) && isJobFresh(j.createdAt ? new Date(j.createdAt).toISOString() : undefined);
        })
        .slice(0, 6)
        .map((j: any): NormalizedJob => {
          const desc = stripHtml(j.description || '');
          const salary = extractJobSalary(j.text || '', desc);
          return {
            id: `lever-${company}-${j.id}`,
            title: j.text || 'Unknown Role',
            company: company.charAt(0).toUpperCase() + company.slice(1),
            location: j.categories?.location || 'Remote',
            url: j.hostedUrl || '#',
            description: desc.slice(0, 500),
            _fullText: desc,
            postedDate: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
            work_mode: getWorkMode(j.categories?.location || '', j.text || '', desc),
            employment_type: getEmploymentType(j.categories?.commitment, j.text, desc),
            source: 'Lever',
            salary_min: salary.min,
            salary_max: salary.max,
            distance: null,
          };
        });
    })
  );

  return settled.filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled').flatMap((r) => r.value);
}

async function fetchFromRemotive(searchTerms: string[]): Promise<NormalizedJob[]> {
  const queries = searchTerms.slice(0, 2);
  const settled = await Promise.allSettled(
    queries.map(async (term) => {
      const res = await fetchWithTimeout(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(term)}&limit=25`, {}, 6000);
      if (!res) return [];
      const data = await res.json();
      return (data.jobs || []).slice(0, 25).map((j: any, idx: number): NormalizedJob => {
        const desc = stripHtml(j.description || '');
        const salary = extractJobSalary(j.title || '', desc);
        return {
          id: `remotive-${j.id || idx}`,
          title: j.title || 'Unknown Role',
          company: j.company_name || 'Unknown Company',
          location: j.candidate_required_location || 'Remote',
          url: j.url || '#',
          description: desc.slice(0, 500),
          _fullText: desc,
          postedDate: j.publication_date || new Date().toISOString(),
          work_mode: 'Remote',
          employment_type: getEmploymentType(j.job_type, j.title, desc),
          source: 'Remotive',
          salary_min: salary.min,
          salary_max: salary.max,
          distance: null,
        };
      });
    })
  );
  return settled.filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled').flatMap((r) => r.value);
}

async function fetchFromHimalayas(searchTerms: string[]): Promise<NormalizedJob[]> {
  const queries = searchTerms.slice(0, 2);
  const settled = await Promise.allSettled(
    queries.map(async (term) => {
      const res = await fetchWithTimeout(`https://himalayas.app/jobs/api?q=${encodeURIComponent(term)}&limit=25`, {}, 6000);
      if (!res) return [];
      const data = await res.json();
      return (data.jobs || []).slice(0, 25).map((j: any, idx: number): NormalizedJob => {
        const desc = stripHtml(j.description || '');
        const salary = extractJobSalary(j.title || '', desc);
        return {
          id: `himalayas-${j.id || idx}`,
          title: j.title || 'Unknown Role',
          company: j.companyName || j.company?.name || 'Unknown Company',
          location: Array.isArray(j.locationRestrictions) && j.locationRestrictions.length ? j.locationRestrictions.join(', ') : 'Remote',
          url: j.applicationLink || j.guid || '#',
          description: desc.slice(0, 500),
          _fullText: desc,
          postedDate: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : new Date().toISOString(),
          work_mode: 'Remote',
          employment_type: getEmploymentType(j.employmentType, j.title, desc),
          source: 'Himalayas',
          salary_min: salary.min,
          salary_max: salary.max,
          distance: null,
        };
      });
    })
  );
  return settled.filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled').flatMap((r) => r.value);
}

async function fetchFromRemoteOK(searchTerms: string[]): Promise<NormalizedJob[]> {
  const res = await fetchWithTimeout('https://remoteok.com/api', { headers: { 'User-Agent': 'JobSwitchers/1.0' } }, 6000);
  if (!res) return [];
  const data = await res.json();
  const jobs = Array.isArray(data) ? data.slice(1) : [];
  const terms = searchTerms.map((t) => t.toLowerCase());

  return jobs
    .filter((j: any) => {
      const blob = `${j.position || ''} ${(j.tags || []).join(' ')} ${j.description || ''}`.toLowerCase();
      return terms.some((t) => blob.includes(t));
    })
    .slice(0, 30)
    .map((j: any): NormalizedJob => {
      const desc = stripHtml(j.description || '');
      const salary = extractJobSalary(j.position || '', desc);
      return {
        id: `rok-${j.id}`,
        title: j.position || 'Unknown Role',
        company: j.company || 'Unknown Company',
        location: j.location || 'Remote (Global)',
        url: j.url || '#',
        description: desc.slice(0, 500),
        _fullText: desc,
        postedDate: j.epoch ? new Date(j.epoch * 1000).toISOString() : new Date().toISOString(),
        work_mode: 'Remote',
        employment_type: 'Full-time',
        source: 'RemoteOK',
        salary_min: salary.min,
        salary_max: salary.max,
        distance: null,
      };
    });
}

async function fetchFromArbeitnow(searchTerms: string[]): Promise<NormalizedJob[]> {
  const res = await fetchWithTimeout('https://www.arbeitnow.com/api/job-board-api', {}, 6000);
  if (!res) return [];
  const data = await res.json();
  const terms = searchTerms.map((t) => t.toLowerCase());

  return (data.data || [])
    .filter((j: any) => terms.some((t) => `${j.title || ''} ${j.description || ''}`.toLowerCase().includes(t)))
    .slice(0, 25)
    .map((j: any, idx: number): NormalizedJob => {
      const desc = stripHtml(j.description || '');
      const salary = extractJobSalary(j.title || '', desc);
      return {
        id: `arbeit-${j.slug || idx}`,
        title: j.title || 'Unknown Role',
        company: j.company_name || 'Unknown Company',
        location: j.location || 'Remote',
        url: j.url || '#',
        description: desc.slice(0, 500),
        _fullText: desc,
        postedDate: j.created_at ? new Date(j.created_at * 1000).toISOString() : new Date().toISOString(),
        work_mode: j.remote ? 'Remote' : 'On-site',
        employment_type: 'Full-time',
        source: 'Arbeitnow',
        salary_min: salary.min,
        salary_max: salary.max,
        distance: null,
      };
    });
}

// ==================== MAIN POST HANDLER ====================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const { text: rawText, hash, sessionId, location, latitude, longitude } = body || {};
    const text = typeof rawText === 'string' ? rawText.replace(/\u0000/g, ' ').trim() : '';

    if (text.length < 20 || !hash || typeof hash !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'Could not read readable text from this resume. Please upload a text-based PDF or DOCX (not a scanned image).',
        },
        { status: 400 }
      );
    }

    const finalSessionId =
      typeof sessionId === 'string' && sessionId.length >= 10
        ? sessionId
        : `server-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

    // 1. CV Intelligence & Section-Aware 24-Domain Profile
    const candidateFirstName = extractCandidateFirstName(text);
    const roleData = extractDynamicRole(text);
    const experienceData = calculateExperienceTimeline(text);

    const years = experienceData.totalExperienceYears;
    const roleLower = roleData.primaryRole.toLowerCase();
    let seniority = 'Mid-Level';
    if (roleLower.includes('intern') || roleLower.includes('trainee')) seniority = 'Intern';
    else if (years === 0) seniority = 'Fresher';
    else if (years <= 2) seniority = 'Junior';
    else if (years >= 8 && /head|director|vp|manager|cfo|cto|cmo|coo/.test(roleLower)) seniority = 'Manager';
    else if (years >= 5) seniority = 'Senior';

    const matchProfile = buildCandidateMatchProfile(
      text,
      roleData.primaryRole,
      roleData.secondaryRoles,
      years,
      seniority
    );

    const dynamicIndustries = detectDynamicIndustry(matchProfile.domain);
    const atsData = calculateAdvancedATSScore(text, matchProfile.allSkills);
    const salaryData = estimateAdvancedSalary(
      matchProfile.cleanRole,
      experienceData,
      seniority,
      matchProfile.coreSkills.length
    );
    const negotiationTip = buildNegotiationTip(matchProfile.cleanRole, matchProfile.coreSkills, salaryData.max);
    const searchTerms = matchProfile.searchQueries;

    // 2. Location Resolution (70km Radius)
    let searchLocations: string[] = [];
    let userCoords: { lat: number; lon: number } | null = null;

    if (latitude != null && longitude != null && !Number.isNaN(Number(latitude)) && !Number.isNaN(Number(longitude))) {
      const lat = Number(latitude);
      const lon = Number(longitude);
      userCoords = { lat, lon };
      if (lat > 6 && lat < 38 && lon > 68 && lon < 98) {
        const nearby = getNearbyCities(lat, lon, 70);
        searchLocations = nearby.length > 0 ? nearby : location?.trim() ? [location.trim()] : ['India'];
      } else {
        searchLocations = ['USA'];
      }
    } else if (location && location.trim() && location.toLowerCase() !== 'india') {
      const knownCity = MAJOR_CITIES.find((c) => location.toLowerCase().includes(c.name.toLowerCase()));
      if (knownCity) {
        userCoords = { lat: knownCity.lat, lon: knownCity.lon };
        searchLocations = [...new Set([knownCity.name, ...getNearbyCities(knownCity.lat, knownCity.lon, 70)])];
      } else {
        searchLocations = [location.trim(), 'India'];
      }
    } else {
      // Fallback: check if CV header mentions a major Indian city (e.g. "Mumbai, Maharashtra")
      const cvHeader = text.slice(0, 300).toLowerCase();
      const cvCity = MAJOR_CITIES.find((c) => cvHeader.includes(c.name.toLowerCase()));
      if (cvCity) {
        userCoords = { lat: cvCity.lat, lon: cvCity.lon };
        searchLocations = [...new Set([cvCity.name, ...getNearbyCities(cvCity.lat, cvCity.lon, 70)])];
      } else {
        searchLocations = ['India'];
      }
    }

    if (!searchLocations.includes('Remote')) searchLocations.push('Remote');

    // 3. Check 15-Minute Cache (Versioned v4)
    const CACHE_TTL_MS = 15 * 60 * 1000;
    const cacheKey = `jobs_v4_${[...searchLocations].sort().join(',')}`;

    try {
      const cached = await prisma.aiResult.findUnique({
        where: { text_hash_feature_name: { text_hash: hash, feature_name: cacheKey } },
      });
      if (cached?.created_at && Date.now() - new Date(cached.created_at).getTime() < CACHE_TTL_MS) {
        return NextResponse.json(cached.result_json);
      }
    } catch {
      // Non-critical cache read failure
    }

    // 4. Persist CV Records (Non-blocking)
    try {
      await prisma.appSession.upsert({
        where: { session_id: finalSessionId },
        update: { tier: 'free', updated_at: new Date() },
        create: { session_id: finalSessionId, tier: 'free' },
      });

      const resume = await prisma.resume.upsert({
        where: { text_hash: hash },
        update: { session_id: finalSessionId, raw_text: text.slice(0, 5000), summary: text.slice(0, 200) },
        create: { session_id: finalSessionId, text_hash: hash, raw_text: text.slice(0, 5000), summary: text.slice(0, 200) },
      });

      if (resume.id) {
        await Promise.allSettled([
          matchProfile.allSkills.length > 0
            ? prisma.resumeSkill.createMany({
                data: matchProfile.allSkills.map((skill_name) => ({ resume_id: resume.id, skill_name })),
                skipDuplicates: true,
              })
            : Promise.resolve(),
          prisma.atsScore.upsert({
            where: { resume_id: resume.id },
            update: { total_score: atsData.score },
            create: { resume_id: resume.id, total_score: atsData.score },
          }),
          prisma.salaryEstimate.upsert({
            where: { resume_id: resume.id },
            update: {
              conservative: salaryData.min * 100000,
              average: Math.round(((salaryData.min + salaryData.max) / 2) * 100000),
              premium: salaryData.max * 100000,
              currency: 'INR',
            },
            create: {
              resume_id: resume.id,
              conservative: salaryData.min * 100000,
              average: Math.round(((salaryData.min + salaryData.max) / 2) * 100000),
              premium: salaryData.max * 100000,
              currency: 'INR',
            },
          }),
        ]);
      }
    } catch (dbErr) {
      console.warn('Non-critical DB persistence warning:', dbErr);
    }

    // 5. Parallel Job Fetching
    const settled = await Promise.allSettled([
      fetchFromAdzuna(searchTerms, searchLocations),
      fetchFromGreenhouse(searchTerms),
      fetchFromLever(searchTerms),
      fetchFromRemotive(searchTerms),
      fetchFromHimalayas(searchTerms),
      fetchFromRemoteOK(searchTerms),
      fetchFromArbeitnow(searchTerms),
    ]);

    const rawJobs: NormalizedJob[] = settled
      .filter((r): r is PromiseFulfilledResult<NormalizedJob[]> => r.status === 'fulfilled')
      .flatMap((r) => r.value);

    // 6. Strict Domain-Gated Evaluation, Deduplication & Country/Distance Filtering
    const seenUrls = new Set<string>();
    const relevantList: NormalizedJob[] = [];
    const broaderList: NormalizedJob[] = [];

    for (const job of rawJobs) {
      if (!job.url || seenUrls.has(job.url)) continue;
      seenUrls.add(job.url);
      if (!isJobFresh(job.postedDate, 14)) continue;

      const locLower = (job.location || '').toLowerCase();
      const titleLower = (job.title || '').toLowerCase();
      const isRemote = locLower.includes('remote') || titleLower.includes('remote');

      job.distance = isRemote ? 0 : computeJobDistance(job.location, userCoords);

      if (isRemote) {
        if (!isIndiaEligibleForRemoteJob(job)) continue;
      } else {
        if (job.distance !== null && job.distance > 100) continue;
        if (job.distance === null) {
          const isIndian =
            locLower.includes('india') ||
            MAJOR_CITIES.some((c) => locLower.includes(c.name.toLowerCase())) ||
            job.description.toLowerCase().includes('india');
          if (!isIndian) continue;
        }
      }

      const evaluation = evaluateJobRelevance(job.title, job._fullText || job.description, matchProfile);
      delete job._fullText;

      if (!evaluation.isRelevant && !evaluation.isBroaderMatch) continue;

      job.matchPercentage = evaluation.score;
      job.matchReason = evaluation.reason;
      job.matchingSkills = evaluation.matchedSkills;

      if (evaluation.isRelevant) {
        relevantList.push(job);
      } else if (evaluation.isBroaderMatch) {
        broaderList.push(job);
      }
    }

    const sortFn = (a: NormalizedJob, b: NormalizedJob) => {
      const scoreDiff = (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      const distA = a.distance ?? 9999;
      const distB = b.distance ?? 9999;
      if (distA !== distB) return distA - distB;
      return safeTimestamp(b.postedDate) - safeTimestamp(a.postedDate);
    };

    const matchedJobs = relevantList.sort(sortFn).slice(0, 60);
    const otherJobs = broaderList.sort(sortFn).slice(0, 30);

    const withinRadiusCount = matchedJobs.filter(
      (j) => (j.distance !== null && j.distance <= 70) || j.work_mode === 'Remote'
    ).length;

    const payload = {
      success: true,
      sessionId: finalSessionId,
      textHash: hash,
      candidateFirstName,
      primaryRole: matchProfile.primaryRole,
      secondaryRoles: matchProfile.secondaryRoles,
      seniority,
      totalExperienceYears: experienceData.totalExperienceYears,
      relevantExperienceYears: experienceData.relevantExperienceYears,
      careerProgressionAnalysis: experienceData.careerProgression,
      progressionScore: experienceData.progressionScore,
      leadershipExposure: experienceData.leadershipExperience,
      skills: matchProfile.allSkills,
      advancedSkills: matchProfile.coreSkills.slice(0, 5),
      industries: dynamicIndustries,
      atsScore: atsData.score,
      atsExplanations: atsData.explanations,
      salaryEstimate: salaryData,
      negotiationTip,
      matchedJobs,
      otherJobs,
      totalMatches: matchedJobs.length,
      otherJobsCount: otherJobs.length,
      totalRawJobs: rawJobs.length,
      withinRadiusCount,
      searchTermsUsed: searchTerms,
      weightedJobMatching: true,
      includeMatchReasons: true,
      source: 'Section-Aware 24-Domain Semantic Engine',
      location: searchLocations.join(', '),
      message:
        matchedJobs.length > 0
          ? `Found ${matchedJobs.length} verified relevant jobs (${withinRadiusCount} within 70km/Remote).`
          : 'No 52%+ exact-domain matches found nearby. Check adjacent domain matches below.',
    };

    // 7. Write to 15-Minute Cache
    try {
      await prisma.aiResult.upsert({
        where: { text_hash_feature_name: { text_hash: hash, feature_name: cacheKey } },
        update: { result_json: payload as any, created_at: new Date() },
        create: { text_hash: hash, feature_name: cacheKey, result_json: payload as any },
      });
    } catch {
      // Non-critical cache write failure
    }

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error('Upload CV Backend Error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}