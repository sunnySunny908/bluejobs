// lib/job-matcher.ts

export type JobDomain =
  | 'software_frontend_mobile'
  | 'software_backend_systems'
  | 'data_analytics_bi'
  | 'ai_ml_data_science'
  | 'cloud_devops_infra'
  | 'cybersecurity_grc'
  | 'qa_automation_testing'
  | 'erp_enterprise_apps'
  | 'product_program_mgmt'
  | 'design_creative_ux'
  | 'accounting_audit_tax'
  | 'payroll_comp_benefits'
  | 'corporate_finance_ib_fpna'
  | 'banking_insurance_fintech'
  | 'legal_corporate_governance'
  | 'hr_talent_people'
  | 'b2b_enterprise_sales'
  | 'customer_success_account_mgmt'
  | 'digital_growth_marketing'
  | 'brand_content_pr_comms'
  | 'strategy_management_consulting'
  | 'supply_chain_procurement_ops'
  | 'customer_support_bpo_kpo'
  | 'core_engineering_pharma_edu'
  | 'general';

export interface CandidateMatchProfile {
  primaryRole: string;
  cleanRole: string;
  secondaryRoles: string[];
  domain: JobDomain;
  secondaryDomain: JobDomain | null;
  coreSkills: string[];
  supportingSkills: string[];
  allSkills: string[];
  totalExperienceYears: number;
  seniority: string;
  roleSynonyms: string[];
  searchQueries: string[];
  isTechDomain: boolean;
}

export interface JobEvaluationResult {
  isRelevant: boolean;
  isBroaderMatch: boolean;
  score: number;
  reason: string;
  matchedSkills: string[];
}

const TECH_ENGINEERING_DOMAINS = new Set<JobDomain>([
  'software_frontend_mobile',
  'software_backend_systems',
  'cloud_devops_infra',
  'cybersecurity_grc',
  'qa_automation_testing',
]);

const ALL_TECH_DOMAINS = new Set<JobDomain>([
  'software_frontend_mobile',
  'software_backend_systems',
  'data_analytics_bi',
  'ai_ml_data_science',
  'cloud_devops_infra',
  'cybersecurity_grc',
  'qa_automation_testing',
  'erp_enterprise_apps',
]);

// ==================== 1. STRICT DOMAIN ADJACENCY MATRIX ====================
const DOMAIN_ADJACENCY: Record<JobDomain, JobDomain[]> = {
  software_frontend_mobile: ['software_backend_systems', 'design_creative_ux', 'qa_automation_testing'],
  software_backend_systems: ['software_frontend_mobile', 'cloud_devops_infra', 'ai_ml_data_science', 'qa_automation_testing'],
  data_analytics_bi: ['ai_ml_data_science', 'corporate_finance_ib_fpna', 'product_program_mgmt', 'strategy_management_consulting'],
  ai_ml_data_science: ['data_analytics_bi', 'software_backend_systems', 'cloud_devops_infra'],
  cloud_devops_infra: ['software_backend_systems', 'cybersecurity_grc', 'ai_ml_data_science'],
  cybersecurity_grc: ['cloud_devops_infra', 'legal_corporate_governance', 'banking_insurance_fintech'],
  qa_automation_testing: ['software_frontend_mobile', 'software_backend_systems', 'product_program_mgmt'],
  erp_enterprise_apps: ['accounting_audit_tax', 'supply_chain_procurement_ops', 'payroll_comp_benefits', 'software_backend_systems'],
  product_program_mgmt: ['strategy_management_consulting', 'design_creative_ux', 'data_analytics_bi'],
  design_creative_ux: ['product_program_mgmt', 'brand_content_pr_comms', 'digital_growth_marketing'],
  accounting_audit_tax: ['corporate_finance_ib_fpna', 'payroll_comp_benefits', 'banking_insurance_fintech', 'erp_enterprise_apps'],
  payroll_comp_benefits: ['hr_talent_people', 'accounting_audit_tax', 'erp_enterprise_apps'],
  corporate_finance_ib_fpna: ['accounting_audit_tax', 'banking_insurance_fintech', 'strategy_management_consulting'],
  banking_insurance_fintech: ['corporate_finance_ib_fpna', 'accounting_audit_tax', 'customer_success_account_mgmt', 'b2b_enterprise_sales'],
  legal_corporate_governance: ['cybersecurity_grc', 'banking_insurance_fintech', 'hr_talent_people', 'accounting_audit_tax'],
  hr_talent_people: ['payroll_comp_benefits', 'customer_support_bpo_kpo', 'legal_corporate_governance'],
  b2b_enterprise_sales: ['customer_success_account_mgmt', 'digital_growth_marketing', 'banking_insurance_fintech'],
  customer_success_account_mgmt: ['b2b_enterprise_sales', 'customer_support_bpo_kpo', 'banking_insurance_fintech'],
  digital_growth_marketing: ['brand_content_pr_comms', 'b2b_enterprise_sales'],
  brand_content_pr_comms: ['digital_growth_marketing', 'design_creative_ux'],
  strategy_management_consulting: ['product_program_mgmt', 'corporate_finance_ib_fpna', 'supply_chain_procurement_ops'],
  supply_chain_procurement_ops: ['erp_enterprise_apps', 'strategy_management_consulting', 'customer_support_bpo_kpo'],
  customer_support_bpo_kpo: ['customer_success_account_mgmt', 'supply_chain_procurement_ops', 'banking_insurance_fintech'],
  core_engineering_pharma_edu: ['supply_chain_procurement_ops', 'brand_content_pr_comms'],
  general: [],
};

// ==================== 2. TIER-1 CORE SKILLS (24 DOMAINS) ====================
const DOMAIN_CORE_SKILLS: Record<Exclude<JobDomain, 'general'>, string[]> = {
  software_frontend_mobile: [
    'react', 'reactjs', 'nextjs', 'angular', 'vue', 'vuejs', 'svelte', 'typescript', 'javascript',
    'html5', 'css3', 'tailwind css', 'sass', 'redux', 'zustand', 'webpack', 'vite', 'graphql',
    'flutter', 'react native', 'android', 'ios', 'swift', 'swiftui', 'kotlin', 'jetpack compose',
    'dart', 'objective-c', 'xamarin', 'ionic', 'pwa', 'web accessibility', 'wcag', 'micro frontends',
  ],
  software_backend_systems: [
    'nodejs', 'express', 'nestjs', 'python', 'django', 'fastapi', 'flask',
    'java', 'spring boot', 'hibernate', 'microservices', 'c++', 'c#', '.net', 'asp.net',
    'golang', 'rust', 'php', 'laravel', 'symfony', 'ruby', 'ruby on rails',
    'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'cassandra', 'dynamodb',
    'rabbitmq', 'apache kafka', 'grpc', 'system design', 'distributed systems',
    'embedded c', 'rtos', 'firmware', 'solidity', 'smart contracts', 'web3', 'ethereum',
  ],
  data_analytics_bi: [
    'power bi', 'tableau', 'looker', 'qlik', 'qlikview', 'qlik sense', 'google data studio', 'looker studio',
    'data analysis', 'data analytics', 'business intelligence', 'dax', 'power query',
    'advanced sql', 'snowflake', 'bigquery', 'redshift', 'data warehousing', 'data modeling',
    'a/b testing', 'statistical analysis', 'cohort analysis', 'mis reporting', 'kpi dashboards',
  ],
  ai_ml_data_science: [
    'machine learning', 'deep learning', 'artificial intelligence', 'data science',
    'nlp', 'natural language processing', 'computer vision', 'opencv', 'pytorch', 'tensorflow',
    'scikit-learn', 'xgboost', 'lightgbm', 'langchain', 'llamaindex', 'llm', 'llms',
    'large language models', 'rag', 'retrieval augmented generation', 'generative ai',
    'fine-tuning', 'rlhf', 'prompt engineering', 'hugging face', 'mlops', 'mlflow', 'kubeflow',
    'data engineering', 'apache spark', 'pyspark', 'hadoop', 'airflow', 'dbt', 'databricks', 'etl',
  ],
  cloud_devops_infra: [
    'aws', 'amazon web services', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes',
    'terraform', 'ansible', 'puppet', 'chef', 'cloudformation', 'pulumi',
    'jenkins', 'github actions', 'gitlab ci', 'circleci', 'argocd', 'ci/cd',
    'linux', 'unix', 'bash scripting', 'powershell', 'nginx', 'prometheus', 'grafana', 'datadog',
    'new relic', 'splunk', 'helm', 'istio', 'sre', 'site reliability', 'vmware', 'cisco', 'ccna', 'ccnp',
    'network security', 'dns', 'bgp', 'active directory', 'database administration', 'oracle dba',
  ],
  cybersecurity_grc: [
    'cyber security', 'cybersecurity', 'information security', 'infosec', 'soc', 'soc operations',
    'siem', 'splunk siem', 'qradar', 'sentinel', 'vapt', 'penetration testing', 'ethical hacking',
    'burp suite', 'metasploit', 'nessus', 'qualys', 'vulnerability management',
    'appsec', 'application security', 'cloud security', 'devsecops', 'iam', 'identity and access management',
    'okta', 'sailpoint', 'cyberark', 'zero trust', 'iso 27001', 'soc 2', 'nist', 'pci dss', 'hipaa', 'grc',
    'threat intelligence', 'incident response', 'malware analysis', 'forensics', 'cissp', 'ceh', 'cism',
  ],
  qa_automation_testing: [
    'selenium', 'cypress', 'playwright', 'appium', 'junit', 'testng', 'cucumber', 'bdd',
    'jmeter', 'loadrunner', 'k6', 'gatling', 'performance testing',
    'automation testing', 'manual testing', 'api testing', 'postman', 'rest assured',
    'sdet', 'qa automation', 'regression testing', 'sanity testing', 'testrail', 'browserstack',
  ],
  erp_enterprise_apps: [
    'sap', 'sap s/4hana', 'sap fico', 'sap mm', 'sap sd', 'sap pp', 'sap hcm', 'sap abap', 'sap basis', 'sap bw',
    'salesforce', 'apex', 'lwc', 'lightning web components', 'visualforce', 'soql', 'salesforce cpq',
    'servicenow', 'itsm', 'cmdb', 'workday', 'workday hcm', 'workday financials',
    'oracle erp', 'oracle fusion', 'oracle ebs', 'peoplesoft', 'netsuite',
    'microsoft dynamics', 'dynamics 365', 'power platform', 'power apps', 'power automate', 'odoo', 'zoho creator',
  ],
  product_program_mgmt: [
    'product management', 'product strategy', 'product roadmap', 'roadmapping', 'prd',
    'user stories', 'backlog grooming', 'prioritization', 'rice framework', 'go-to-market', 'gtm',
    'product analytics', 'mixpanel', 'amplitude', 'pendo', 'user research',
    'program management', 'technical program management', 'tpm', 'project management',
    'pmp', 'prince2', 'scrum master', 'csm', 'safe agile', 'kanban', 'confluence',
  ],
  design_creative_ux: [
    'figma', 'sketch', 'adobe xd', 'invision', 'framer', 'webflow',
    'ui/ux', 'ux design', 'ui design', 'product design', 'interaction design',
    'wireframing', 'prototyping', 'design systems', 'user flows', 'information architecture',
    'usability testing', 'heuristic evaluation', 'adobe photoshop', 'illustrator', 'indesign',
    'after effects', 'premiere pro', 'davinci resolve', 'motion graphics', '3d modeling', 'blender', 'maya', 'unity',
  ],
  accounting_audit_tax: [
    'chartered accountant', 'cpa', 'acca', 'cma', 'accounting', 'bookkeeping',
    'general ledger', 'accounts payable', 'accounts receivable', 'bank reconciliation', 'balance sheet',
    'p&l', 'financial statements', 'ind as', 'ifrs', 'us gaap',
    'statutory audit', 'internal audit', 'tax audit', 'sox', 'sox compliance', 'internal controls',
    'direct tax', 'indirect tax', 'gst', 'gst filing', 'tds', 'income tax', 'transfer pricing', 'international tax',
    'tally', 'tally prime', 'quickbooks', 'xero', 'zoho books', 'cost accounting', 'fixed assets',
  ],
  payroll_comp_benefits: [
    'payroll', 'us payroll', 'uk payroll', 'global payroll', 'payroll processing', 'end-to-end payroll',
    'w-2', 'w2', '1099', 'fica', 'flsa', 'suta', 'futa', 'garnishments', 'multi-state payroll',
    'pf', 'epf', 'esic', 'pt', 'lwf', 'gratuity', 'bonus act', 'statutory compliance',
    'adp', 'adp workforce now', 'ukg', 'ukg pro', 'kronos', 'ceridian dayforce', 'paychex', 'greythr', 'keka',
    'compensation and benefits', 'c&b', 'total rewards', 'salary benchmarking', 'mercer', 'aon',
  ],
  corporate_finance_ib_fpna: [
    'financial modeling', 'fp&a', 'financial planning and analysis', 'budgeting', 'forecasting',
    'variance analysis', 'dcf', 'valuation', 'comparable company analysis',
    'investment banking', 'm&a', 'mergers and acquisitions', 'private equity', 'venture capital',
    'equity research', 'portfolio management', 'asset management', 'wealth management',
    'hedge fund', 'fund accounting', 'nav calculation', 'derivatives', 'fixed income',
    'treasury', 'cash flow management', 'working capital', 'corporate finance', 'cfa', 'frm', 'bloomberg terminal',
  ],
  banking_insurance_fintech: [
    'branch banking', 'branch operations', 'retail banking', 'corporate banking', 'commercial banking',
    'relationship management', 'client relationship', 'trade finance', 'letter of credit', 'swift',
    'kyc', 'aml', 'anti money laundering', 'cdd', 'edd', 'sanctions screening', 'transaction monitoring', 'fraud detection',
    'credit underwriting', 'credit risk', 'mortgage', 'loan processing', 'npa', 'collections',
    'casa', 'bancassurance', 'insurance underwriting', 'claims processing', 'claims adjudication',
    'actuarial', 'actuary', 'reinsurance', 'health insurance', 'motor insurance', 'core banking', 'finacle',
  ],
  legal_corporate_governance: [
    'corporate law', 'legal counsel', 'in-house counsel', 'contract drafting', 'contract management', 'clm',
    'msa', 'nda', 'sla', 'vendor contracts', 'commercial contracts', 'negotiation',
    'litigation', 'arbitration', 'dispute resolution', 'company secretary', 'icsi',
    'corporate governance', 'board meetings', 'roc filings', 'sebi', 'fema', 'rbi compliance',
    'intellectual property', 'ip law', 'trademark', 'patent', 'copyright', 'data privacy', 'dpdp', 'ccpa', 'paralegal', 'legal research',
  ],
  hr_talent_people: [
    'talent acquisition', 'recruitment', 'it recruitment', 'tech hiring', 'non-it recruitment', 'executive search',
    'boolean search', 'sourcing', 'naukri', 'linkedin recruiter', 'applicant tracking system',
    'hrbp', 'human resource business partner', 'hr generalist', 'employee engagement', 'employee relations',
    'performance appraisal', 'okr', 'kpi', 'learning and development', 'l&d', 'training needs analysis',
    'organizational development', 'succession planning', 'attrition management', 'exit interviews',
    'onboarding', 'background verification', 'bgv', 'hris', 'darwinbox', 'bamboohr', 'successfactors',
  ],
  b2b_enterprise_sales: [
    'b2b sales', 'enterprise sales', 'saas sales', 'software sales', 'solution selling', 'consultative sales',
    'business development', 'lead generation', 'outbound sales', 'cold calling', 'cold emailing',
    'sdr', 'bdr', 'sales development', 'pipeline management', 'deal closing', 'quota attainment',
    'inside sales', 'field sales', 'channel sales', 'partner management', 'alliances',
    'pre-sales', 'solutions engineer', 'rfp', 'rfi', 'proposal writing', 'revops', 'revenue operations',
    'salesloft', 'outreach', 'apollo', 'zoominfo', 'pipedrive', 'zoho crm',
  ],
  customer_success_account_mgmt: [
    'customer success', 'csm', 'key account management', 'kam', 'account management',
    'client servicing', 'client relationship', 'customer retention', 'churn reduction',
    'upselling', 'cross-selling', 'renewals', 'qbr', 'quarterly business review',
    'customer onboarding', 'adoption', 'net revenue retention', 'nrr', 'gainsight', 'totango',
  ],
  digital_growth_marketing: [
    'digital marketing', 'performance marketing', 'growth marketing', 'demand generation', 'lead nurturing',
    'promotional outreach', 'marketing coordinator', 'campaign management',
    'seo', 'search engine optimization', 'on-page seo', 'off-page seo', 'technical seo', 'ahrefs', 'semrush',
    'sem', 'ppc', 'google ads', 'adwords', 'meta ads', 'facebook ads', 'instagram ads', 'linkedin ads',
    'programmatic advertising', 'dv360', 'google analytics', 'ga4', 'google tag manager', 'gtm',
    'conversion rate optimization', 'cro', 'email marketing', 'marketing automation', 'hubspot', 'marketo', 'mailchimp', 'clevertap', 'webengage', 'moengage',
    'affiliate marketing', 'influencer marketing', 'app store optimization', 'aso', 'e-commerce marketing', 'amazon seller',
  ],
  brand_content_pr_comms: [
    'content writing', 'copywriting', 'content strategy', 'content marketing', 'blog writing',
    'technical writing', 'api documentation', 'editorial', 'proofreading', 'storytelling',
    'social media', 'social media management', 'social media strategy', 'community management', 'instagram growth', 'youtube strategy',
    'public relations', 'pr', 'media relations', 'press releases', 'corporate communications',
    'internal communications', 'crisis communication', 'brand management', 'brand positioning', 'wordpress', 'cms',
  ],
  strategy_management_consulting: [
    'management consulting', 'strategy consulting', 'corporate strategy', 'business strategy',
    'chief of staff', 'founders office', 'business transformation', 'operating model',
    'due diligence', 'commercial due diligence', 'market sizing', 'tam sam som',
    'competitive intelligence', 'market research', 'consumer research', 'primary research', 'secondary research',
    'financial advisory', 'cost optimization', 'pmo', 'change management', 'six sigma black belt',
  ],
  supply_chain_procurement_ops: [
    'supply chain', 'supply chain management', 'scm', 'procurement', 'strategic sourcing', 'purchasing',
    'vendor management', 'supplier negotiation', 'rfq', 'purchase orders', 'contract manufacturing',
    'logistics', 'freight forwarding', 'import export', 'customs clearance', 'exim', '3pl',
    'warehouse management', 'wms', 'inventory management', 'inventory control', 'demand planning', 's&op',
    'order fulfillment', 'fleet management', 'last mile', 'facilities management', 'admin operations', 'ehs',
  ],
  customer_support_bpo_kpo: [
    'customer support', 'customer service', 'customer interaction', 'customer engagement', 'client support',
    'technical support', 'service desk', 'helpdesk',
    'l1 support', 'l2 support', 'incident management', 'ticketing', 'zendesk', 'freshdesk', 'intercom', 'genesys',
    'bpo', 'kpo', 'voice process', 'non-voice process', 'chat support', 'email support',
    'escalation management', 'csat', 'nps', 'aht', 'fcr', 'quality monitoring',
    'content moderation', 'trust and safety', 'data annotation', 'data entry', 'back office operations', 'telecalling',
  ],
  core_engineering_pharma_edu: [
    'autocad', 'solidworks', 'catia', 'creo', 'nx cad', 'ansys', 'gd&t', 'manufacturing', 'production planning',
    'quality assurance manufacturing', 'ppap', 'fmea', 'kaizen', 'lean manufacturing', 'cnc',
    'structural engineering', 'staad pro', 'etabs', 'revit', 'bim', 'site engineering', 'quantity surveying', 'billing engineer',
    'plc', 'scada', 'vlsi', 'verilog', 'embedded systems', 'pcb design', 'matlab', 'simulink', 'power systems', 'hvac',
    'clinical research', 'pharmacovigilance', 'regulatory affairs', 'clinical trials', 'gcp', 'medical coding', 'icd-10',
    'nursing', 'icu', 'patient care', 'pharmacy', 'hospital administration', 'emr',
    'instructional design', 'curriculum development', 'e-learning', 'articulate storyline', 'lms', 'corporate training', 'academic counseling',
  ],
};

// ==================== 3. CROSS-DOMAIN SUPPORTING SKILLS ====================
const SUPPORTING_SKILLS = new Set([
  'sql', 'excel', 'advanced excel', 'ms excel', 'vlookup', 'xlookup', 'pivot tables', 'macros', 'vba',
  'ms office', 'powerpoint', 'word', 'google workspace', 'google sheets',
  'compliance', 'audit', 'reconciliation', 'risk management', 'gdpr',
  'git', 'github', 'gitlab', 'rest api', 'apis', 'json',
  'agile', 'scrum', 'jira', 'trello', 'asana', 'notion', 'crm', 'erp',
  'business analysis', 'stakeholder management', 'requirements gathering',
  'operations', 'sla', 'kpi', 'documentation', 'record accuracy', 'reporting', 'process improvement',
  'client engagement', 'communication', 'presentation skills', 'team leadership', 'teamwork',
]);

const SKILL_SYNONYMS: Record<string, string> = {
  js: 'javascript',
  reactjs: 'react',
  'react.js': 'react',
  'next.js': 'nextjs',
  node: 'nodejs',
  'node.js': 'nodejs',
  ts: 'typescript',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  'gen ai': 'generative ai',
  genai: 'generative ai',
  powerbi: 'power bi',
  postgres: 'postgresql',
  mongo: 'mongodb',
  k8s: 'kubernetes',
  'ukg pro': 'ukg',
  'spring-boot': 'spring boot',
  'fb ads': 'facebook ads',
  'google adwords': 'google ads',
  'ca': 'chartered accountant',
  'cs': 'company secretary',
  'ap': 'accounts payable',
  'ar': 'accounts receivable',
  'gl': 'general ledger',
  'ta': 'talent acquisition',
  'l&d': 'learning and development',
  'c&b': 'compensation and benefits',
  'kam': 'key account management',
  'csm': 'customer success',
  'ae': 'account executive',
  'sdr': 'sales development',
  'bdr': 'sales development',
};

// ==================== 4. TITLE CLASSIFICATION KEYWORDS ====================
const TITLE_DOMAIN_KEYWORDS: Record<Exclude<JobDomain, 'general'>, string[]> = {
  software_frontend_mobile: [
    'frontend', 'front-end', 'front end', 'react', 'angular', 'vue', 'next.js', 'nextjs',
    'ui developer', 'web developer', 'mobile developer', 'android', 'ios', 'flutter', 'react native',
  ],
  software_backend_systems: [
    'software engineer', 'software developer', 'backend', 'back-end', 'back end',
    'full stack', 'fullstack', 'full-stack', 'java developer', 'python developer', 'node developer',
    '.net developer', 'golang', 'sde', 'programmer', 'systems engineer', 'embedded', 'firmware', 'blockchain',
  ],
  data_analytics_bi: [
    'data analyst', 'business intelligence', 'bi developer', 'bi analyst', 'power bi', 'tableau',
    'analytics', 'mis executive', 'mis analyst', 'reporting analyst', 'decision scientist',
  ],
  ai_ml_data_science: [
    'data scientist', 'machine learning', 'ai engineer', 'artificial intelligence', 'ml engineer',
    'deep learning', 'nlp', 'llm', 'generative ai', 'computer vision', 'data engineer', 'etl developer', 'mlops',
  ],
  cloud_devops_infra: [
    'devops', 'cloud engineer', 'cloud architect', 'site reliability', 'sre', 'platform engineer',
    'infrastructure', 'kubernetes', 'aws engineer', 'azure engineer', 'system administrator', 'sysadmin',
    'network engineer', 'database administrator', 'dba',
  ],
  cybersecurity_grc: [
    'cyber security', 'cybersecurity', 'security engineer', 'security analyst', 'infosec', 'information security',
    'soc analyst', 'penetration tester', 'vapt', 'appsec', 'iam', 'grc', 'ciso', 'privacy officer',
  ],
  qa_automation_testing: [
    'qa', 'quality assurance', 'test engineer', 'automation engineer', 'sdet', 'software tester',
    'manual tester', 'performance tester', 'test lead',
  ],
  erp_enterprise_apps: [
    'sap', 'salesforce', 'servicenow', 'workday', 'oracle erp', 'oracle fusion', 'peoplesoft',
    'netsuite', 'dynamics 365', 'erp consultant', 'odoo',
  ],
  product_program_mgmt: [
    'product manager', 'product owner', 'apm', 'associate product manager', 'program manager',
    'project manager', 'scrum master', 'agile coach', 'delivery manager', 'business analyst', 'it business analyst',
  ],
  design_creative_ux: [
    'ui/ux', 'ux designer', 'ui designer', 'product designer', 'interaction designer', 'ux researcher',
    'graphic designer', 'visual designer', 'brand designer', 'motion designer', 'video editor', '3d artist', 'creative director',
  ],
  accounting_audit_tax: [
    'accountant', 'accounting', 'chartered accountant', 'cpa', 'audit', 'auditor', 'tax', 'taxation',
    'gst', 'bookkeeper', 'accounts payable', 'accounts receivable', 'billing', 'financial controller', 'cost accountant',
  ],
  payroll_comp_benefits: [
    'payroll', 'compensation', 'benefits', 'total rewards', 'hris', 'statutory compliance',
  ],
  corporate_finance_ib_fpna: [
    'financial analyst', 'fp&a', 'investment banking', 'private equity', 'venture capital',
    'equity research', 'valuation', 'treasury', 'corporate finance', 'fund accountant', 'portfolio manager', 'wealth manager',
  ],
  banking_insurance_fintech: [
    'branch banking', 'bank', 'banking', 'relationship manager', 'credit analyst', 'underwriter', 'loan', 'mortgage',
    'kyc', 'aml', 'fraud analyst', 'claims', 'actuary', 'actuarial', 'insurance', 'collections', 'teller', 'casa',
  ],
  legal_corporate_governance: [
    'legal', 'lawyer', 'counsel', 'advocate', 'paralegal', 'contract manager', 'company secretary',
    'compliance officer', 'regulatory', 'patent', 'trademark', 'ip counsel',
  ],
  hr_talent_people: [
    'hr', 'human resource', 'recruiter', 'recruitment', 'talent acquisition', 'hrbp', 'people partner',
    'sourcer', 'learning and development', 'l&d', 'employee relations', 'people operations',
  ],
  b2b_enterprise_sales: [
    'sales', 'business development', 'bde', 'bdm', 'account executive', 'inside sales',
    'sdr', 'bdr', 'pre-sales', 'solutions engineer', 'channel manager', 'revenue operations', 'revops',
  ],
  customer_success_account_mgmt: [
    'customer success', 'account manager', 'key account', 'client servicing', 'client partner',
    'onboarding specialist', 'renewals', 'relationship executive',
  ],
  digital_growth_marketing: [
    'digital marketing', 'performance marketing', 'marketing coordinator', 'marketing executive', 'growth', 'seo', 'sem', 'ppc',
    'paid media', 'demand generation', 'marketing manager', 'crm manager', 'e-commerce', 'marketplace',
  ],
  brand_content_pr_comms: [
    'content writer', 'copywriter', 'content strategist', 'social media', 'public relations', 'pr ',
    'communications', 'brand manager', 'technical writer', 'editor', 'journalist',
  ],
  strategy_management_consulting: [
    'consultant', 'strategy', 'chief of staff', 'founders office', 'founder office',
    'transformation', 'market research', 'management trainee', 'pmo',
  ],
  supply_chain_procurement_ops: [
    'supply chain', 'procurement', 'buyer', 'purchasing', 'logistics', 'warehouse', 'inventory',
    'vendor manager', 'import', 'export', 'operations manager', 'operations executive', 'facilities', 'admin', 'branch operations',
  ],
  customer_support_bpo_kpo: [
    'customer support', 'customer service', 'technical support', 'service desk', 'helpdesk',
    'bpo', 'kpo', 'telecaller', 'data entry', 'back office', 'content moderator', 'trust & safety', 'trust and safety',
  ],
  core_engineering_pharma_edu: [
    'mechanical', 'civil', 'electrical', 'electronics', 'chemical', 'manufacturing', 'production',
    'architect', 'interior designer', 'bim', 'nurse', 'pharmacist', 'clinical', 'pharmacovigilance',
    'medical', 'doctor', 'teacher', 'professor', 'tutor', 'instructional designer', 'academic', 'counselor',
  ],
};

// ==================== 5. ROLE-FAMILY SYNONYMS & SEARCH ANCHORS ====================
const ROLE_FAMILY_MAP: { triggers: string[]; synonyms: string[]; searchAnchors: string[] }[] = [
  // Banking, Finance & Insurance
  {
    triggers: ['branch banking', 'retail banking', 'relationship manager', 'casa', 'teller'],
    synonyms: ['branch banking', 'retail banking', 'relationship manager', 'banking', 'bank', 'customer service', 'branch operations', 'sales officer'],
    searchAnchors: ['Branch Banking', 'Relationship Manager', 'Retail Banking Officer'],
  },
  {
    triggers: ['bank', 'banking', 'kyc', 'aml', 'credit', 'underwriter', 'loan', 'insurance', 'claims', 'actuary'],
    synonyms: ['banking', 'bank', 'kyc', 'aml', 'credit', 'underwriter', 'loan', 'relationship manager', 'insurance', 'claims', 'risk'],
    searchAnchors: ['Banking Executive', 'Relationship Manager', 'KYC AML Analyst'],
  },
  // Frontend & Mobile
  {
    triggers: ['frontend', 'front-end', 'react', 'angular', 'vue', 'next.js', 'nextjs', 'ui developer'],
    synonyms: ['frontend', 'front-end', 'react', 'angular', 'vue', 'ui developer', 'javascript', 'typescript', 'web developer', 'full stack'],
    searchAnchors: ['Frontend Developer', 'React Developer', 'UI Developer'],
  },
  {
    triggers: ['android', 'ios', 'flutter', 'react native', 'mobile developer', 'swift', 'kotlin'],
    synonyms: ['mobile', 'android', 'ios', 'flutter', 'react native', 'app developer', 'swift', 'kotlin'],
    searchAnchors: ['Mobile App Developer', 'Flutter Developer', 'React Native Developer'],
  },
  // Backend & Full-Stack
  {
    triggers: ['backend', 'back-end', 'node', 'java', 'python', 'golang', '.net', 'php', 'ruby'],
    synonyms: ['backend', 'back-end', 'software engineer', 'software developer', 'api', 'microservices', 'full stack', 'sde'],
    searchAnchors: ['Backend Developer', 'Software Engineer', 'Software Developer'],
  },
  {
    triggers: ['full stack', 'fullstack', 'full-stack'],
    synonyms: ['full stack', 'fullstack', 'software engineer', 'software developer', 'frontend', 'backend', 'web developer'],
    searchAnchors: ['Full Stack Developer', 'Software Engineer', 'Web Developer'],
  },
  {
    triggers: ['software engineer', 'software developer', 'sde', 'programmer'],
    synonyms: ['software engineer', 'software developer', 'sde', 'full stack', 'backend', 'frontend', 'developer'],
    searchAnchors: ['Software Engineer', 'Software Developer', 'Full Stack Developer'],
  },
  // Data, BI & AI
  {
    triggers: ['data analyst', 'bi analyst', 'bi developer', 'power bi', 'tableau', 'mis'],
    synonyms: ['data analyst', 'analytics', 'bi', 'business intelligence', 'business analyst', 'reporting', 'mis', 'sql', 'power bi'],
    searchAnchors: ['Data Analyst', 'Business Intelligence Analyst', 'MIS Executive'],
  },
  {
    triggers: ['data scientist', 'machine learning', 'ai engineer', 'artificial intelligence', 'llm', 'nlp'],
    synonyms: ['data scientist', 'machine learning', 'ai', 'ml engineer', 'generative ai', 'deep learning', 'nlp', 'llm'],
    searchAnchors: ['Data Scientist', 'Machine Learning Engineer', 'AI Engineer'],
  },
  {
    triggers: ['data engineer', 'etl', 'spark', 'databricks', 'snowflake'],
    synonyms: ['data engineer', 'etl', 'big data', 'spark', 'databricks', 'snowflake', 'data pipeline'],
    searchAnchors: ['Data Engineer', 'Big Data Engineer', 'ETL Developer'],
  },
  // Cloud, DevOps & Security
  {
    triggers: ['devops', 'cloud', 'sre', 'site reliability', 'platform engineer', 'kubernetes'],
    synonyms: ['devops', 'cloud', 'sre', 'site reliability', 'infrastructure', 'platform', 'kubernetes', 'aws', 'azure'],
    searchAnchors: ['DevOps Engineer', 'Cloud Engineer', 'Site Reliability Engineer'],
  },
  {
    triggers: ['cyber', 'security', 'infosec', 'soc', 'vapt', 'penetration', 'grc'],
    synonyms: ['security', 'cyber', 'infosec', 'soc', 'vapt', 'iam', 'grc', 'risk'],
    searchAnchors: ['Cyber Security Analyst', 'Information Security Engineer', 'SOC Analyst'],
  },
  // QA & ERP
  {
    triggers: ['qa', 'quality assurance', 'test', 'testing', 'sdet', 'automation'],
    synonyms: ['qa', 'quality assurance', 'test', 'testing', 'sdet', 'automation', 'selenium'],
    searchAnchors: ['QA Engineer', 'Automation Test Engineer', 'SDET'],
  },
  {
    triggers: ['sap', 'salesforce', 'servicenow', 'workday', 'oracle', 'dynamics', 'netsuite', 'erp'],
    synonyms: ['sap', 'salesforce', 'servicenow', 'workday', 'oracle', 'dynamics', 'erp', 'consultant', 'functional', 'technical'],
    searchAnchors: ['SAP Consultant', 'Salesforce Developer', 'ERP Consultant'],
  },
  // Product, Project & Design
  {
    triggers: ['product manager', 'product owner', 'apm'],
    synonyms: ['product manager', 'product owner', 'product lead', 'apm', 'product'],
    searchAnchors: ['Product Manager', 'Associate Product Manager', 'Product Owner'],
  },
  {
    triggers: ['project manager', 'program manager', 'scrum master', 'delivery manager', 'tpm'],
    synonyms: ['project manager', 'program manager', 'scrum master', 'delivery manager', 'tpm', 'pmo', 'agile'],
    searchAnchors: ['Project Manager', 'Program Manager', 'Scrum Master'],
  },
  {
    triggers: ['business analyst', 'it business analyst'],
    synonyms: ['business analyst', 'product analyst', 'systems analyst', 'requirements', 'agile', 'scrum'],
    searchAnchors: ['Business Analyst', 'IT Business Analyst', 'Product Analyst'],
  },
  {
    triggers: ['ui/ux', 'ux', 'ui designer', 'product designer'],
    synonyms: ['ui/ux', 'ux', 'ui', 'product designer', 'interaction designer', 'visual designer', 'figma'],
    searchAnchors: ['UI UX Designer', 'Product Designer', 'UX Designer'],
  },
  {
    triggers: ['graphic designer', 'visual designer', 'video editor', 'motion'],
    synonyms: ['graphic designer', 'visual designer', 'video editor', 'motion', 'creative', 'illustrator'],
    searchAnchors: ['Graphic Designer', 'Video Editor', 'Visual Designer'],
  },
  // Finance, Accounting, Tax & Payroll
  {
    triggers: ['us payroll', 'payroll', 'compensation', 'benefits'],
    synonyms: ['payroll', 'compensation', 'benefits', 'hris', 'workday', 'adp', 'ukg', 'tax', 'compliance'],
    searchAnchors: ['Payroll Specialist', 'Payroll Executive', 'Payroll Analyst'],
  },
  {
    triggers: ['tax', 'taxation', 'gst', 'transfer pricing'],
    synonyms: ['tax', 'taxation', 'gst', 'tds', 'compliance', 'accounting', 'audit', 'finance'],
    searchAnchors: ['Tax Analyst', 'Tax Consultant', 'GST Executive'],
  },
  {
    triggers: ['accountant', 'accounting', 'accounts', 'bookkeeper', 'chartered accountant', 'audit', 'auditor'],
    synonyms: ['accountant', 'accounting', 'chartered accountant', 'audit', 'auditor', 'finance', 'payable', 'receivable', 'billing', 'controller'],
    searchAnchors: ['Accountant', 'Accounts Executive', 'Audit Associate'],
  },
  {
    triggers: ['financial analyst', 'fp&a', 'investment banking', 'private equity', 'valuation', 'treasury', 'equity research'],
    synonyms: ['financial', 'finance', 'fp&a', 'valuation', 'investment', 'equity', 'treasury', 'corporate finance', 'fund'],
    searchAnchors: ['Financial Analyst', 'FP&A Analyst', 'Corporate Finance Analyst'],
  },
  // Legal & Corporate Governance
  {
    triggers: ['legal', 'lawyer', 'counsel', 'advocate', 'paralegal', 'contract', 'company secretary'],
    synonyms: ['legal', 'counsel', 'lawyer', 'contract', 'paralegal', 'company secretary', 'governance', 'compliance', 'regulatory'],
    searchAnchors: ['Legal Counsel', 'Contract Specialist', 'Company Secretary'],
  },
  // HR & Recruitment
  {
    triggers: ['hr', 'human resource', 'recruiter', 'recruitment', 'talent acquisition', 'hrbp'],
    synonyms: ['hr', 'human resource', 'recruiter', 'talent acquisition', 'hrbp', 'people', 'sourcer', 'l&d'],
    searchAnchors: ['HR Executive', 'Talent Acquisition Specialist', 'IT Recruiter'],
  },
  // Sales & Customer Success
  {
    triggers: ['sales', 'business development', 'account executive', 'sdr', 'bdr', 'inside sales', 'pre-sales'],
    synonyms: ['sales', 'business development', 'bde', 'bdm', 'account executive', 'inside sales', 'sdr', 'bdr', 'pre-sales', 'revops'],
    searchAnchors: ['Business Development Executive', 'Inside Sales Executive', 'Account Executive'],
  },
  {
    triggers: ['customer success', 'account manager', 'key account', 'client servicing'],
    synonyms: ['customer success', 'account manager', 'key account', 'client servicing', 'relationship', 'renewals'],
    searchAnchors: ['Customer Success Manager', 'Key Account Manager', 'Account Manager'],
  },
  // Marketing, Content & PR
  {
    triggers: ['marketing coordinator', 'marketing executive', 'digital marketing', 'performance marketing', 'seo', 'sem', 'ppc', 'growth'],
    synonyms: ['marketing', 'marketing coordinator', 'marketing executive', 'digital marketing', 'seo', 'performance marketing', 'growth', 'social media', 'brand'],
    searchAnchors: ['Marketing Executive', 'Digital Marketing Executive', 'Social Media Marketing'],
  },
  {
    triggers: ['content', 'copywriter', 'social media', 'public relations', 'pr', 'communications', 'brand', 'technical writer'],
    synonyms: ['content', 'copywriter', 'social media', 'pr', 'communications', 'brand', 'technical writer', 'editor'],
    searchAnchors: ['Content Writer', 'Social Media Manager', 'Copywriter'],
  },
  // Strategy, Consulting & Supply Chain
  {
    triggers: ['consultant', 'strategy', 'chief of staff', 'founders office', 'market research'],
    synonyms: ['consultant', 'strategy', 'chief of staff', 'founders office', 'research', 'transformation', 'advisory'],
    searchAnchors: ['Strategy Analyst', 'Management Consultant', 'Business Analyst'],
  },
  {
    triggers: ['supply chain', 'procurement', 'buyer', 'logistics', 'warehouse', 'inventory', 'operations', 'branch operations'],
    synonyms: ['supply chain', 'procurement', 'buyer', 'logistics', 'warehouse', 'inventory', 'operations', 'branch operations', 'vendor'],
    searchAnchors: ['Operations Executive', 'Supply Chain Analyst', 'Branch Operations'],
  },
  // Support & BPO
  {
    triggers: ['customer support', 'customer service', 'technical support', 'service desk', 'bpo', 'kpo', 'data entry', 'telecaller'],
    synonyms: ['customer support', 'customer service', 'technical support', 'service desk', 'bpo', 'operations', 'data entry', 'client support'],
    searchAnchors: ['Customer Service Executive', 'Customer Support Executive', 'Client Relationship Executive'],
  },
  // Core Engineering, Pharma & Education
  {
    triggers: ['mechanical', 'civil', 'electrical', 'architect', 'bim', 'manufacturing'],
    synonyms: ['mechanical', 'civil', 'electrical', 'architect', 'bim', 'manufacturing', 'design engineer', 'site engineer'],
    searchAnchors: ['Mechanical Design Engineer', 'Civil Engineer', 'Electrical Engineer'],
  },
  {
    triggers: ['clinical', 'pharmacovigilance', 'pharmacist', 'nurse', 'medical', 'regulatory affairs'],
    synonyms: ['clinical', 'pharmacovigilance', 'pharma', 'nurse', 'medical', 'regulatory', 'healthcare'],
    searchAnchors: ['Pharmacovigilance Associate', 'Clinical Research Associate', 'Medical Writer'],
  },
  {
    triggers: ['teacher', 'tutor', 'professor', 'instructional', 'academic', 'trainer'],
    synonyms: ['teacher', 'tutor', 'instructor', 'instructional designer', 'academic', 'trainer', 'curriculum'],
    searchAnchors: ['Instructional Designer', 'Corporate Trainer', 'Academic Counselor'],
  },
];

const NOISE_WORDS = new Set([
  'the', 'and', 'is', 'in', 'to', 'of', 'a', 'for', 'with', 'on', 'as', 'by', 'this', 'that', 'it',
  'from', 'or', 'an', 'be', 'are', 'was', 'were', 'been', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'at', 'not', 'but', 'if', 'so',
  'professional', 'summary', 'experience', 'objective', 'profile', 'career', 'team', 'work', 'role',
  'responsibilities', 'ensuring', 'handling', 'working', 'managed', 'resolved', 'collaborated',
  'clients', 'client', 'company', 'years', 'year', 'india', 'till', 'date', 'present', 'reporting',
  'seeking', 'entry', 'level', 'entry-level', 'postgraduate', 'commerce', 'management',
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasPhrase(text: string, phrase: string): boolean {
  const regex = new RegExp(`(?:^|[\\s,;|/()\\[\\]-])${escapeRegExp(phrase)}(?:$|[\\s,;|/()\\[\\].-])`, 'i');
  return regex.test(text);
}

function classifyTitleDomain(title: string): JobDomain | null {
  const lower = title.toLowerCase();
  let bestDomain: JobDomain | null = null;
  let bestHits = 0;

  for (const [domain, keywords] of Object.entries(TITLE_DOMAIN_KEYWORDS) as [Exclude<JobDomain, 'general'>, string[]][]) {
    let hits = 0;
    for (const kw of keywords) {
      if (hasPhrase(lower, kw)) hits++;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestDomain = domain;
    }
  }
  return bestDomain;
}

/**
 * Strips the CERTIFICATIONS / WORKSHOPS block when inferring primary career domain
 * so a 1-day "Python Workshop" never hijacks a Commerce/Banking/Marketing CV into Software Engineering.
 */
function stripCertificationsSection(cvText: string): string {
  return cvText.replace(
    /\n\s*(?:CERTIFICATIONS?|WORKSHOPS?|COURSES?|EXTRA[\s-]?CURRICULAR)\s*\n[\s\S]*?(?=\n\s*(?:EXPERIENCE|WORK EXPERIENCE|EDUCATION|SKILLS|PROJECTS|SUMMARY|OBJECTIVE|LANGUAGES)\s*\n|$)/gi,
    '\n'
  );
}

function extractObjectiveTargetRoles(cvText: string): string[] {
  const targets: string[] = [];
  const patterns = [
    /(?:seeking|looking for|aspiring for|interested in)\s+(?:an?\s+)?(?:entry[\s-]?level\s+|junior\s+|senior\s+)?([a-zA-Z\s&/-]{3,40}?)\s+(?:role|position|opportunity|opportunities|profile|job)/gi,
  ];
  for (const pat of patterns) {
    let m: RegExpExecArray | null;
    while ((m = pat.exec(cvText)) !== null) {
      const clean = m[1].replace(/\s+/g, ' ').trim();
      if (clean.length >= 4 && clean.length <= 40) {
        targets.push(clean.replace(/\b\w/g, (c) => c.toUpperCase()));
      }
    }
  }
  return [...new Set(targets)];
}

function extractFallbackDomainKeywords(cvText: string): string[] {
  const freq: Record<string, number> = {};
  const tokens = cvText.toLowerCase().match(/[a-z][a-z0-9.+#-]{3,}/g) || [];
  for (const t of tokens) {
    if (!NOISE_WORDS.has(t) && !SUPPORTING_SKILLS.has(t)) {
      freq[t] = (freq[t] || 0) + 1;
    }
  }
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);
}

export function buildCandidateMatchProfile(
  cvText: string,
  rawPrimaryRole: string,
  secondaryRoles: string[],
  totalExperienceYears: number,
  seniority: string
): CandidateMatchProfile {
  const coreCvBody = stripCertificationsSection(cvText);
  const lowerBody = coreCvBody.toLowerCase();
  const lowerFull = cvText.toLowerCase();

  // 1. Extract explicit target roles from Summary/Objective (e.g. "Branch Banking")
  const objectiveRoles = extractObjectiveTargetRoles(coreCvBody);
  const effectivePrimaryRole =
    objectiveRoles[0] || (rawPrimaryRole !== 'Professional' ? rawPrimaryRole : secondaryRoles[0] || 'Professional');
  const combinedRoles = [...new Set([...objectiveRoles, rawPrimaryRole, ...secondaryRoles])].filter(
    (r) => r && r !== 'Professional'
  );

  // 2. Scan all 24 domains on CORE CV BODY (excluding workshops/certifications noise)
  const domainSkillHits: Record<Exclude<JobDomain, 'general'>, string[]> = {
    software_frontend_mobile: [],
    software_backend_systems: [],
    data_analytics_bi: [],
    ai_ml_data_science: [],
    cloud_devops_infra: [],
    cybersecurity_grc: [],
    qa_automation_testing: [],
    erp_enterprise_apps: [],
    product_program_mgmt: [],
    design_creative_ux: [],
    accounting_audit_tax: [],
    payroll_comp_benefits: [],
    corporate_finance_ib_fpna: [],
    banking_insurance_fintech: [],
    legal_corporate_governance: [],
    hr_talent_people: [],
    b2b_enterprise_sales: [],
    customer_success_account_mgmt: [],
    digital_growth_marketing: [],
    brand_content_pr_comms: [],
    strategy_management_consulting: [],
    supply_chain_procurement_ops: [],
    customer_support_bpo_kpo: [],
    core_engineering_pharma_edu: [],
  };

  for (const [domain, skillList] of Object.entries(DOMAIN_CORE_SKILLS) as [Exclude<JobDomain, 'general'>, string[]][]) {
    for (const skill of skillList) {
      if (hasPhrase(lowerBody, skill)) {
        domainSkillHits[domain].push(skill);
      }
    }
  }

  for (const [alias, canonical] of Object.entries(SKILL_SYNONYMS)) {
    if (hasPhrase(lowerBody, alias)) {
      for (const [domain, skillList] of Object.entries(DOMAIN_CORE_SKILLS) as [Exclude<JobDomain, 'general'>, string[]][]) {
        if (skillList.includes(canonical) && !domainSkillHits[domain].includes(canonical)) {
          domainSkillHits[domain].push(canonical);
        }
      }
    }
  }

  const supporting: string[] = [];
  for (const sup of SUPPORTING_SKILLS) {
    if (hasPhrase(lowerFull, sup)) supporting.push(sup);
  }

  // 3. Clean Primary Role & Classify Title Domain
  const cleanedRole =
    effectivePrimaryRole
      .replace(/professional summary|objective|profile|summary|career objective|experience|dynamic|results-driven/gi, '')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !NOISE_WORDS.has(w.toLowerCase()))
      .slice(-3)
      .join(' ') || 'Professional';

  const roleCorpus = `${cleanedRole} ${combinedRoles.join(' ')}`.toLowerCase();
  const titleDomain = classifyTitleDomain(roleCorpus);

  // Degree-based domain hints (e.g., B.Com -> Accounting/Banking, MMS/MBA Marketing -> Marketing/Sales)
  const degreeBoosts: Partial<Record<Exclude<JobDomain, 'general'>, number>> = {};
  if (/\bb\.?\s?com\b/.test(lowerFull)) {
    degreeBoosts.accounting_audit_tax = (degreeBoosts.accounting_audit_tax || 0) + 2;
    degreeBoosts.banking_insurance_fintech = (degreeBoosts.banking_insurance_fintech || 0) + 2;
  }
  if (/\b(mms|mba)\b.*marketing|\bmarketing\b.*(mms|mba)/.test(lowerFull)) {
    degreeBoosts.digital_growth_marketing = (degreeBoosts.digital_growth_marketing || 0) + 3;
    degreeBoosts.b2b_enterprise_sales = (degreeBoosts.b2b_enterprise_sales || 0) + 2;
  }
  if (/\b(mms|mba)\b.*finance|\bfinance\b.*(mms|mba)/.test(lowerFull)) {
    degreeBoosts.corporate_finance_ib_fpna = (degreeBoosts.corporate_finance_ib_fpna || 0) + 3;
    degreeBoosts.banking_insurance_fintech = (degreeBoosts.banking_insurance_fintech || 0) + 2;
  }

  // 4. Rank Domains (Title & Objective carry heavy weight = +6)
  const rankedDomains = (Object.entries(domainSkillHits) as [Exclude<JobDomain, 'general'>, string[]][])
    .map(([domain, skills]) => ({
      domain,
      count: skills.length * 2 + (titleDomain === domain ? 6 : 0) + (degreeBoosts[domain] || 0),
      skills,
    }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  const primaryDomain: JobDomain = rankedDomains[0]?.domain || titleDomain || 'general';
  const secondaryDomain: JobDomain | null =
    rankedDomains[1] && rankedDomains[1].count >= 3 ? rankedDomains[1].domain : null;

  const isTechDomain = ALL_TECH_DOMAINS.has(primaryDomain);

  let coreSkills = [
    ...(rankedDomains[0]?.skills || []),
    ...(rankedDomains[1]?.skills.slice(0, 4) || []),
  ];

  if (coreSkills.length < 3) {
    coreSkills = [...coreSkills, ...extractFallbackDomainKeywords(coreCvBody)];
  }

  const uniqueCore = [...new Set(coreSkills)].slice(0, 12);
  const uniqueSupporting = [...new Set(supporting)].slice(0, 8);
  const allSkills = [...uniqueCore, ...uniqueSupporting].slice(0, 15);

  // 5. Role-Family Synonyms & Clean Search Queries (up to 4 queries for rich Indian coverage)
  const matchedFamilies = ROLE_FAMILY_MAP.filter((fam) => fam.triggers.some((t) => roleCorpus.includes(t)));
  const roleSynonyms =
    matchedFamilies.length > 0
      ? [...new Set(matchedFamilies.flatMap((f) => f.synonyms))]
      : cleanedRole
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length > 3 && !NOISE_WORDS.has(w));

  const queryCandidates = [
    cleanedRole,
    ...matchedFamilies.flatMap((f) => f.searchAnchors),
    ...combinedRoles,
    ...uniqueCore.slice(0, 2),
  ];
  const searchQueries = [...new Set(queryCandidates.map((q) => q.trim()).filter((q) => q.length >= 3))].slice(0, 4);

  return {
    primaryRole: effectivePrimaryRole,
    cleanRole: cleanedRole,
    secondaryRoles: combinedRoles.filter((r) => r.toLowerCase() !== effectivePrimaryRole.toLowerCase()).slice(0, 3),
    domain: primaryDomain,
    secondaryDomain,
    coreSkills: uniqueCore,
    supportingSkills: uniqueSupporting,
    allSkills,
    totalExperienceYears,
    seniority,
    roleSynonyms,
    searchQueries: searchQueries.length > 0 ? searchQueries : ['Executive'],
    isTechDomain,
  };
}

function evaluateExperiencePenalty(
  jobTitle: string,
  jobDescription: string,
  candidateYears: number
): { delta: number; matched: boolean } {
  const titleLower = jobTitle.toLowerCase();
  const fullLower = `${titleLower} ${jobDescription.toLowerCase()}`;

  const isSeniorTitle = /\b(director|vp|vice president|head of|principal|staff|architect|senior manager|cfo|cto|cmo|coo|ciso)\b/.test(titleLower);
  const isInternTitle = /\b(intern|internship|trainee|apprentice)\b/.test(titleLower);

  if (candidateYears <= 1 && isSeniorTitle) return { delta: -35, matched: false };
  if (candidateYears >= 4 && isInternTitle) return { delta: -30, matched: false };

  const expMatch = fullLower.match(/(\d+)\s*(?:\+|to|-|–)?\s*(\d+)?\s*years?/i);
  if (expMatch) {
    const minReq = parseInt(expMatch[1], 10);
    if (minReq >= 5 && candidateYears <= 1) return { delta: -30, matched: false };
    if (minReq >= 8 && candidateYears <= 3) return { delta: -25, matched: false };
    if (candidateYears >= minReq) return { delta: 15, matched: true };
    if (candidateYears >= minReq - 1) return { delta: 8, matched: true };
    return { delta: -12, matched: false };
  }

  return { delta: 10, matched: true };
}

export function evaluateJobRelevance(
  jobTitle: string,
  jobDescription: string,
  candidate: CandidateMatchProfile
): JobEvaluationResult {
  const titleLower = (jobTitle || '').toLowerCase();
  const fullText = `${jobTitle} ${jobDescription}`.toLowerCase();

  // ==================== GATE 1: HARD TECH vs NON-TECH FIREWALL + 24-DOMAIN ISOLATION ====================
  const jobTitleDomain = classifyTitleDomain(titleLower);

  // Block ALL Software/Cloud/QA/Security engineering jobs for non-tech candidates
  if (!candidate.isTechDomain && jobTitleDomain && TECH_ENGINEERING_DOMAINS.has(jobTitleDomain)) {
    return {
      isRelevant: false,
      isBroaderMatch: false,
      score: 0,
      reason: 'Tech engineering role blocked for non-tech profile',
      matchedSkills: [],
    };
  }

  if (candidate.domain !== 'general' && jobTitleDomain !== null) {
    const isExactDomain = jobTitleDomain === candidate.domain || jobTitleDomain === candidate.secondaryDomain;
    const isAdjacentDomain = DOMAIN_ADJACENCY[candidate.domain]?.includes(jobTitleDomain) ?? false;

    if (!isExactDomain && !isAdjacentDomain) {
      return {
        isRelevant: false,
        isBroaderMatch: false,
        score: 0,
        reason: 'Domain mismatch',
        matchedSkills: [],
      };
    }
  }

  // ==================== GATE 2: ROLE-FAMILY & TITLE ALIGNMENT (0-40 PTS) ====================
  let roleScore = 0;
  let matchedTitleTerm = '';

  for (const syn of candidate.roleSynonyms) {
    if (hasPhrase(titleLower, syn)) {
      matchedTitleTerm = syn;
      roleScore = Math.max(roleScore, syn.includes(' ') ? 38 : 30);
    }
  }

  if (roleScore === 0) {
    const genericTitleSuffixes = new Set([
      'engineer', 'developer', 'executive', 'manager', 'specialist', 'analyst',
      'associate', 'officer', 'consultant', 'coordinator', 'lead', 'director', 'head',
    ]);
    const cleanWords = candidate.cleanRole
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3 && !NOISE_WORDS.has(w) && !genericTitleSuffixes.has(w));
    const hits = cleanWords.filter((w) => hasPhrase(titleLower, w));
    if (hits.length >= 2) {
      roleScore = 32;
      matchedTitleTerm = hits.join(' ');
    } else if (hits.length === 1) {
      roleScore = 24;
      matchedTitleTerm = hits[0];
    } else if (jobTitleDomain && jobTitleDomain === candidate.domain) {
      roleScore = 18;
    }
  }

  // ==================== GATE 3: TIERED SKILL MATCHING (0-45 PTS) ====================
  const matchedCore: string[] = [];
  const matchedSupporting: string[] = [];

  for (const skill of candidate.coreSkills) {
    if (hasPhrase(fullText, skill)) {
      matchedCore.push(skill);
    }
  }

  for (const skill of candidate.supportingSkills) {
    if (hasPhrase(fullText, skill)) {
      matchedSupporting.push(skill);
    }
  }

  const coreScore = Math.min(matchedCore.length * 14, 38);
  const supScore = Math.min(matchedSupporting.length * 4, 8);
  const skillScore = Math.min(coreScore + supScore, 45);

  // ==================== GATE 4: EXPERIENCE & SENIORITY FIT ====================
  const expEval = evaluateExperiencePenalty(jobTitle, jobDescription, candidate.totalExperienceYears);

  const rawScore = roleScore + skillScore + expEval.delta;
  const finalScore = Math.max(0, Math.min(100, Math.round(rawScore)));
  const combinedMatchedSkills = [...matchedCore, ...matchedSupporting].slice(0, 5);

  // ==================== GATE 5: STRICT RELEVANCE CUTOFFS ====================
  const hasStrongSignal = (matchedCore.length >= 1 && roleScore >= 18) || roleScore >= 28 || matchedCore.length >= 2;
  const isRelevant = finalScore >= 52 && hasStrongSignal && expEval.delta >= 0;
  const isBroaderMatch =
    !isRelevant &&
    finalScore >= 36 &&
    (matchedCore.length >= 1 || roleScore >= 18) &&
    expEval.delta >= 0;

  let reason = `Aligns with your ${candidate.cleanRole} profile.`;
  if (matchedCore.length >= 2 && matchedTitleTerm) {
    reason = `Strong role & skill match: Title matches "${matchedTitleTerm}" + ${matchedCore.slice(0, 2).join(' & ')}.`;
  } else if (matchedCore.length >= 2) {
    reason = `Direct skill alignment: Requires ${matchedCore.slice(0, 3).join(', ')}, which are on your CV.`;
  } else if (matchedCore.length === 1 && roleScore >= 22) {
    reason = `Role & core skill match: Aligns with your ${candidate.cleanRole} experience and ${matchedCore[0]}.`;
  } else if (roleScore >= 24) {
    reason = `Title match: Directly fits your ${candidate.cleanRole} background.`;
  }

  return {
    isRelevant,
    isBroaderMatch,
    score: finalScore,
    reason,
    matchedSkills: combinedMatchedSkills,
  };
}