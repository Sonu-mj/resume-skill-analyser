/**
 * @file server/services/skillDictionary.ts
 * Deterministic skill dictionary for normalizing skill names, categories, and aliases.
 * Preserves verbatim resume wording in evidence snippets while providing canonical taxonomy.
 */

import type { ExtractedSkill, SkillCategory } from '../../shared/types.ts';

interface SkillDefinition {
  canonicalName: string;
  category: SkillCategory;
}

export const SKILL_ALIAS_DICTIONARY: Record<string, SkillDefinition> = {
  // Programming Languages & Frameworks
  typescript: { canonicalName: 'TypeScript', category: 'technical' },
  ts: { canonicalName: 'TypeScript', category: 'technical' },
  javascript: { canonicalName: 'JavaScript', category: 'technical' },
  js: { canonicalName: 'JavaScript', category: 'technical' },
  es6: { canonicalName: 'JavaScript (ES6+)', category: 'technical' },
  python: { canonicalName: 'Python', category: 'technical' },
  python3: { canonicalName: 'Python', category: 'technical' },
  py: { canonicalName: 'Python', category: 'technical' },
  golang: { canonicalName: 'Go', category: 'technical' },
  go: { canonicalName: 'Go', category: 'technical' },
  rust: { canonicalName: 'Rust', category: 'technical' },
  java: { canonicalName: 'Java', category: 'technical' },
  csharp: { canonicalName: 'C#', category: 'technical' },
  'c#': { canonicalName: 'C#', category: 'technical' },
  cpp: { canonicalName: 'C++', category: 'technical' },
  'c++': { canonicalName: 'C++', category: 'technical' },
  ruby: { canonicalName: 'Ruby', category: 'technical' },
  php: { canonicalName: 'PHP', category: 'technical' },
  swift: { canonicalName: 'Swift', category: 'technical' },
  kotlin: { canonicalName: 'Kotlin', category: 'technical' },

  // Frontend Libraries & Frameworks
  react: { canonicalName: 'React', category: 'technical' },
  reactjs: { canonicalName: 'React', category: 'technical' },
  'react.js': { canonicalName: 'React', category: 'technical' },
  'next.js': { canonicalName: 'Next.js', category: 'technical' },
  nextjs: { canonicalName: 'Next.js', category: 'technical' },
  vue: { canonicalName: 'Vue.js', category: 'technical' },
  vuejs: { canonicalName: 'Vue.js', category: 'technical' },
  'vue.js': { canonicalName: 'Vue.js', category: 'technical' },
  angular: { canonicalName: 'Angular', category: 'technical' },
  angularjs: { canonicalName: 'Angular', category: 'technical' },
  svelte: { canonicalName: 'Svelte', category: 'technical' },
  tailwind: { canonicalName: 'Tailwind CSS', category: 'technical' },
  tailwindcss: { canonicalName: 'Tailwind CSS', category: 'technical' },
  html5: { canonicalName: 'HTML5', category: 'technical' },
  html: { canonicalName: 'HTML5', category: 'technical' },
  css3: { canonicalName: 'CSS3', category: 'technical' },
  css: { canonicalName: 'CSS3', category: 'technical' },

  // Backend & Runtime
  node: { canonicalName: 'Node.js', category: 'technical' },
  nodejs: { canonicalName: 'Node.js', category: 'technical' },
  'node.js': { canonicalName: 'Node.js', category: 'technical' },
  express: { canonicalName: 'Express', category: 'technical' },
  expressjs: { canonicalName: 'Express', category: 'technical' },
  'express.js': { canonicalName: 'Express', category: 'technical' },
  fastapi: { canonicalName: 'FastAPI', category: 'technical' },
  django: { canonicalName: 'Django', category: 'technical' },
  flask: { canonicalName: 'Flask', category: 'technical' },
  spring: { canonicalName: 'Spring Boot', category: 'technical' },
  'spring boot': { canonicalName: 'Spring Boot', category: 'technical' },
  graphql: { canonicalName: 'GraphQL', category: 'technical' },
  rest: { canonicalName: 'RESTful APIs', category: 'technical' },
  'rest api': { canonicalName: 'RESTful APIs', category: 'technical' },
  'restful apis': { canonicalName: 'RESTful APIs', category: 'technical' },
  grpc: { canonicalName: 'gRPC', category: 'technical' },

  // Databases & Storage
  postgres: { canonicalName: 'PostgreSQL', category: 'technical' },
  postgresql: { canonicalName: 'PostgreSQL', category: 'technical' },
  mysql: { canonicalName: 'MySQL', category: 'technical' },
  mongodb: { canonicalName: 'MongoDB', category: 'technical' },
  mongo: { canonicalName: 'MongoDB', category: 'technical' },
  redis: { canonicalName: 'Redis', category: 'technical' },
  dynamodb: { canonicalName: 'Amazon DynamoDB', category: 'technical' },
  cassandra: { canonicalName: 'Apache Cassandra', category: 'technical' },
  elasticsearch: { canonicalName: 'Elasticsearch', category: 'technical' },
  sqlite: { canonicalName: 'SQLite', category: 'technical' },

  // DevOps & Cloud Infrastructure Tools
  docker: { canonicalName: 'Docker', category: 'tool' },
  k8s: { canonicalName: 'Kubernetes', category: 'tool' },
  kubernetes: { canonicalName: 'Kubernetes', category: 'tool' },
  terraform: { canonicalName: 'Terraform', category: 'tool' },
  aws: { canonicalName: 'AWS', category: 'tool' },
  'amazon web services': { canonicalName: 'AWS', category: 'tool' },
  gcp: { canonicalName: 'Google Cloud Platform', category: 'tool' },
  'google cloud': { canonicalName: 'Google Cloud Platform', category: 'tool' },
  'google cloud platform': { canonicalName: 'Google Cloud Platform', category: 'tool' },
  azure: { canonicalName: 'Microsoft Azure', category: 'tool' },
  'microsoft azure': { canonicalName: 'Microsoft Azure', category: 'tool' },
  git: { canonicalName: 'Git', category: 'tool' },
  github: { canonicalName: 'GitHub', category: 'tool' },
  gitlab: { canonicalName: 'GitLab', category: 'tool' },
  'ci/cd': { canonicalName: 'CI/CD Pipelines', category: 'tool' },
  cicd: { canonicalName: 'CI/CD Pipelines', category: 'tool' },
  jenkins: { canonicalName: 'Jenkins', category: 'tool' },
  linux: { canonicalName: 'Linux', category: 'tool' },

  // Domains & Architecture
  microservices: { canonicalName: 'Microservices Architecture', category: 'domain' },
  'distributed systems': { canonicalName: 'Distributed Systems', category: 'domain' },
  'system design': { canonicalName: 'System Architecture & Design', category: 'domain' },
  agile: { canonicalName: 'Agile Methodologies', category: 'domain' },
  scrum: { canonicalName: 'Scrum / Sprint Planning', category: 'domain' },
  devops: { canonicalName: 'DevOps Practices', category: 'domain' },
  'machine learning': { canonicalName: 'Machine Learning', category: 'domain' },
  ml: { canonicalName: 'Machine Learning', category: 'domain' },
  ai: { canonicalName: 'Artificial Intelligence', category: 'domain' },

  // Data & Analytics
  sql: { canonicalName: 'SQL', category: 'technical' },
  excel: { canonicalName: 'Excel', category: 'tool' },
  'power bi': { canonicalName: 'Power BI', category: 'tool' },
  powerbi: { canonicalName: 'Power BI', category: 'tool' },
  tableau: { canonicalName: 'Tableau', category: 'tool' },
  looker: { canonicalName: 'Looker', category: 'tool' },
  pandas: { canonicalName: 'Pandas', category: 'technical' },
  numpy: { canonicalName: 'NumPy', category: 'technical' },
  'scikit-learn': { canonicalName: 'scikit-learn', category: 'technical' },
  sklearn: { canonicalName: 'scikit-learn', category: 'technical' },
  matplotlib: { canonicalName: 'Matplotlib', category: 'technical' },
  seaborn: { canonicalName: 'Seaborn', category: 'technical' },
  statistics: { canonicalName: 'Statistics', category: 'domain' },
  'data analysis': { canonicalName: 'Data Analysis', category: 'domain' },
  'data analytics': { canonicalName: 'Data Analytics', category: 'domain' },
  'data visualization': { canonicalName: 'Data Visualization', category: 'domain' },
  'data visualisation': { canonicalName: 'Data Visualization', category: 'domain' },
  'data engineering': { canonicalName: 'Data Engineering', category: 'domain' },
  'deep learning': { canonicalName: 'Deep Learning', category: 'domain' },
  etl: { canonicalName: 'ETL', category: 'domain' },
  'apache spark': { canonicalName: 'Apache Spark', category: 'tool' },
  airflow: { canonicalName: 'Airflow', category: 'tool' },
  dbt: { canonicalName: 'dbt', category: 'tool' },
  snowflake: { canonicalName: 'Snowflake', category: 'tool' },
  tensorflow: { canonicalName: 'TensorFlow', category: 'technical' },
  pytorch: { canonicalName: 'PyTorch', category: 'technical' },

  // Soft Skills & Leadership
  leadership: { canonicalName: 'Technical Leadership', category: 'soft' },
  'team leadership': { canonicalName: 'Technical Leadership', category: 'soft' },
  mentorship: { canonicalName: 'Mentoring & Coaching', category: 'soft' },
  mentoring: { canonicalName: 'Mentoring & Coaching', category: 'soft' },
  communication: { canonicalName: 'Cross-functional Communication', category: 'soft' },
  collaboration: { canonicalName: 'Team Collaboration', category: 'soft' },
  'problem solving': { canonicalName: 'Complex Problem Solving', category: 'soft' },
  ownership: { canonicalName: 'Project Ownership', category: 'soft' },

  // Languages
  english: { canonicalName: 'English', category: 'language' },
  spanish: { canonicalName: 'Spanish', category: 'language' },
  french: { canonicalName: 'French', category: 'language' },
  mandarin: { canonicalName: 'Mandarin Chinese', category: 'language' },
  german: { canonicalName: 'German', category: 'language' },
};

/**
 * Normalizes a raw skill using deterministic dictionary lookup while preserving
 * verbatim context and setting the isExplicit flag.
 */
export function normalizeSkill(raw: ExtractedSkill): ExtractedSkill {
  const normalizedKey = raw.name.toLowerCase().trim().replace(/[-_.]+/g, (m) => (m === '.' ? '.' : ' '));
  const directMatch = SKILL_ALIAS_DICTIONARY[raw.name.toLowerCase().trim()] || SKILL_ALIAS_DICTIONARY[normalizedKey];

  if (directMatch) {
    return {
      name: directMatch.canonicalName,
      category: directMatch.category,
      proficiency: raw.proficiency || 'intermediate',
      yearsOfExperience: raw.yearsOfExperience,
      evidenceSnippet: raw.evidenceSnippet || `Cited as ${raw.name} in resume`,
      isExplicit: raw.isExplicit !== undefined ? raw.isExplicit : true,
    };
  }

  // If no dictionary alias matches, sanitize original name and preserve categorization
  const cleanName = raw.name.trim();
  const validCategory: SkillCategory = ['technical', 'soft', 'domain', 'tool', 'language'].includes(raw.category)
    ? raw.category
    : 'technical';

  return {
    name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
    category: validCategory,
    proficiency: raw.proficiency || 'intermediate',
    yearsOfExperience: raw.yearsOfExperience,
    evidenceSnippet: raw.evidenceSnippet,
    isExplicit: raw.isExplicit !== undefined ? raw.isExplicit : true,
  };
}

/**
 * Normalizes and deduplicates an array of extracted skills.
 */
export function normalizeSkillsList(skills: ExtractedSkill[]): ExtractedSkill[] {
  const seen = new Set<string>();
  const normalized: ExtractedSkill[] = [];

  for (const s of skills) {
    if (!s || !s.name || s.name.trim().length === 0) continue;
    const norm = normalizeSkill(s);
    const key = norm.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(norm);
    }
  }

  return normalized;
}
