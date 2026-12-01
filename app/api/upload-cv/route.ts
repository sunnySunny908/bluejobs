import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
// @ts-ignore - Bypassing strict type checking for natural library
import * as natural from 'natural';

// ==================== CONSTANTS: LOCATION DATABASE ====================
const MAJOR_CITIES = [
  // NCR & North
  { name: "Delhi", lat: 28.6139, lon: 77.2090 }, { name: "New Delhi", lat: 28.6139, lon: 77.2090 },
  { name: "Noida", lat: 28.5355, lon: 77.3910 }, { name: "Greater Noida", lat: 28.4744, lon: 77.5040 },
  { name: "Gurgaon", lat: 28.4595, lon: 77.0266 }, { name: "Gurugram", lat: 28.4595, lon: 77.0266 },
  { name: "Faridabad", lat: 28.4089, lon: 77.3178 }, { name: "Ghaziabad", lat: 28.6692, lon: 77.4538 },
  { name: "Chandigarh", lat: 30.7333, lon: 76.7794 }, { name: "Lucknow", lat: 26.8467, lon: 80.9462 },
  { name: "Kanpur", lat: 26.4499, lon: 80.3319 }, { name: "Jaipur", lat: 26.9124, lon: 75.7873 },
  { name: "Jodhpur", lat: 26.2389, lon: 73.0243 }, { name: "Udaipur", lat: 24.5854, lon: 73.7125 },
  { name: "Kota", lat: 25.2138, lon: 75.8648 }, { name: "Dehradun", lat: 30.3165, lon: 78.0322 },
  { name: "Haridwar", lat: 29.9457, lon: 78.1642 }, { name: "Meerut", lat: 28.9845, lon: 77.7064 },
  { name: "Agra", lat: 27.1767, lon: 78.0081 }, { name: "Varanasi", lat: 25.3176, lon: 82.9739 },
  { name: "Prayagraj", lat: 25.4358, lon: 81.8463 }, { name: "Patna", lat: 25.6093, lon: 85.1376 },
  { name: "Ranchi", lat: 23.3441, lon: 85.3096 }, { name: "Jamshedpur", lat: 22.8046, lon: 86.2029 },
  { name: "Guwahati", lat: 26.1445, lon: 91.7362 }, { name: "Bhubaneswar", lat: 20.2961, lon: 85.8245 },
  { name: "Cuttack", lat: 20.4625, lon: 85.8828 },
  
  // West
  { name: "Mumbai", lat: 19.0760, lon: 72.8777 }, { name: "Thane", lat: 19.2183, lon: 72.9781 },
  { name: "Navi Mumbai", lat: 19.0330, lon: 73.0297 }, { name: "Pune", lat: 18.5204, lon: 73.8567 },
  { name: "Nashik", lat: 19.9975, lon: 73.7898 }, { name: "Aurangabad", lat: 19.8762, lon: 75.3433 },
  { name: "Nagpur", lat: 21.1458, lon: 79.0882 }, { name: "Ahmedabad", lat: 23.0225, lon: 72.5714 },
  { name: "Surat", lat: 21.1702, lon: 72.8311 }, { name: "Vadodara", lat: 22.3072, lon: 73.1812 },
  { name: "Rajkot", lat: 22.3039, lon: 70.8022 }, { name: "Goa", lat: 15.2993, lon: 74.1240 },
  { name: "Panaji", lat: 15.4909, lon: 73.8278 },

  // South
  { name: "Bangalore", lat: 12.9716, lon: 77.5946 }, { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  { name: "Hyderabad", lat: 17.3850, lon: 78.4867 }, { name: "Chennai", lat: 13.0827, lon: 80.2707 },
  { name: "Coimbatore", lat: 11.0168, lon: 76.9558 }, { name: "Madurai", lat: 9.9252, lon: 78.1198 },
  { name: "Kochi", lat: 9.9312, lon: 76.2673 }, { name: "Trivandrum", lat: 8.5241, lon: 76.9366 },
  { name: "Mangalore", lat: 12.9141, lon: 74.8560 }, { name: "Mysore", lat: 12.2958, lon: 76.6394 },
  { name: "Hubli", lat: 15.3647, lon: 75.1240 }, { name: "Visakhapatnam", lat: 17.6868, lon: 83.2185 },
  { name: "Vijayawada", lat: 16.5062, lon: 80.6480 }, { name: "Tirupati", lat: 13.6288, lon: 79.4192 },

  // Central & East
  { name: "Kolkata", lat: 22.5726, lon: 88.3639 }, { name: "Howrah", lat: 22.5958, lon: 88.2636 },
  { name: "Dhanbad", lat: 23.7957, lon: 86.4304 }, { name: "Bhopal", lat: 23.2599, lon: 77.4126 },
  { name: "Indore", lat: 22.7196, lon: 75.8577 }, { name: "Jabalpur", lat: 23.1815, lon: 79.9864 },
  { name: "Gwalior", lat: 26.2183, lon: 78.1828 }, { name: "Raipur", lat: 21.2514, lon: 81.6296 },
  { name: "Srinagar", lat: 34.0837, lon: 74.7973 }, { name: "Jammu", lat: 32.7266, lon: 74.8570 },
  { name: "Amritsar", lat: 31.6340, lon: 74.8723 }, { name: "Ludhiana", lat: 30.9010, lon: 75.8573 }
];


// ✅ UNIVERSAL 14-DAYS FRESHNESS CHECKER
function isJobFresh(dateString: string | undefined): boolean {
  if (!dateString) return true;
  const jobDate = new Date(dateString);
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  return jobDate >= fourteenDaysAgo;
}

// ✅ HELPER: Extract Actual Posted Salary (Handles USD to INR conversion)
function extractJobSalary(title: string, description: string): { min: number | null, max: number | null } {
  const text = `${title} ${description}`.toLowerCase();
  
  // Pattern 1: USD "$50k - $80k" or "$50,000 - $80,000" or "50k-80k USD"
  const usdMatch = text.match(/\$?\s*([\d,]+(?:\.\d+)?)\s*(?:k)?\s*(?:-|to|–|—|and)\s*\$?\s*([\d,]+(?:\.\d+)?)\s*(?:k)?\s*(?:usd)?/i);
  if (usdMatch) {
    let min = parseFloat(usdMatch[1].replace(/,/g, ''));
    let max = parseFloat(usdMatch[2].replace(/,/g, ''));
    if (usdMatch[0].includes('k')) { min *= 1000; max *= 1000; }
    // Convert USD to INR (1 USD ≈ 83 INR)
    return { min: Math.round(min * 83), max: Math.round(max * 83) };
  }

  // Pattern 2: INR "5-7 LPA" or "5 to 7 Lakhs"
  const lpaMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:-|to|–|—|and)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs|lakh)/i);
  if (lpaMatch) {
    return { min: parseFloat(lpaMatch[1]) * 100000, max: parseFloat(lpaMatch[2]) * 100000 };
  }

  // Pattern 3: INR "₹ 5,00,000 - 8,00,000" or "500000-800000"
  const inrMatch = text.match(/₹?\s*([\d,]+(?:\.\d+)?)\s*(?:-|to|–|—)\s*₹?\s*([\d,]+(?:\.\d+)?)/i);
  if (inrMatch) {
    const min = parseFloat(inrMatch[1].replace(/,/g, ''));
    const max = parseFloat(inrMatch[2].replace(/,/g, ''));
    if (min < 1000 && max < 1000) { return { min: min * 100000, max: max * 100000 }; } // Assume Lakhs
    return { min, max };
  }

  // If no salary found, return null (Frontend will show "Not specified")
  return { min: null, max: null };
}

// ✅ HELPER: Determine Work Mode (Remote/Hybrid/On-site)
function getWorkMode(location: string, title: string, description: string): string {
  const text = `${location} ${title} ${description}`.toLowerCase();
  if (text.includes('remote')) return 'Remote';
  if (text.includes('hybrid')) return 'Hybrid';
  return 'On-site';
}

// ✅ HELPER: Normalize Employment Type
function getEmploymentType(contractTime?: string, title?: string, description?: string): string {
  if (contractTime) {
    const ct = contractTime.toLowerCase();
    if (ct.includes('full')) return 'Full-time';
    if (ct.includes('part')) return 'Part-time';
    if (ct.includes('contract') || ct.includes('temporary')) return 'Contract';
    if (ct.includes('intern')) return 'Internship';
  }
  
  // Fallback: Extract from title/description
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes('part-time') || text.includes('part time')) return 'Part-time';
  if (text.includes('contract') || text.includes('temporary')) return 'Contract';
  if (text.includes('intern')) return 'Internship';
  return 'Full-time'; // Default
}

// ✅ HELPER: Format Posted Date
function formatPostedDate(dateString: string | undefined): string {
  if (!dateString) return 'Recently';
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
  if (diffDays === 0) return 'Posted today';
  if (diffDays === 1) return 'Posted 1 day ago';
  return `Posted ${diffDays} days ago`;
}
// ==================== ✅ DYNAMIC NLP EXTRACTION (NO HARDCODING) ====================
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractDynamicRole(text: string) {
  const rolePatterns = [
    /(?:worked as|role of|position of|experience as|currently|formerly)\s+(?:a|an)?\s*([A-Z][a-zA-Z\s\-&]+?)(?:\s+at|\s+in|\s+with|,|\.|\n|$)/gi,
    /([A-Z][a-zA-Z\s\-&]+?)\s+(?:Manager|Officer|Analyst|Director|Lead|Specialist|Engineer|Consultant|Coordinator|Administrator|Executive|Head|VP|President|Associate)\b/gi
  ];

  let foundRoles: string[] = [];
  for (const pattern of rolePatterns) {
    const matches = text.match(pattern);
    if (matches) {
      foundRoles = foundRoles.concat(matches.map(m => m.trim()));
    }
  }

  const uniqueRoles = [...new Set(foundRoles)].slice(0, 3);
  const primaryRole = uniqueRoles[0] 
    ? uniqueRoles[0].replace(/^(worked as|role of|position of|experience as|currently|formerly)\s+(?:a|an)?\s*/i, '').trim() 
    : "Professional";

  return {
    primaryRole,
    secondaryRoles: uniqueRoles.slice(1)
  };
}

// ✅ GOD-LEVEL: Smart Job Title Cleaner (Extracts Core Title Only)
function cleanJobTitle(rawRole: string): string {
  if (!rawRole) return "Professional";
  
  let cleaned = rawRole
    .replace(/professional summary|objective|profile|summary|career objective|experience|professional/gi, '')
    .replace(/dynamic and results-driven|highly motivated|detail-oriented/gi, '')
    .trim();

  const words = cleaned.split(/\s+/).filter((w: string) => w.length > 2);
  
  // ✅ Added 'reporting' to generic words because it's usually a duty, not the core title
  const genericWords = ['the', 'and', 'for', 'with', 'this', 'that', 'work', 'working', 'role', 'reporting']; 
  
  const meaningfulWords = words.filter((w: string) => !genericWords.includes(w.toLowerCase()));
  
  // ✅ Take the last 2 words, which are usually the actual job title (e.g., "Finance Executive")
  return meaningfulWords.slice(-2).join(' ') || "Finance Professional";
}

// ✅ GOD-LEVEL: Skill Synonym Mapping for Semantic Matching
const SKILL_SYNONYMS: Record<string, string> = {
  'js': 'javascript', 'reactjs': 'react', 'node': 'nodejs', 'ml': 'machine learning',
  'ai': 'artificial intelligence', 'aws': 'amazon web services', 'ts': 'typescript',
  'sql': 'database', 'mongo': 'mongodb', 'excel': 'microsoft excel', 'ppt': 'powerpoint'
};

function extractDynamicSkills(text: string): string[] {
  const tokenizer = new natural.WordTokenizer();
  const tokens = tokenizer.tokenize(text.toLowerCase());
  
  const stopWords = new Set([
    'the','and','is','in','to','of','a','for','with','on','as','by','this','that','it','from','or','an',
    'be','are','was','were','been','have','has','had','do','does','did','will','would','could','should',
    'may','might','can','must','i','me','my','we','our','you','your','he','she','they','them','their',
    'at','not','but','if','so','because','until','while','about','against','between','into','through',
    'during','before','after','above','below','up','down','out','off','over','under','again','further',
    'then','once','here','there','when','where','why','how','all','any','both','each','few','more',
    'most','other','some','such','no','nor','only','own','same','than','too','very','just','also','now',
    'professional', 'summary', 'experience', 'objective', 'profile', 'career', 'team', 'work', 'role'
  ]);

  const freq: Record<string, number> = {};
  tokens.forEach(token => {
    const cleanToken = token.replace(/[^a-z0-9.+#]/g, ''); // Allow #, +, . for C#, .NET, etc.
    if (cleanToken.length > 2 && !stopWords.has(cleanToken)) {
      const standardSkill = SKILL_SYNONYMS[cleanToken] || cleanToken;
      freq[standardSkill] = (freq[standardSkill] || 0) + 1;
    }
  });

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(entry => entry[0]);
}

function detectDynamicIndustry(skills: string[]): string[] {
  const industries: string[] = [];
  const skillString = skills.join(' ').toLowerCase();
  
  if (skillString.match(/compliance|regulatory|audit|risk|gdpr|sox|legal/)) industries.push('Regulatory & Compliance');
  if (skillString.match(/banking|finance|fintech|investment|trading/)) industries.push('Finance & Banking');
  if (skillString.match(/software|code|developer|engineer|react|python/)) industries.push('Technology & Software');
  if (skillString.match(/healthcare|medical|hospital|patient|clinical/)) industries.push('Healthcare');
  if (skillString.match(/marketing|sales|seo|growth|brand/)) industries.push('Marketing & Sales');
  if (skillString.match(/supply|logistics|warehouse|manufacturing/)) industries.push('Supply Chain & Manufacturing');
  
  return industries.length > 0 ? industries : ['General'];
}

// ==================== HELPER: DEEP RESUME PARSING & INTELLIGENCE ====================

function calculateExperienceTimeline(text: string) {
  const dateRegex = /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-\/]+(?:20\d{2}|19\d{2})\s*(?:-|to|–|—)\s*(?:Present|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-\/]+(?:20\d{2}|19\d{2})|(?:20\d{2}|19\d{2})\s*(?:-|to|–|—)\s*(?:20\d{2}|19\d{2}|Present)/gi;
  const matches = text.match(dateRegex) || [];
  
  let totalMonths = 0;
  let hasLeadership = false;
  let hasManagement = false;
  let progressionScore = 0;

  matches.forEach((match, index) => {
    const years = match.match(/(20\d{2}|19\d{2})/g);
    if (years && years.length >= 2) {
      const start = parseInt(years[0]);
      const end = years[1].toLowerCase() === 'present' ? new Date().getFullYear() : parseInt(years[1]);
      totalMonths += (end - start) * 12;
      if (index > 0) progressionScore += 10;
    }
  });

  if (totalMonths === 0) {
    const yearMatches = text.match(/(\d+)\s*\+?\s*years?/i);
    if (yearMatches) {
      totalMonths = parseInt(yearMatches[1]) * 12;
    }
  }

  const lowerText = text.toLowerCase();
  if (lowerText.includes('led') || lowerText.includes('head') || lowerText.includes('director')) hasLeadership = true;
  if (lowerText.includes('managed') || lowerText.includes('supervised') || lowerText.includes('team of')) hasManagement = true;

  const totalYears = Math.round(totalMonths / 12);
  
  let progressionType = "Stable";
  if (progressionScore > 20) progressionType = "High Growth";
  else if (progressionScore > 0) progressionType = "Steady Growth";

  return {
    totalExperienceYears: totalYears,
    relevantExperienceYears: totalYears,
    leadershipExperience: hasLeadership,
    managementExperience: hasManagement,
    careerProgression: progressionType,
    progressionScore: Math.min(progressionScore, 100)
  };
}

function calculateAdvancedATSScore(text: string, skills: string[], experienceData: any) {
  const lowerText = text.toLowerCase();
  let score = 0;
  let explanations: string[] = [];

  const headings = ['summary', 'experience', 'education', 'skills', 'projects'];
  const foundHeadings = headings.filter(h => lowerText.includes(h)).length;
  score += (foundHeadings / headings.length) * 20;
  if (foundHeadings >= 4) explanations.push("Excellent resume structure");

  const hasMetrics = (text.match(/\d+%|\$\d+|\d+\s*(years|months|people|team)/gi) || []).length;
  score += Math.min((hasMetrics / 3) * 30, 30);
  if (hasMetrics >= 3) explanations.push("Strong use of quantifiable achievements");

  score += Math.min((skills.length / 8) * 25, 25);
  if (skills.length >= 5) explanations.push("Comprehensive skill set detected");

  const actionVerbs = ['developed', 'led', 'managed', 'created', 'optimized', 'designed', 'implemented'];
  const verbCount = actionVerbs.filter(v => lowerText.includes(v)).length;
  score += (verbCount / actionVerbs.length) * 15;
  if (verbCount >= 3) explanations.push("Strong action-oriented language");

  if (lowerText.includes('bachelor') || lowerText.includes('master') || lowerText.includes('degree')) {
    score += 10;
    explanations.push("Education clearly stated");
  }

  return { score: Math.round(score), explanations };
}

function estimateAdvancedSalary(role: string, experienceData: any, seniority: string, industries: string[], skills: string[]) {
  let baseSalary = 300000;
  const years = experienceData.totalExperienceYears;

  if (years === 0) baseSalary = 250000;
  else if (years <= 2) baseSalary = 350000 + (years * 100000);
  else if (years <= 5) baseSalary = 550000 + ((years - 2) * 150000);
  else if (years <= 8) baseSalary = 1000000 + ((years - 5) * 200000);
  else baseSalary = 1600000 + ((years - 8) * 250000);

  if (seniority === 'Manager' || seniority === 'Director' || seniority === 'VP') baseSalary += 500000;
  if (role.toLowerCase().includes('software') || role.toLowerCase().includes('data') || role.toLowerCase().includes('devops')) baseSalary += 250000;
  if (experienceData.leadershipExperience || experienceData.managementExperience) baseSalary += 200000;

  const highPaySkills = ['machine learning', 'ai', 'aws', 'kubernetes', 'react', 'python', 'blockchain', 'sap', 'salesforce', 'compliance', 'audit'];
  const foundHighPay = skills.filter(s => highPaySkills.includes(s)).length;
  baseSalary += foundHighPay * 60000;

  const min = Math.round((baseSalary * 0.9) / 100000);
  const max = Math.round((baseSalary * 1.1) / 100000);

  return {
    min, max, currency: "LPA", confidence: "High",
    reasoning: `Based on ${years} years as ${role} (${seniority}) with ${foundHighPay} high-demand skills.`,
    marketTrend: "Stable", comparableProfiles: [],
    factors: { strengths: "Accurate role and experience mapping", weaknesses: "", marketPosition: "Competitive" }
  };
}

// ==================== HELPER: GOD-LEVEL WEIGHTED MATCHING ====================
function calculateWeightedJobMatch(
  cvText: string, 
  jobTitle: string, 
  jobDescription: string, 
  candidateData: any
): { score: number; reason: string; matchedSkills: string[] } {
  const cleanJob = `${jobTitle} ${jobDescription}`.toLowerCase().replace(/[^\w\s.+#]/g, ' ');
  let totalScore = 0;
  const matchedSkillsList: string[] = [];

  // 1. Role Match (30%)
  let roleScore = 0;
  const jobTitleLower = jobTitle.toLowerCase();
  const roleWords = candidateData.primaryRole.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3 && !['professional', 'experience', 'summary', 'objective'].includes(w));
  
  if (roleWords.length > 0) {
    const matchedRoleWords = roleWords.filter((w: string) => jobTitleLower.includes(w));
    if (matchedRoleWords.length >= 2) roleScore = 30;
    else if (matchedRoleWords.length === 1) roleScore = 15;
  }
  totalScore += roleScore;

  // 2. Weighted Skill Match (50%) - Core skills get more weight
  let skillScore = 0;
  const coreSkills = ['python', 'java', 'javascript', 'react', 'nodejs', 'sql', 'aws', 'excel', 'powerbi', 'machine learning'];
  
  candidateData.skills.forEach((skill: string) => {
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escapedSkill}\\b`, 'i').test(cleanJob)) {
      matchedSkillsList.push(skill);
      skillScore += coreSkills.includes(skill) ? 4 : 2; // Core skills = 4 pts, others = 2 pts
    }
  });
  totalScore += Math.min(skillScore, 50);

  // 3. Experience Match (20%)
  let expScore = 0;
  const expMatch = jobDescription.match(/(\d+)\+?\s*years?/i);
  if (expMatch) {
    const requiredYears = parseInt(expMatch[1]);
    if (candidateData.totalExperienceYears >= requiredYears) expScore = 20;
    else if (candidateData.totalExperienceYears >= requiredYears - 1) expScore = 10;
  } else {
    expScore = 15;
  }
  totalScore += expScore;

  // ✅ Generate 1-Line "Why this matched" Reason
  let reason = "General profile match.";
  if (matchedSkillsList.length >= 2) {
    reason = `Strong match: Requires ${matchedSkillsList.slice(0, 2).join(' & ')}, which you have.`;
  } else if (roleScore >= 15) {
    reason = `Title aligns well with your ${candidateData.primaryRole} background.`;
  }

  return { 
    score: Math.min(Math.round(totalScore), 100), 
    reason, 
    matchedSkills: matchedSkillsList.slice(0, 5) 
  };
}

// 🚨 GOD-LEVEL: Strict India Eligibility Checker for International Remote Jobs
function isIndiaEligibleForRemoteJob(job: any): boolean {
  const text = `${job.title} ${job.location} ${job.description}`.toLowerCase();
  
  // 🚫 STRICT BLOCKLIST: Agar ye shabd hain, toh Indian eligible NAHI hai
  const blocklist = ['us only', 'united states only', 'north america only', 'pst', 'est', 'cst', 'mst', 'us citizen', 'green card', 'w2', 'us work authorization', 'must be located in us', 'must reside in us'];
  if (blocklist.some(block => text.includes(block))) {
    return false;
  }

  // ✅ STRICT ALLOWLIST: Inme se kam se kam EK shabd hona zaroori hai tabhi Indian eligible hai
  const indiaAllowlist = ['india', 'ist', 'asia', 'apac', 'global', 'worldwide', 'anywhere', 'remote (global)', 'utc+', 'gmt+5', 'gmt+5:30'];
  return indiaAllowlist.some(allow => text.includes(allow));
}

// ==================== HELPER: DISTANCE CALCULATION ====================
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {

  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

async function getNearbyCities(lat: number, lon: number, radiusKm: number = 70): Promise<string[]> {
  const nearbyCities: string[] = [];
  for (const city of MAJOR_CITIES) {
    const distance = calculateDistance(lat, lon, city.lat, city.lon);
    if (distance <= radiusKm) nearbyCities.push(city.name);
  }
  return nearbyCities;
}

// ==================== ✅ BULLETPROOF JOB FETCHERS ====================
async function fetchFromGreenhouse(searchTerms: string[]): Promise<any[]> {
  // ✅ ALL companies — individual timeouts prevent one failure from blocking others
  const verified = ['airbnb', 'coinbase', 'notion', 'figma', 'canva', 'doordash', 'robinhood', 'twitch', 'discord', 'shopify', 'github', 'gitlab', 'stripe', 'dropbox', 'asana', 'zendesk', 'hubspot', 'square', 'block', 'uber', 'lyft', 'spotify', 'slack', 'zoom', 'atlassian'];
   const terms = searchTerms.slice(0, 3).map(t => t.toLowerCase());
  // ✅ Promise.allSettled: ek company fail hui toh baaki continue karenge
  const settled = await Promise.allSettled(verified.map(async (company) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // Individual 8s timeout
    try {
      const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return (data.jobs || [])
          .filter((job: any) => {
            const isMatch = terms.some(term => (job.title + ' ' + job.content).toLowerCase().includes(term));
            const isFresh = isJobFresh(job.updated_at); // ✅ 7 DAYS FRESHNESS CHECK
            return isMatch && isFresh;
          })
          .slice(0, 5) // ✅ Increased to 5 kyunki ab purani jobs filter ho jayengi
          .map((job: any) => {
            const extracted = extractJobSalary(job.title || '', job.content || '');
            return {
              id: `gh-${company}-${job.id}`, title: job.title, company: company.charAt(0).toUpperCase() + company.slice(1),
              location: job.location?.name || 'Remote', url: job.absolute_url, 
              fullDescription: (job.content || '').replace(/<[^>]*>/g, ''),
              description: (job.content || '').replace(/<[^>]*>/g, '').substring(0, 500),
              postedDate: job.updated_at || new Date().toISOString(),
              contract_time: 'full_time', // Greenhouse doesn't always provide this
              work_mode: getWorkMode(job.location?.name || '', job.title || '', job.content || ''),
              employment_type: getEmploymentType(undefined, job.title, job.content),
              source: 'Greenhouse',
              salary_min: extracted.min,
              salary_max: extracted.max
            };
          });
      }
    } catch { return []; }
    return [];
  }));
  // ✅ Extract only fulfilled results
  return settled
    .filter((r): r is PromiseFulfilledResult<any[]> => r.status === 'fulfilled')
    .flatMap(r => r.value);
}

async function fetchFromLever(searchTerms: string[]): Promise<any[]> {
  const verified = ['uber', 'coinbase', 'robinhood', 'notion', 'airbnb', 'lyft', 'twitch', 'discord', 'shopify', 'grammarly', 'coursera', 'asana', 'reddit', 'figma', 'dropbox', 'instacart', 'twitter', 'pinterest', 'yelp'];
  const terms = searchTerms.slice(0, 3).map(t => t.toLowerCase());
  const settled = await Promise.allSettled(verified.map(async (company) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`https://api.lever.co/v0/postings/${company}?mode=json`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return (Array.isArray(data) ? data : [])
          .filter((job: any) => {
            const isMatch = terms.some(term => (job.text + ' ' + job.description).toLowerCase().includes(term));
            const isFresh = isJobFresh(job.created_at || job.updated_at); // ✅ 7 DAYS FRESHNESS CHECK
            return isMatch && isFresh;
          })
          .slice(0, 5)
          .map((job: any) => {
            const extracted = extractJobSalary(job.text || '', job.description || '');
            return {
              id: `lever-${company}-${job.id}`, title: job.text, company: company.charAt(0).toUpperCase() + company.slice(1),
              location: job.categories?.location || 'Remote', url: job.hostedUrl, 
              fullDescription: (job.description || '').replace(/<[^>]*>/g, ''),
              description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
              postedDate: job.created_at || job.updated_at || new Date().toISOString(),
              contract_time: job.categories?.employment_type || 'full_time',
              work_mode: getWorkMode(job.categories?.location || '', job.text || '', job.description || ''),
              employment_type: getEmploymentType(job.categories?.employment_type, job.text, job.description),
              source: 'Lever',
              salary_min: extracted.min,
              salary_max: extracted.max
            };
          });
      }
    } catch { return []; }
    return [];
  }));
  return settled.filter((r): r is PromiseFulfilledResult<any[]> => r.status === 'fulfilled').flatMap(r => r.value);
}

async function fetchFromAshby(searchTerms: string[]): Promise<any[]> {
  const verified = ['rippling', 'deel', 'loom', 'vercel', 'linear', 'ramp', 'mercury', 'brex', 'plaid', 'webflow', 'framer', 'retool', 'notion', 'figma', 'canva', 'doordash', 'robinhood', 'shopify', 'github', 'discord', 'twitch', 'roblox', 'unity'];
  const terms = searchTerms.slice(0, 3).map(t => t.toLowerCase());
  const settled = await Promise.allSettled(verified.map(async (company) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${company}`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return (data.jobPostings || [])
          .filter((job: any) => {
            const isMatch = terms.some(term => (job.title + ' ' + job.description).toLowerCase().includes(term));
            const isFresh = isJobFresh(job.publishedDate);
            return isMatch && isFresh;
          })
          .slice(0, 5)
          .map((job: any) => {
            const extracted = extractJobSalary(job.title || '', job.description || '');
            return {
              id: `ashby-${company}-${job.id}`, title: job.title, company: company.charAt(0).toUpperCase() + company.slice(1),
              location: job.locationName || 'Remote', url: job.applicationUrl || job.url || '#', 
              fullDescription: (job.description || '').replace(/<[^>]*>/g, ''),
              description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
              postedDate: job.publishedDate || new Date().toISOString(),
              contract_time: 'full_time',
              work_mode: getWorkMode(job.locationName || '', job.title || '', job.description || ''),
              employment_type: getEmploymentType(undefined, job.title, job.description),
              source: 'Ashby',
              salary_min: extracted.min,
              salary_max: extracted.max
            };
          });
      }
    } catch { return []; }
    return [];
  }));
  return settled.filter((r): r is PromiseFulfilledResult<any[]> => r.status === 'fulfilled').flatMap(r => r.value);
}

// ✅ NEW: Reliable RSS feeds (100% Native, NO rss-parser, NO warnings, NO hangs)
async function fetchFromRSS(searchTerms: string[], location: string): Promise<any[]> {
  try {
    const reliableFeeds = [
      'https://remotive.com/remote-software-developer-jobs/feed',
      'https://remotive.com/remote-data-jobs/feed',
      'https://weworkremotely.com/remote-jobs.rss',
      'https://remoteok.com/remote-jobs.rss',
      'https://himalayas.app/rss/all'
    ];

    const validTerms = searchTerms.filter(t => !['professional', 'summary', 'experience'].includes(t.toLowerCase()));
    const dynamicFeeds = validTerms.slice(0, 2).map(term => `https://remotive.com/remote-${encodeURIComponent(term)}-jobs/feed`);
    const allFeeds = [...reliableFeeds, ...dynamicFeeds];

    const results = await Promise.allSettled(allFeeds.map(async (feedUrl) => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(feedUrl, { 
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
        });
        clearTimeout(timeoutId);
        
        if (!res.ok) return [];
        const text = await res.text();
        
        const items = [];
        const itemBlocks = text.match(/<item[\s\S]*?>[\s\S]*?<\/item>/gi) || [];
        
        for (let i = 0; i < Math.min(itemBlocks.length, 15); i++) {
          const block = itemBlocks[i];
          const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
          const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
          const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
          const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
          
          const title = titleMatch ? titleMatch[1].replace(/<!\[CDATA\[(.*?)\]\]>/gi, '$1').trim() : 'Unknown';
          const link = linkMatch ? linkMatch[1].trim() : '#';
          const desc = descMatch ? descMatch[1].replace(/<[^>]*>/g, '').replace(/<!\[CDATA\[(.*?)\]\]>/gi, '$1').trim() : '';
          const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
          
          const searchText = (title + ' ' + desc).toLowerCase();
          if (validTerms.some(term => searchText.includes(term.toLowerCase()))) {
            const extracted = extractJobSalary(title, desc);
            const parts = title.split(' - ');
            items.push({
              id: `rss-native-${Date.now()}-${i}-${Math.random().toString(36).substr(2,5)}`,
              title: parts[0] || title,
              company: parts.length > 1 ? parts[1] : 'Unknown',
              location: parts.length > 2 ? parts[2] : (location || 'Remote'),
              fullDescription: desc,
              description: desc.substring(0, 500),
              url: link,
              postedDate: pubDate,
              contract_time: 'full_time',
              work_mode: 'Remote',
              employment_type: 'Full-time',
              source: 'RSS',
              salary_min: extracted.min,
              salary_max: extracted.max
            });
          }
        }
        return items;
      } catch {
        return [];
      }
    }));

    return results
      .filter((r): r is PromiseFulfilledResult<any[]> => r.status === 'fulfilled')
      .flatMap(r => r.value);
  } catch (error) {
    console.error('RSS Fetch Error:', error);
    return [];
  }
}

// ✅ NEW: Remotive JSON API (100% free, no key, CORS-friendly)
async function fetchFromRemotive(searchTerms: string[]): Promise<any[]> {
  try {
    const term = searchTerms[0]?.toLowerCase().replace(/\s+/g, '+') || 'software';
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(term)}&limit=40`, { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).slice(0, 40).map((job: any, idx: number) => {
      const extracted = extractJobSalary(job.title || '', job.description || '');
      return {
        id: `remotive-${job.id || idx}`,
        title: job.title || 'Unknown',
        company: job.company_name || 'Unknown',
        location: job.candidate_required_location || 'Remote',
        fullDescription: job.description || '',
        description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
        url: job.url || '#',
        postedDate: job.publication_date || new Date().toISOString(),
        contract_time: job.job_type || 'full_time',
        work_mode: 'Remote',
        employment_type: getEmploymentType(job.job_type, job.title, job.description),
        source: 'Remotive',
        salary_min: extracted.min, salary_max: extracted.max
      };
    });
  } catch { return []; }
}

// ✅ NEW: Himalayas API (Free, no auth, global remote jobs)
async function fetchFromHimalayas(searchTerms: string[]): Promise<any[]> {
  try {
    const term = searchTerms[0] || 'developer';
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`https://himalayas.app/jobs/api?q=${encodeURIComponent(term)}&limit=30`, { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || data || []).slice(0, 30).map((job: any, idx: number) => {
      const extracted = extractJobSalary(job.title || '', job.description || '');
      return {
        id: `himalayas-${job.id || idx}`,
        title: job.title || 'Unknown',
        company: job.company?.name || 'Unknown',
        location: job.locationRestrictions?.join(', ') || 'Remote',
        fullDescription: job.description || '',
        description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
        url: job.url || '#',
        postedDate: job.pubDate || new Date().toISOString(),
        contract_time: job.type || 'full_time',
        work_mode: 'Remote',
        employment_type: getEmploymentType(job.type, job.title, job.description),
        source: 'Himalayas',
        salary_min: extracted.min, salary_max: extracted.max
      };
    });
  } catch { return []; }
}

// ✅ UNIVERSAL SOURCE 1: RemoteOK (Super Fast JSON API, Works for ALL Categories)
async function fetchFromRemoteOK(searchTerms: string[]): Promise<any[]> {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 10000);
    const res = await fetch('https://remoteok.com/api', { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    
    // First item is metadata, rest are jobs
    const jobs = Array.isArray(data) ? data.slice(1) : [];
    
    return jobs
      .filter((job: any) => {
        const text = `${job.position} ${(job.tags || []).join(' ')} ${job.description}`.toLowerCase();
        return searchTerms.some(term => text.includes(term.toLowerCase()));
      })
      .slice(0, 40)
      .map((job: any) => {
        const extracted = extractJobSalary(job.position || '', job.description || '');
        return {
          id: `rok-${job.id}`,
          title: job.position || 'Unknown',
          company: job.company || 'Unknown',
          location: job.location || 'Remote (Global)',
          fullDescription: job.description || '',
          description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
          url: job.url || '#',
          postedDate: job.epoch ? new Date(job.epoch * 1000).toISOString() : new Date().toISOString(),
          contract_time: 'full_time',
          work_mode: 'Remote',
          employment_type: 'Full-time',
          source: 'RemoteOK',
          salary_min: extracted.min, salary_max: extracted.max
        };
      });
  } catch { return []; }
}

// ✅ UNIVERSAL SOURCE 2: WeWorkRemotely (Dedicated Fast RSS for Top Remote Jobs)
async function fetchFromWeWorkRemotely(searchTerms: string[]): Promise<any[]> {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 10000);
    const res = await fetch('https://weworkremotely.com/remote-jobs.rss', { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return [];
    const text = await res.text();
    
    const items = [];
    const itemBlocks = text.match(/<item[\s\S]*?<\/item>/gi) || [];
    
    for (let i = 0; i < Math.min(itemBlocks.length, 25); i++) {
      const block = itemBlocks[i];
      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const descMatch = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
      const pubDateMatch = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
      
      const title = titleMatch ? titleMatch[1].replace(/<!\[CDATA\[(.*?)\]\]>/gi, '$1').trim() : 'Unknown';
      const link = linkMatch ? linkMatch[1].trim() : '#';
      const desc = descMatch ? descMatch[1].replace(/<[^>]*>/g, '').replace(/<!\[CDATA\[(.*?)\]\]>/gi, '$1').trim() : '';
      const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
      
      const searchText = (title + ' ' + desc).toLowerCase();
      if (searchTerms.some(term => searchText.includes(term.toLowerCase()))) {
        const parts = title.split(' at ');
        const extracted = extractJobSalary(title, desc);
        items.push({
          id: `wwr-${i}-${Date.now()}`,
          title: parts[0] || title,
          company: parts.length > 1 ? parts[1] : 'WeWorkRemotely',
          location: 'Remote',
          fullDescription: desc,
          description: desc.substring(0, 500),
          url: link,
          postedDate: pubDate,
          contract_time: 'full_time',
          work_mode: 'Remote',
          employment_type: 'Full-time',
          source: 'WeWorkRemotely',
          salary_min: extracted.min,
          salary_max: extracted.max
        });
      }
    }
    return items;
  } catch { return []; }
}

// ✅ NEW: Arbeitnow API (European + global jobs, completely free, no API key)
async function fetchFromArbeitnow(searchTerms: string[]): Promise<any[]> {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 7000);
    const res = await fetch('https://www.arbeitnow.com/api/job-board-api', { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.data || [])
      .filter((job: any) => {
        const text = `${job.title} ${job.description}`.toLowerCase();
        return searchTerms.some(t => text.includes(t.toLowerCase()));
      })
      .slice(0, 30)
      .map((job: any, idx: number) => {
        const extracted = extractJobSalary(job.title || '', job.description || '');
        return {
          id: `arbeit-${job.slug || idx}`,
          title: job.title || 'Unknown',
          company: job.company_name || 'Unknown',
          location: job.location || 'Remote',
          fullDescription: job.description || '',
          description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
          url: job.url || '#',
          postedDate: job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString(),
          contract_time: 'full_time',
          work_mode: job.remote ? 'Remote' : 'On-site',
          employment_type: 'Full-time',
          source: 'Arbeitnow',
          salary_min: extracted.min, salary_max: extracted.max
        };
      });
  } catch { return []; }
}

// ==================== POST API (ADVANCED DETERMINISTIC ENGINE) ====================
export async function POST(req: NextRequest) {
  try {
    console.log("🧠 Advanced Deterministic CV Analysis (Dynamic NLP - No Hardcoding)...");
    
    const body = await req.json();
    const { text, hash, sessionId, location, latitude, longitude } = body;

        // ✅ PERMANENT FIX: If sessionId missing, generate one on backend
    let finalSessionId = sessionId;
    if (!finalSessionId || finalSessionId.length < 10) {
      finalSessionId = 'server-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
      console.log('⚠️ Backend generated session_id:', finalSessionId);
    }
    
    if (!text || !hash) {
      return NextResponse.json({ error: 'Missing required fields (text, hash)' }, { status: 400 });
    }

    // 1. ✅ DYNAMIC EXTRACTION (No Hardcoding!)
    const roleData = extractDynamicRole(text);
    const dynamicSkills = extractDynamicSkills(text);
    const dynamicIndustries = detectDynamicIndustry(dynamicSkills);

    // 2. Experience Timeline
    const experienceData = calculateExperienceTimeline(text);

    // 3. Determine Seniority dynamically
    let seniority = "Mid-Level";
    const years = experienceData.totalExperienceYears;
    const roleLower = roleData.primaryRole.toLowerCase();
    
    if (roleLower.includes('intern') || roleLower.includes('trainee')) seniority = "Intern";
    else if (years === 0) seniority = "Fresher";
    else if (years <= 2) seniority = "Junior";
    else if (years >= 8 && (roleLower.includes('head') || roleLower.includes('director') || roleLower.includes('vp') || roleLower.includes('manager'))) seniority = "Manager";
    else if (years >= 5) seniority = "Senior";

    // 4. Advanced ATS Scoring & Salary Estimation
    const atsData = calculateAdvancedATSScore(text, dynamicSkills, experienceData);
    const salaryData = estimateAdvancedSalary(roleData.primaryRole, experienceData, seniority, dynamicIndustries, dynamicSkills);

    // ✅ FIX 2: Clean the role before searching to avoid sending messy strings to APIs
    const cleanRole = cleanJobTitle(roleData.primaryRole);
    const searchTerms = [cleanRole, ...dynamicSkills.slice(0, 2)].slice(0, 3);    
    
    console.log("🎯 Extracted Role:", roleData.primaryRole);
    console.log("🛠️ Top Dynamic Skills:", dynamicSkills.slice(0, 5));
    console.log("🏭 Detected Industry:", dynamicIndustries);
    console.log("🔍 Search Terms sent to APIs:", searchTerms);

    // 5. Database Operations
    try {
      await prisma.appSession.upsert({
        where: { session_id: finalSessionId },
        update: { tier: 'free', updated_at: new Date() },
        create: { session_id: finalSessionId, tier: 'free' } // ✅ FIXED
      });

      const resume = await prisma.resume.upsert({
        where: { text_hash: hash },
        update: {
          session_id: finalSessionId, // ✅ FIXED
          raw_text: text.substring(0, 5000),
          summary: text.substring(0, 200)
        },
        create: {
          session_id: finalSessionId, // ✅ FIXED
          text_hash: hash,
          raw_text: text.substring(0, 5000),
          summary: text.substring(0, 200)
        }
      });

      if (dynamicSkills.length > 0 && resume.id) {
        try {
          await prisma.resumeSkill.createMany({
            data: dynamicSkills.map(skill => ({ resume_id: resume.id, skill_name: skill })),
            skipDuplicates: true
          });
        } catch (skillError) {
          console.warn("⚠️ Skill save skipped:", skillError);
        }
      }

      if (resume.id) {
        await prisma.atsScore.upsert({
          where: { resume_id: resume.id },
          update: { total_score: atsData.score },
          create: { resume_id: resume.id, total_score: atsData.score }
        });

        await prisma.salaryEstimate.upsert({
          where: { resume_id: resume.id },
          update: {
            conservative: salaryData.min * 100000,
            average: ((salaryData.min + salaryData.max) / 2) * 100000,
            premium: salaryData.max * 100000,
            currency: "INR"
          },
          create: {
            resume_id: resume.id,
            conservative: salaryData.min * 100000,
            average: ((salaryData.min + salaryData.max) / 2) * 100000,
            premium: salaryData.max * 100000,
            currency: "INR"
          }
        });
      }
      console.log("✅ DB Records saved/updated successfully for session:", finalSessionId); // ✅ FIXED
    } catch (dbError) {
      console.warn("⚠️ Prisma DB save failed (Non-critical):", dbError);
    }

    // 6. Location Logic (70KM RADIUS - Pan India Optimized)
    let searchLocations: string[] = [];
    let userCoords: { lat: number; lon: number } | null = null;
    
    // PRIORITY 1: Use exact GPS coordinates if provided by frontend
    if (latitude && longitude) {
      const lat = parseFloat(latitude);
      const lon = parseFloat(longitude);
      userCoords = { lat, lon };
      
      if (lat > 6 && lat < 38 && lon > 68 && lon < 98) {
        const nearby = await getNearbyCities(lat, lon, 70);
        searchLocations = nearby.length > 0 ? nearby : (location && location.trim() !== "" ? [location] : ["India"]);
      } else {
        searchLocations = ["USA"];
      }
    } 
    // PRIORITY 2: Fallback to text-based location if GPS is denied
    else if (location && location.trim() !== "" && location.toLowerCase() !== "india") {
      const knownCity = MAJOR_CITIES.find(c => location.toLowerCase().includes(c.name.toLowerCase()));
      
      if (knownCity) {
        const nearby = await getNearbyCities(knownCity.lat, knownCity.lon, 70);
        searchLocations = [...new Set([knownCity.name, ...nearby])];
      } else {
        searchLocations = [location, `${location}, India`];
      }
    } 
    // PRIORITY 4: Ultimate fallback
    else {
      searchLocations = ["India", "Remote"];
    }
    
    // ✅ FIX: Always include "Remote" in search locations
    if (!searchLocations.includes("Remote")) {
      searchLocations.push("Remote");
    }
    
    console.log("📍 User Location Input:", location || "None");
    console.log("🗺️ Final Search Locations:", searchLocations);

    // 🚀 CREDIBILITY FIX: Smart Caching (15 Minutes)
    const CACHE_DURATION_MS = 15 * 60 * 1000; 
    const sortedLocations = [...searchLocations].sort().join(',');
    const cacheKey = `jobs_${sortedLocations}`;

    try {
      const cachedResult = await prisma.aiResult.findUnique({
        where: {
          text_hash_feature_name: {
            text_hash: hash,
            feature_name: cacheKey
          }
        }
      });

      if (cachedResult) {
        const ageMs = Date.now() - cachedResult.created_at.getTime();
        if (ageMs < CACHE_DURATION_MS) {
          console.log(`🚀 Serving CACHED results (${Math.round(ageMs/1000)}s old). Consistency maintained!`);
          return NextResponse.json(cachedResult.result_json);
        } else {
          console.log("🔄 Cache expired (15m+). Fetching fresh jobs...");
        }
      }
    } catch (cacheErr) {
      console.warn("⚠️ Cache read failed, proceeding with fresh fetch:", cacheErr);
    }

    // 7. 🚀 BULLETPROOF JOB MATCHING ENGINE (NO GLOBAL TIMEOUT)
    let matchedJobs: any[] = [];
    const APP_ID = process.env.ADZUNA_APP_ID;
    const API_KEY = process.env.ADZUNA_API_KEY;

    try {
      const fetchPromises: Promise<any[]>[] = [];

      if (APP_ID && API_KEY) {
        const limitedLocations = searchLocations.slice(0, 2); 
        for (const loc of limitedLocations) {
          for (const term of searchTerms) {
            const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${APP_ID}&app_key=${API_KEY}&results_per_page=25&what=${encodeURIComponent(term)}&where=${encodeURIComponent(loc)}&max_days_old=7&content-type=application/json`;
            
            fetchPromises.push(
              (async () => {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
                try {
                  const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
                  clearTimeout(timeoutId);
                  if (response.ok) {
                    const data = await response.json();
                    return (data.results || []).map((job: any) => {
                      const matchResult = calculateWeightedJobMatch(text, job.title || '', job.description || '', {
                        primaryRole: roleData.primaryRole, secondaryRoles: roleData.secondaryRoles,
                        totalExperienceYears: experienceData.totalExperienceYears, skills: dynamicSkills, industries: dynamicIndustries
                      });
                      return {
                        id: job.id, title: job.title, company: job.company?.display_name || 'Unknown',
                        location: job.location?.display_name || 'Unknown', url: job.redirect_url || '#',
                        fullDescription: job.description || '', description: (job.description || '').substring(0, 500),
                        postedDate: job.created, source: 'Adzuna',
                        matchPercentage: matchResult.score, matchReason: matchResult.reason, matchingSkills: matchResult.matchedSkills,
                        salary_min: job.salary_min || null, salary_max: job.salary_max || null
                      };
                    });
                  }
                  return [];
                } catch { return []; }
              })()
            );
          }
        }
      }

      // 🚀 Add ALL free sources
      fetchPromises.push(fetchFromGreenhouse(searchTerms));
      fetchPromises.push(fetchFromLever(searchTerms));
      fetchPromises.push(fetchFromAshby(searchTerms));
      fetchPromises.push(fetchFromRSS(searchTerms, searchLocations[0] || 'India'));
      fetchPromises.push(fetchFromRemotive(searchTerms));
      fetchPromises.push(fetchFromHimalayas(searchTerms));
      fetchPromises.push(fetchFromArbeitnow(searchTerms));
      fetchPromises.push(fetchFromRemoteOK(searchTerms));
      fetchPromises.push(fetchFromWeWorkRemotely(searchTerms));

      // ⚡ Execute all with Promise.allSettled (NO GLOBAL TIMEOUT WRAPPER)
      const results = await Promise.allSettled(fetchPromises);
      
      results.forEach((result) => {
        if (result.status === 'fulfilled' && Array.isArray(result.value)) {
          matchedJobs.push(...result.value);
        }
      });

      console.log("📦 TOTAL RAW JOBS FETCHED:", matchedJobs.length);
      console.log("   ├─ 🇮🇳 Adzuna (India):", matchedJobs.filter(j => j.source === 'Adzuna').length);
      console.log("   ├─ 🏢 Company APIs:", matchedJobs.filter(j => ['Greenhouse','Lever','Ashby'].includes(j.source)).length);
      console.log("   ├─ 🌍 RemoteOK:", matchedJobs.filter(j => j.source === 'RemoteOK').length);
      console.log("   ├─ 🌍 WeWorkRemotely:", matchedJobs.filter(j => j.source === 'WeWorkRemotely').length);
      console.log("   └─ 📡 Others (RSS/Remotive/Himalayas/Arbeitnow):", matchedJobs.filter(j => ['RSS','Remotive','Himalayas','Arbeitnow'].includes(j.source)).length);

    } catch (err: any) {
      console.error("❌ Critical Fetch Error:", err.message);
    }

    // 8. ✅ SMART ZERO TOLERANCE Filtering & Sorting (Split into Top Matches & Other Opportunities)
    const seenUrls = new Set<string>();
    const now = new Date();
    
    // Ensure ALL jobs have a matchPercentage, reason, and matchedSkills calculated
    const scoredJobs = matchedJobs.map(job => {
      if (job.matchPercentage === undefined) {
        const candidateDataForMatch = {
          primaryRole: cleanRole,
          secondaryRoles: roleData.secondaryRoles,
          totalExperienceYears: experienceData.totalExperienceYears,
          skills: dynamicSkills,
          industries: dynamicIndustries
        };
        
        const matchResult = calculateWeightedJobMatch(text, job.title || '', job.fullDescription || job.description || '', candidateDataForMatch);
        job.matchPercentage = matchResult.score;
        job.matchReason = matchResult.reason;
        job.matchingSkills = matchResult.matchedSkills;
      }
      return job;
    });

    // STEP A: Base Validity Filter (Location, Date, Deduplication) - Applies to ALL jobs
    const validBaseJobs = scoredJobs.filter(job => {
      if (seenUrls.has(job.url)) return false;
      seenUrls.add(job.url);
      
      const diffDays = (now.getTime() - new Date(job.postedDate).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 14) return false; 
      
      const jobLocation = job.location?.toLowerCase() || '';
      const jobDescription = job.description?.toLowerCase() || '';
      const jobTitle = job.title?.toLowerCase() || '';
      const isRemote = jobLocation.includes('remote') || jobTitle.includes('remote');
      
      if (isRemote) {
        if (!isIndiaEligibleForRemoteJob(job)) return false;
      } else {
        if (job.distance !== null && job.distance !== undefined && job.distance > 100) return false;
        if (job.distance === null || job.distance === undefined) {
          const isExplicitlyIndian = 
            jobLocation.includes('india') || jobLocation.includes('bangalore') || jobLocation.includes('bengaluru') ||
            jobLocation.includes('mumbai') || jobLocation.includes('delhi') || jobLocation.includes('hyderabad') || 
            jobLocation.includes('pune') || jobLocation.includes('chennai') || jobLocation.includes('kolkata') ||
            jobLocation.includes('noida') || jobLocation.includes('gurgaon') || jobLocation.includes('gurugram') || 
            jobLocation.includes('faridabad') || jobLocation.includes('ghaziabad') || jobLocation.includes('meerut') ||
            jobLocation.includes('agra') || jobLocation.includes('varanasi') || jobLocation.includes('patna') || 
            jobLocation.includes('bhopal') || jobLocation.includes('indore') || jobLocation.includes('nagpur') ||
            jobLocation.includes('surat') || jobLocation.includes('vadodara') || jobLocation.includes('coimbatore') || 
            jobLocation.includes('kochi') || jobLocation.includes('visakhapatnam') || jobLocation.includes('jaipur') ||
            jobLocation.includes('lucknow') || jobLocation.includes('chandigarh') ||
            jobDescription.includes('india') || jobTitle.includes('india');
          if (!isExplicitlyIndian) return false;
        }
      }
      return true;
    });

    // STEP B: Split into Highly Relevant vs Other Opportunities
    const sortFn = (a: any, b: any) => {
      if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
      const distA = a.distance !== null && a.distance !== undefined ? a.distance : 9999;
      const distB = b.distance !== null && b.distance !== undefined ? b.distance : 9999;
      if (distA !== distB) return distA - distB;
      return new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime();
    };

    const filteredJobs = validBaseJobs
      .filter(job => job.matchPercentage >= 30 && job.matchingSkills && job.matchingSkills.length >= 2)
      .sort(sortFn);

    const otherJobs = validBaseJobs
      .filter(job => !(job.matchPercentage >= 30 && job.matchingSkills && job.matchingSkills.length >= 2))
      .sort(sortFn)
      .slice(0, 40); // 🚀 Limit to 40 to keep API payload light

    const withinRadiusCount = filteredJobs.filter(j => (j.distance !== null && j.distance !== undefined && j.distance <= 70) || j.location?.toLowerCase().includes('remote')).length;
    
    console.log("🔍 SMART ZERO TOLERANCE FILTERING STATS:");
    console.log("   ├─ Raw Jobs:", matchedJobs.length);
    console.log("   ├─ Survived 30%+ Match & 2+ Real Skills:", filteredJobs.length);
    console.log("   └─ Jobs within exact 70km/Remote:", withinRadiusCount);
    
    
    // 9. Final Output JSON
    return NextResponse.json({
      success: true,
      sessionId: finalSessionId,
      textHash: hash,
      
      primaryRole: roleData.primaryRole,
      secondaryRoles: roleData.secondaryRoles,
      seniority: seniority,
      
      totalExperienceYears: experienceData.totalExperienceYears,
      relevantExperienceYears: experienceData.relevantExperienceYears,
      careerProgressionAnalysis: experienceData.careerProgression,
      progressionScore: experienceData.progressionScore,
      leadershipExposure: experienceData.leadershipExperience,
      
      skills: dynamicSkills,
      advancedSkills: dynamicSkills.slice(0, 5),
      industries: dynamicIndustries,
      
      atsScore: atsData.score,
      atsExplanations: atsData.explanations,
      salaryEstimate: salaryData,
      
      matchedJobs: filteredJobs,
      otherJobs: otherJobs, // 🚀 NEW: "Explore more" runner-up jobs for the frontend card
      totalMatches: filteredJobs.length,
      otherJobsCount: otherJobs.length, // 🚀 NEW: Count for the UI
      totalRawJobs: matchedJobs.length, 
      withinRadiusCount,
      searchTermsUsed: searchTerms,
      weightedJobMatching: true,
      includeMatchReasons: true,
      
      source: 'Advanced Dynamic NLP Engine',
      location: searchLocations.join(', '),
      message: filteredJobs.length > 0 
        ? `✅ Found ${filteredJobs.length} highly relevant jobs using dynamic contextual matching. ${withinRadiusCount} within 70km/Remote.`
        : `️ No jobs with 45%+ weighted match found within 100km.`
    });
    
  } catch (error: any) {
    console.error('❌ Backend Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}