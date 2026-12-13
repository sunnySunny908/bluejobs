// lib/seo-taxonomy.ts

export interface RoleProfile {
  slug: string;
  title: string;
  category: string;
  avgSalaryLpa: [number, number]; // [min, max] in LPA
  fresherSalaryLpa: [number, number];
  topSkills: string[];
  topHiringCities: string[];
}

export const SEO_ROLES: RoleProfile[] = [
  // ==================== FINANCE, PAYROLL, TAX & BANKING ====================
  { slug: 'payroll-executive', title: 'Payroll Executive', category: 'Finance & Payroll', avgSalaryLpa: [4, 10], fresherSalaryLpa: [2.8, 4.5], topSkills: ['Payroll Processing', 'Compliance', 'PF & ESIC', 'TDS', 'Advanced Excel', 'Reconciliation'], topHiringCities: ['noida', 'gurgaon', 'bengaluru', 'mumbai', 'pune'] },
  { slug: 'us-payroll-specialist', title: 'US Payroll Specialist', category: 'Finance & Payroll', avgSalaryLpa: [6, 15], fresherSalaryLpa: [3.5, 5.5], topSkills: ['US Payroll', 'W-2', '1099', 'FICA', 'FLSA', 'SUTA/FUTA', 'ADP', 'Workday', 'UKG Pro'], topHiringCities: ['noida', 'gurgaon', 'hyderabad', 'bengaluru', 'pune'] },
  { slug: 'tax-analyst', title: 'Tax Analyst', category: 'Finance & Payroll', avgSalaryLpa: [5, 13], fresherSalaryLpa: [3.2, 5], topSkills: ['Direct Tax', 'GST', 'Tax Compliance', 'Audit Support', 'Financial Reporting', 'Excel'], topHiringCities: ['gurgaon', 'mumbai', 'bengaluru', 'noida', 'delhi'] },
  { slug: 'financial-analyst', title: 'Financial Analyst', category: 'Finance & Payroll', avgSalaryLpa: [6, 16], fresherSalaryLpa: [4, 6.5], topSkills: ['Financial Modeling', 'Forecasting', 'Budgeting', 'SQL', 'Power BI', 'Valuation'], topHiringCities: ['mumbai', 'bengaluru', 'gurgaon', 'hyderabad', 'pune'] },
  { slug: 'accountant', title: 'Accountant', category: 'Finance & Payroll', avgSalaryLpa: [3.5, 9], fresherSalaryLpa: [2.4, 4], topSkills: ['Tally Prime', 'GST Filing', 'TDS', 'Accounts Payable', 'Accounts Receivable', 'Balance Sheet'], topHiringCities: ['delhi', 'mumbai', 'ahmedabad', 'jaipur', 'noida'] },
  { slug: 'chartered-accountant', title: 'Chartered Accountant (CA)', category: 'Finance & Payroll', avgSalaryLpa: [10, 28], fresherSalaryLpa: [8, 12], topSkills: ['Statutory Audit', 'Direct Taxation', 'Ind AS', 'Financial Controlling', 'SAP FICO'], topHiringCities: ['mumbai', 'delhi', 'gurgaon', 'bengaluru', 'chennai'] },
  { slug: 'banking-executive', title: 'Banking & Finance Executive', category: 'Finance & Payroll', avgSalaryLpa: [3.5, 9.5], fresherSalaryLpa: [2.5, 4.5], topSkills: ['KYC & AML', 'Retail Banking', 'Loan Processing', 'Relationship Management', 'CASA', 'CRM'], topHiringCities: ['mumbai', 'delhi', 'noida', 'bengaluru', 'ahmedabad'] },
  { slug: 'audit-associate', title: 'Audit Associate', category: 'Finance & Payroll', avgSalaryLpa: [5, 12], fresherSalaryLpa: [3.5, 5.5], topSkills: ['Internal Audit', 'Statutory Audit', 'Risk Assessment', 'SOX Compliance', 'Excel', 'IFRS'], topHiringCities: ['gurgaon', 'mumbai', 'bengaluru', 'hyderabad', 'chennai'] },

  // ==================== SOFTWARE, IT, CLOUD & AI ====================
  { slug: 'software-engineer', title: 'Software Engineer', category: 'Software & IT', avgSalaryLpa: [8, 25], fresherSalaryLpa: [4.5, 9], topSkills: ['Data Structures', 'Algorithms', 'JavaScript', 'Java', 'Python', 'System Design', 'Git'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'noida', 'gurgaon'] },
  { slug: 'frontend-developer', title: 'Frontend Developer', category: 'Software & IT', avgSalaryLpa: [7, 22], fresherSalaryLpa: [4, 8], topSkills: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'HTML/CSS', 'Tailwind CSS', 'REST APIs'], topHiringCities: ['bengaluru', 'pune', 'gurgaon', 'noida', 'hyderabad'] },
  { slug: 'react-developer', title: 'React Developer', category: 'Software & IT', avgSalaryLpa: [7, 22], fresherSalaryLpa: [4, 7.5], topSkills: ['React.js', 'Redux', 'Next.js', 'TypeScript', 'JavaScript', 'REST APIs', 'Jest'], topHiringCities: ['bengaluru', 'pune', 'noida', 'hyderabad', 'gurgaon'] },
  { slug: 'backend-developer', title: 'Backend Developer', category: 'Software & IT', avgSalaryLpa: [8, 26], fresherSalaryLpa: [4.5, 8.5], topSkills: ['Node.js', 'Java', 'Python', 'PostgreSQL', 'MongoDB', 'Microservices', 'AWS'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'gurgaon', 'chennai'] },
  { slug: 'full-stack-developer', title: 'Full Stack Developer', category: 'Software & IT', avgSalaryLpa: [8, 26], fresherSalaryLpa: [4.5, 9], topSkills: ['React', 'Node.js', 'TypeScript', 'SQL', 'Docker', 'AWS', 'CI/CD'], topHiringCities: ['bengaluru', 'noida', 'pune', 'hyderabad', 'mumbai'] },
  { slug: 'python-developer', title: 'Python Developer', category: 'Software & IT', avgSalaryLpa: [7, 22], fresherSalaryLpa: [4, 7.5], topSkills: ['Python', 'Django', 'FastAPI', 'SQL', 'REST APIs', 'Docker', 'AWS'], topHiringCities: ['bengaluru', 'pune', 'hyderabad', 'noida', 'chennai'] },
  { slug: 'java-developer', title: 'Java Developer', category: 'Software & IT', avgSalaryLpa: [7, 24], fresherSalaryLpa: [4, 7.5], topSkills: ['Java', 'Spring Boot', 'Microservices', 'Hibernate', 'SQL', 'Kafka', 'AWS'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'chennai', 'noida'] },
  { slug: 'ai-engineer', title: 'AI / Machine Learning Engineer', category: 'Data & AI', avgSalaryLpa: [14, 38], fresherSalaryLpa: [7, 13], topSkills: ['Python', 'LLMs', 'RAG', 'PyTorch', 'LangChain', 'Prompt Engineering', 'MLOps'], topHiringCities: ['bengaluru', 'hyderabad', 'gurgaon', 'pune', 'mumbai'] },
  { slug: 'cloud-engineer', title: 'Cloud Engineer', category: 'Software & IT', avgSalaryLpa: [10, 28], fresherSalaryLpa: [5, 8.5], topSkills: ['AWS', 'Azure', 'GCP', 'Terraform', 'Kubernetes', 'Networking', 'IAM Security'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'chennai', 'noida'] },
  { slug: 'devops-engineer', title: 'DevOps Engineer', category: 'Software & IT', avgSalaryLpa: [10, 28], fresherSalaryLpa: [5, 8.5], topSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'Linux', 'CI/CD'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'gurgaon', 'noida'] },
  { slug: 'cyber-security-analyst', title: 'Cyber Security Analyst', category: 'Software & IT', avgSalaryLpa: [8, 24], fresherSalaryLpa: [4.5, 7.5], topSkills: ['SOC Operations', 'SIEM', 'VAPT', 'Network Security', 'ISO 27001', 'Firewalls'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'gurgaon', 'mumbai'] },
  { slug: 'qa-engineer', title: 'QA / Automation Engineer', category: 'Software & IT', avgSalaryLpa: [5, 16], fresherSalaryLpa: [3.2, 5.5], topSkills: ['Selenium', 'Cypress', 'Playwright', 'API Testing', 'Postman', 'JIRA', 'Manual Testing'], topHiringCities: ['pune', 'bengaluru', 'noida', 'hyderabad', 'chennai'] },
  { slug: 'sap-consultant', title: 'SAP Consultant', category: 'Software & IT', avgSalaryLpa: [9, 26], fresherSalaryLpa: [4.5, 7.5], topSkills: ['SAP S/4HANA', 'SAP FICO', 'SAP MM', 'SAP SD', 'SAP ABAP', 'ERP Implementation'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'mumbai', 'gurgaon'] },
  { slug: 'salesforce-developer', title: 'Salesforce Developer', category: 'Software & IT', avgSalaryLpa: [8, 22], fresherSalaryLpa: [4.5, 7], topSkills: ['Apex', 'LWC', 'Visualforce', 'SOQL', 'Salesforce CRM', 'Integrations'], topHiringCities: ['hyderabad', 'bengaluru', 'pune', 'noida', 'gurgaon'] },
  { slug: 'mobile-app-developer', title: 'Android / iOS App Developer', category: 'Software & IT', avgSalaryLpa: [7, 22], fresherSalaryLpa: [4, 7.5], topSkills: ['Flutter', 'React Native', 'Kotlin', 'Swift', 'Firebase', 'REST APIs'], topHiringCities: ['bengaluru', 'noida', 'pune', 'hyderabad', 'mumbai'] },

  // ==================== DATA & ANALYTICS ====================
  { slug: 'data-analyst', title: 'Data Analyst', category: 'Data & AI', avgSalaryLpa: [6, 15], fresherSalaryLpa: [3.8, 6.5], topSkills: ['SQL', 'Python', 'Power BI', 'Tableau', 'Advanced Excel', 'Statistics', 'ETL'], topHiringCities: ['bengaluru', 'gurgaon', 'hyderabad', 'mumbai', 'pune'] },
  { slug: 'data-scientist', title: 'Data Scientist', category: 'Data & AI', avgSalaryLpa: [12, 32], fresherSalaryLpa: [6, 11], topSkills: ['Python', 'Machine Learning', 'Deep Learning', 'NLP', 'SQL', 'PyTorch', 'LLMs'], topHiringCities: ['bengaluru', 'hyderabad', 'mumbai', 'gurgaon', 'pune'] },
  { slug: 'business-analyst', title: 'Business Analyst', category: 'Data & AI', avgSalaryLpa: [7, 18], fresherSalaryLpa: [4.2, 7], topSkills: ['Requirement Gathering', 'SQL', 'JIRA', 'Agile/Scrum', 'Power BI', 'Stakeholder Management'], topHiringCities: ['gurgaon', 'bengaluru', 'mumbai', 'pune', 'hyderabad'] },

  // ==================== HR, RECRUITMENT & OPERATIONS ====================
  { slug: 'hr-executive', title: 'HR Executive', category: 'HR & Operations', avgSalaryLpa: [3.5, 9], fresherSalaryLpa: [2.4, 4.2], topSkills: ['Talent Acquisition', 'Onboarding', 'HRIS', 'Employee Relations', 'Payroll', 'Compliance'], topHiringCities: ['noida', 'gurgaon', 'delhi', 'bengaluru', 'mumbai'] },
  { slug: 'it-recruiter', title: 'IT Recruiter / Talent Acquisition', category: 'HR & Operations', avgSalaryLpa: [4, 11], fresherSalaryLpa: [2.5, 4.5], topSkills: ['Boolean Search', 'Naukri & LinkedIn Recruiter', 'End-to-End Hiring', 'Screening', 'ATS'], topHiringCities: ['noida', 'gurgaon', 'bengaluru', 'hyderabad', 'pune'] },
  { slug: 'operations-manager', title: 'Operations Manager', category: 'HR & Operations', avgSalaryLpa: [8, 20], fresherSalaryLpa: [4, 6.5], topSkills: ['Process Optimization', 'SLA Management', 'Team Leadership', 'Supply Chain', 'KPI Tracking'], topHiringCities: ['gurgaon', 'bengaluru', 'mumbai', 'delhi', 'hyderabad'] },
  { slug: 'supply-chain-executive', title: 'Supply Chain & Logistics Executive', category: 'HR & Operations', avgSalaryLpa: [4.5, 12], fresherSalaryLpa: [3, 5], topSkills: ['Inventory Management', 'Procurement', 'SAP MM', 'Vendor Management', 'Logistics', 'Excel'], topHiringCities: ['mumbai', 'gurgaon', 'pune', 'chennai', 'bengaluru'] },

  // ==================== BPO, SUPPORT & ADMIN ====================
  { slug: 'customer-support-executive', title: 'Customer Support / BPO Executive', category: 'BPO & Support', avgSalaryLpa: [2.8, 6.5], fresherSalaryLpa: [2, 3.6], topSkills: ['Communication', 'Zendesk', 'CRM', 'Escalation Handling', 'Ticket Resolution', 'CSAT'], topHiringCities: ['noida', 'gurgaon', 'bengaluru', 'hyderabad', 'pune'] },
  { slug: 'data-entry-operator', title: 'Data Entry / Back Office Executive', category: 'Admin & Support', avgSalaryLpa: [2.2, 4.5], fresherSalaryLpa: [1.8, 3], topSkills: ['Typing Speed', 'MS Excel', 'MS Office', 'Data Validation', 'Accuracy', 'Documentation'], topHiringCities: ['delhi', 'noida', 'mumbai', 'kolkata', 'jaipur'] },
  { slug: 'telecaller', title: 'Telecaller / Inside Sales Support', category: 'BPO & Support', avgSalaryLpa: [2.4, 5.5], fresherSalaryLpa: [1.8, 3.2], topSkills: ['Cold Calling', 'Lead Qualification', 'CRM', 'Hindi & English Communication', 'Follow-ups'], topHiringCities: ['noida', 'delhi', 'gurgaon', 'mumbai', 'jaipur'] },

  // ==================== SALES, MARKETING & PRODUCT ====================
  { slug: 'digital-marketing-manager', title: 'Digital Marketing Manager', category: 'Sales & Marketing', avgSalaryLpa: [6, 18], fresherSalaryLpa: [3.2, 5.5], topSkills: ['SEO', 'Google Ads', 'Meta Ads', 'GA4', 'Performance Marketing', 'Content Strategy'], topHiringCities: ['gurgaon', 'mumbai', 'bengaluru', 'delhi', 'noida'] },
  { slug: 'business-development-executive', title: 'Business Development Executive', category: 'Sales & Marketing', avgSalaryLpa: [4, 11], fresherSalaryLpa: [2.8, 4.8], topSkills: ['B2B Sales', 'Lead Generation', 'Cold Calling', 'CRM', 'Negotiation', 'Client Acquisition'], topHiringCities: ['noida', 'gurgaon', 'bengaluru', 'mumbai', 'pune'] },
  { slug: 'inside-sales-executive', title: 'Inside Sales Executive', category: 'Sales & Marketing', avgSalaryLpa: [4.5, 12], fresherSalaryLpa: [3, 5], topSkills: ['SaaS Sales', 'Outbound Calling', 'Salesforce/HubSpot', 'Pipeline Management', 'Closing'], topHiringCities: ['bengaluru', 'gurgaon', 'noida', 'mumbai', 'hyderabad'] },
  { slug: 'product-manager', title: 'Product Manager', category: 'Product & Design', avgSalaryLpa: [14, 38], fresherSalaryLpa: [8, 14], topSkills: ['Product Strategy', 'Roadmapping', 'User Research', 'SQL', 'A/B Testing', 'Agile'], topHiringCities: ['bengaluru', 'gurgaon', 'mumbai', 'hyderabad', 'pune'] },
  { slug: 'ui-ux-designer', title: 'UI/UX Designer', category: 'Product & Design', avgSalaryLpa: [6, 18], fresherSalaryLpa: [3.5, 6.5], topSkills: ['Figma', 'Wireframing', 'Prototyping', 'Design Systems', 'User Research', 'Usability Testing'], topHiringCities: ['bengaluru', 'mumbai', 'pune', 'gurgaon', 'delhi'] },
  { slug: 'graphic-designer', title: 'Graphic Designer', category: 'Product & Design', avgSalaryLpa: [3.5, 10], fresherSalaryLpa: [2.4, 4.2], topSkills: ['Adobe Photoshop', 'Illustrator', 'Canva', 'Branding', 'Social Media Creatives', 'Figma'], topHiringCities: ['delhi', 'mumbai', 'bengaluru', 'noida', 'pune'] },
  { slug: 'video-editor', title: 'Video Editor', category: 'Media & Content', avgSalaryLpa: [4, 12], fresherSalaryLpa: [2.5, 4.5], topSkills: ['Premiere Pro', 'After Effects', 'DaVinci Resolve', 'Motion Graphics', 'Reels/Shorts'], topHiringCities: ['mumbai', 'delhi', 'noida', 'bengaluru', 'remote'] },
  { slug: 'content-writer', title: 'Content Writer', category: 'Media & Content', avgSalaryLpa: [3.5, 9], fresherSalaryLpa: [2.4, 4.2], topSkills: ['SEO Writing', 'Copywriting', 'Research', 'WordPress', 'Editing', 'Content Strategy'], topHiringCities: ['delhi', 'noida', 'mumbai', 'bengaluru', 'remote'] },

  // ==================== HEALTHCARE, CORE ENGINEERING & EDUCATION ====================
  { slug: 'mechanical-engineer', title: 'Mechanical Engineer', category: 'Core Engineering', avgSalaryLpa: [4.5, 13], fresherSalaryLpa: [3, 5], topSkills: ['AutoCAD', 'SolidWorks', 'Manufacturing', 'Quality Control', 'Lean Six Sigma', 'CAD/CAM'], topHiringCities: ['pune', 'chennai', 'ahmedabad', 'gurgaon', 'bengaluru'] },
  { slug: 'civil-engineer', title: 'Civil Engineer', category: 'Core Engineering', avgSalaryLpa: [4, 12], fresherSalaryLpa: [2.8, 4.8], topSkills: ['AutoCAD', 'Site Supervision', 'Estimation & Costing', 'Structural Design', 'Project Management'], topHiringCities: ['delhi', 'mumbai', 'hyderabad', 'bengaluru', 'ahmedabad'] },
  { slug: 'electrical-engineer', title: 'Electrical Engineer', category: 'Core Engineering', avgSalaryLpa: [4.5, 13], fresherSalaryLpa: [3, 5], topSkills: ['PLC/SCADA', 'AutoCAD Electrical', 'Power Systems', 'Maintenance', 'Panel Design'], topHiringCities: ['pune', 'ahmedabad', 'chennai', 'noida', 'bengaluru'] },
  { slug: 'staff-nurse', title: 'Staff Nurse / Healthcare Specialist', category: 'Healthcare', avgSalaryLpa: [3, 8], fresherSalaryLpa: [2.2, 4], topSkills: ['Patient Care', 'Clinical Documentation', 'ICU/Emergency', 'EMR Systems', 'Medical Compliance'], topHiringCities: ['delhi', 'mumbai', 'bengaluru', 'chennai', 'hyderabad'] },
  { slug: 'pharmacist', title: 'Pharmacist / Pharma Executive', category: 'Healthcare', avgSalaryLpa: [3, 8.5], fresherSalaryLpa: [2.2, 4], topSkills: ['Clinical Pharmacy', 'Dispensing', 'Regulatory Affairs', 'Pharmacovigilance', 'Inventory'], topHiringCities: ['hyderabad', 'mumbai', 'ahmedabad', 'pune', 'delhi'] },
  { slug: 'teacher', title: 'Teacher / Online Tutor', category: 'Education', avgSalaryLpa: [3, 9], fresherSalaryLpa: [2.2, 4], topSkills: ['Curriculum Planning', 'Classroom Management', 'Online Teaching', 'Subject Mastery', 'Communication'], topHiringCities: ['delhi', 'noida', 'bengaluru', 'mumbai', 'remote'] },

  // ==================== DEGREE & QUALIFICATION SEARCHES (HIGH INDIA VOLUME) ====================
  { slug: 'btech-graduate', title: 'B.Tech / B.E. Graduate', category: 'Jobs by Qualification', avgSalaryLpa: [4.5, 12], fresherSalaryLpa: [3.6, 7.5], topSkills: ['Java / Python', 'SQL', 'Problem Solving', 'Git', 'Cloud Basics', 'Communication'], topHiringCities: ['bengaluru', 'hyderabad', 'pune', 'noida', 'chennai'] },
  { slug: 'mba-graduate', title: 'MBA Graduate', category: 'Jobs by Qualification', avgSalaryLpa: [6, 18], fresherSalaryLpa: [4.5, 10], topSkills: ['Business Strategy', 'Financial Analysis', 'Marketing', 'Operations', 'Excel', 'Stakeholder Management'], topHiringCities: ['mumbai', 'gurgaon', 'bengaluru', 'delhi', 'pune'] },
  { slug: 'bcom-graduate', title: 'B.Com Graduate', category: 'Jobs by Qualification', avgSalaryLpa: [3, 8], fresherSalaryLpa: [2.4, 4.2], topSkills: ['Tally Prime', 'GST & TDS', 'MS Excel', 'Accounting', 'Payroll', 'Reconciliation'], topHiringCities: ['delhi', 'mumbai', 'noida', 'ahmedabad', 'kolkata'] },
  { slug: 'bca-graduate', title: 'BCA / MCA Graduate', category: 'Jobs by Qualification', avgSalaryLpa: [4, 11], fresherSalaryLpa: [3, 5.5], topSkills: ['JavaScript', 'React', 'Java / Python', 'SQL', 'Web Development', 'Testing'], topHiringCities: ['noida', 'bengaluru', 'pune', 'hyderabad', 'gurgaon'] },
  { slug: 'any-graduate', title: 'Any Graduate (Fresher & Experienced)', category: 'Jobs by Qualification', avgSalaryLpa: [3, 8], fresherSalaryLpa: [2.4, 4.5], topSkills: ['Communication', 'MS Office', 'Excel', 'Customer Handling', 'Operations', 'CRM'], topHiringCities: ['delhi', 'noida', 'gurgaon', 'mumbai', 'bengaluru'] },
  { slug: '12th-pass', title: '12th Pass', category: 'Jobs by Qualification', avgSalaryLpa: [2, 4.5], fresherSalaryLpa: [1.8, 3], topSkills: ['Basic Computer', 'Typing', 'Customer Support', 'Field Operations', 'Data Entry'], topHiringCities: ['delhi', 'noida', 'faridabad', 'ghaziabad', 'mumbai'] },
];

export const SEO_CITIES = [
  // Top Metro + Both Spelling Variants (Bangalore/Bengaluru, Gurgaon/Gurugram)
  'noida', 'greater-noida', 'gurgaon', 'gurugram', 'delhi', 'faridabad', 'ghaziabad',
  'bengaluru', 'bangalore', 'hyderabad', 'mumbai', 'navi-mumbai', 'thane', 'pune',
  'chennai', 'kolkata', 'ahmedabad', 'vadodara', 'surat', 'jaipur', 'chandigarh',
  'indore', 'lucknow', 'kochi', 'coimbatore', 'nagpur', 'bhopal', 'patna',
  'india', 'remote',
];

export const SEO_MODIFIERS = [
  { slug: 'fresher', label: 'Fresher', desc: '0–1 years experience · Entry-level roles' },
  { slug: 'work-from-home', label: 'Work From Home', desc: '100% Remote & India-eligible WFH openings' },
  { slug: 'immediate-joiner', label: 'Immediate Joiner', desc: 'Fast-track hiring for 0–15 day notice period' },
  { slug: 'walk-in', label: 'Walk-In Interview', desc: 'Direct interview drives & urgent hiring' },
  { slug: 'internship', label: 'Internship', desc: 'Paid internships & PPO opportunities' },
  { slug: 'part-time', label: 'Part-Time', desc: 'Flexible hours & freelance-friendly roles' },
  { slug: 'night-shift', label: 'Night Shift', desc: 'US/UK shift roles with shift allowances' },
  { slug: 'high-paying', label: 'High Paying', desc: 'Top-percentile CTC & Salary Arbitrage roles' },
];

export function formatLabel(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bUs\b/g, 'US')
    .replace(/\bHr\b/g, 'HR')
    .replace(/\bQa\b/g, 'QA')
    .replace(/\bUi Ux\b/g, 'UI/UX')
    .replace(/\bBpo\b/g, 'BPO')
    .replace(/\bIt\b/g, 'IT')
    .replace(/\bAi\b/g, 'AI')
    .replace(/\bSap\b/g, 'SAP')
    .replace(/\bMba\b/g, 'MBA')
    .replace(/\bBca\b/g, 'BCA')
    .replace(/\bMca\b/g, 'MCA')
    .replace(/\bBtech\b/g, 'B.Tech')
    .replace(/\bBcom\b/g, 'B.Com')
    .replace(/\bWfh\b/g, 'WFH');
}

export function parseSearchSlug(slugParts: string[]) {
  const joined = slugParts.join('-').toLowerCase();

  // 1. Detect modifier
  let modifier: (typeof SEO_MODIFIERS)[number] | null = null;
  let working = joined;
  for (const mod of SEO_MODIFIERS) {
    if (working.startsWith(`${mod.slug}-`) || working.includes(`-${mod.slug}-`)) {
      modifier = mod;
      working = working.replace(new RegExp(`(^|-)${mod.slug}(-|$)`), '-').replace(/^-|-$/g, '');
      break;
    }
  }

  // 2. Extract city
  let citySlug = 'india';
  const inMatch = working.match(/^(.*?)(?:-jobs)?-in-([a-z-]+)$/);
  if (inMatch) {
    working = inMatch[1];
    citySlug = inMatch[2];
  } else if (slugParts.length >= 2) {
    citySlug = slugParts[slugParts.length - 1].toLowerCase();
    working = slugParts.slice(0, -1).join('-').toLowerCase();
  } else {
    for (const c of SEO_CITIES) {
      if (working.endsWith(`-${c}`)) {
        citySlug = c;
        working = working.slice(0, -(c.length + 1));
        break;
      }
    }
  }

  working = working.replace(/-jobs$/, '').replace(/^-|-$/g, '') || 'software-engineer';

  // 3. Match RoleProfile or synthesize fallback for ANY long-tail query
  const matchedRole = SEO_ROLES.find((r) => r.slug === working);
  const roleProfile: RoleProfile = matchedRole || {
    slug: working,
    title: formatLabel(working),
    category: 'Verified Opportunities',
    avgSalaryLpa: [4.5, 15],
    fresherSalaryLpa: [3, 5.5],
    topSkills: [formatLabel(working), 'Communication', 'Problem Solving', 'MS Excel', 'Domain Expertise', 'ATS Optimization'],
    topHiringCities: ['bengaluru', 'noida', 'gurgaon', 'mumbai', 'pune', 'hyderabad'],
  };

  const isFresher = modifier?.slug === 'fresher' || modifier?.slug === 'internship';
  const salaryBand = isFresher ? roleProfile.fresherSalaryLpa : roleProfile.avgSalaryLpa;

  return {
    modifier,
    roleProfile,
    citySlug,
    cityLabel: citySlug === 'remote' ? 'Remote (India)' : formatLabel(citySlug),
    salaryBand,
    canonicalSlug: slugParts.join('/'),
  };
}