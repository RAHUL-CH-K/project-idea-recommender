import { EXPANDED_PROJECTS } from './expandedProjects.ts';
import type {
  AcademicYear,
  ActivityItem,
  DifficultyLevel,
  ProjectDomain,
  ProjectIdea,
  StudentProfile,
  TeammateProfile,
} from '../types/index.ts';

export const ACADEMIC_YEARS: AcademicYear[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
];

export const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  'Beginner',
  'Beginner to Intermediate',
  'Intermediate',
  'Advanced',
  'Expert',
];

export const PROJECT_DOMAINS: ProjectDomain[] = [
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Generative AI',
  'AI Agents',
  'Natural Language Processing',
  'Computer Vision',
  'Data Science',
  'Data Analytics',
  'Web Development',
  'Full Stack Development',
  'Backend Development',
  'Frontend Development',
  'Mobile App Development',
  'Android Development',
  'Cybersecurity',
  'Cloud Computing',
  'DevOps',
  'Internet of Things',
  'Blockchain',
  'FinTech',
  'HealthTech',
  'EdTech',
  'Smart Campus',
  'Environmental Technology',
  'Robotics',
  'Automation',
  'Game Development',
  'AR/VR',
  'Social Impact Technology',
];

export const SUGGESTED_SKILLS: string[] = [
  'Python',
  'TypeScript',
  'React',
  'FastAPI',
  'PostgreSQL',
  'PyTorch',
  'Scikit-learn',
  'Tailwind CSS',
  'Docker',
  'Git',
  'SQL',
  'Node.js',
  'ESP32',
  'MQTT',
  'TensorFlow Lite',
  'Pandas',
  'GraphQL',
  'Linux',
];

export const SUGGESTED_INTERESTS: string[] = [
  'Applied Machine Learning',
  'Academic Tools',
  'Healthcare AI',
  'Developer Tooling',
  'Campus Accessibility',
  'AppSec & Static Analysis',
  'Smart Agriculture',
  'Data Visualization',
  'Edge Computing',
  'Open Science',
];

export const HERO_STUDIO_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 960 640'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230B1221'/%3E%3Cstop offset='55%25' stop-color='%2311192B'/%3E%3Cstop offset='100%25' stop-color='%2317203A'/%3E%3C/linearGradient%3E%3ClinearGradient id='glow' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%233B82F6' stop-opacity='0.28'/%3E%3Cstop offset='100%25' stop-color='%236366F1' stop-opacity='0.06'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='960' height='640' fill='url(%23bg)'/%3E%3Cg stroke='%231E2B45' stroke-width='1'%3E%3Cpath d='M0 120H960M0 240H960M0 360H960M0 480H960'/%3E%3Cpath d='M160 0V640M320 0V640M480 0V640M640 0V640M800 0V640'/%3E%3C/g%3E%3Ccircle cx='660' cy='210' r='220' fill='url(%23glow)'/%3E%3Cg fill='none' stroke='%233B82F6' stroke-opacity='0.45' stroke-width='2'%3E%3Cline x1='220' y1='210' x2='440' y2='150'/%3E%3Cline x1='440' y1='150' x2='650' y2='220'/%3E%3Cline x1='440' y1='150' x2='490' y2='330'/%3E%3Cline x1='220' y1='210' x2='310' y2='360'/%3E%3Cline x1='310' y1='360' x2='490' y2='330'/%3E%3Cline x1='490' y1='330' x2='710' y2='370'/%3E%3Cline x1='650' y1='220' x2='710' y2='370'/%3E%3C/g%3E%3Cg%3E%3Ccircle cx='220' cy='210' r='10' fill='%233B82F6'/%3E%3Ccircle cx='440' cy='150' r='14' fill='%2360A5FA'/%3E%3Ccircle cx='650' cy='220' r='11' fill='%23818CF8'/%3E%3Ccircle cx='310' cy='360' r='9' fill='%2334D399'/%3E%3Ccircle cx='490' cy='330' r='13' fill='%233B82F6'/%3E%3Ccircle cx='710' cy='370' r='10' fill='%236366F1'/%3E%3C/g%3E%3Crect x='96' y='96' width='260' height='120' rx='10' fill='%230B1221' fill-opacity='0.88' stroke='%232C3E61'/%3E%3Crect x='118' y='122' width='110' height='10' rx='5' fill='%2360A5FA' fill-opacity='0.75'/%3E%3Crect x='118' y='146' width='200' height='8' rx='4' fill='%23334155'/%3E%3Crect x='118' y='166' width='168' height='8' rx='4' fill='%23334155'/%3E%3Crect x='118' y='188' width='84' height='10' rx='5' fill='%2334D399' fill-opacity='0.75'/%3E%3Crect x='570' y='300' width='290' height='142' rx='10' fill='%230B1221' fill-opacity='0.9' stroke='%232C3E61'/%3E%3Crect x='594' y='326' width='140' height='10' rx='5' fill='%23818CF8' fill-opacity='0.8'/%3E%3Crect x='594' y='352' width='225' height='8' rx='4' fill='%23334155'/%3E%3Crect x='594' y='372' width='196' height='8' rx='4' fill='%23334155'/%3E%3Crect x='594' y='398' width='96' height='20' rx='6' fill='%232563EB' fill-opacity='0.85'/%3E%3C/svg%3E";

export const SKILL_STUDY_GUIDES: Record<
  string,
  { studyFocus: string; estimatedPrepHours: number }
> = {
  Python: {
    studyFocus:
      'Focus on virtual environments, type hints, dataclasses, and clean modular package structure.',
    estimatedPrepHours: 8,
  },
  TypeScript: {
    studyFocus:
      'Practice strict interfaces, discriminated unions, generics, and async API response typing.',
    estimatedPrepHours: 10,
  },
  React: {
    studyFocus:
      'Review component composition, custom hooks, controlled forms, and predictable state updates.',
    estimatedPrepHours: 12,
  },
  FastAPI: {
    studyFocus:
      'Build REST endpoints with Pydantic v2 validation, dependency injection, and OpenAPI docs.',
    estimatedPrepHours: 9,
  },
  PostgreSQL: {
    studyFocus:
      'Learn relational schema normalization, foreign-key indexing, and pgvector similarity queries.',
    estimatedPrepHours: 10,
  },
  PyTorch: {
    studyFocus:
      'Implement custom Dataset/DataLoader pipelines, training loops, and model evaluation metrics.',
    estimatedPrepHours: 16,
  },
  'Scikit-learn': {
    studyFocus:
      'Practice TF-IDF vectorization, cosine similarity, train/test pipelines, and cross-validation.',
    estimatedPrepHours: 8,
  },
  'Tailwind CSS': {
    studyFocus:
      'Build responsive grid layouts, accessible focus states, and consistent spacing scales.',
    estimatedPrepHours: 6,
  },
  Docker: {
    studyFocus:
      'Write multi-stage Dockerfiles and compose local API + database development containers.',
    estimatedPrepHours: 9,
  },
  SQL: {
    studyFocus:
      'Master joins, CTEs, aggregate window functions, and parameterized queries.',
    estimatedPrepHours: 7,
  },
  NetworkX: {
    studyFocus:
      'Construct directed prerequisite graphs, detect cycles, and compute centrality scores.',
    estimatedPrepHours: 7,
  },
  'Vector Embeddings': {
    studyFocus:
      'Generate dense text embeddings, normalize vectors, and evaluate cosine similarity thresholds.',
    estimatedPrepHours: 10,
  },
  ESP32: {
    studyFocus:
      'Configure GPIO sensor polling, deep-sleep power budgets, and Wi-Fi TLS publishing.',
    estimatedPrepHours: 14,
  },
  MQTT: {
    studyFocus:
      'Design topic hierarchies, QoS levels, and reliable broker-to-backend telemetry ingestion.',
    estimatedPrepHours: 8,
  },
  'TensorFlow Lite': {
    studyFocus:
      'Quantize compact neural models to int8 and benchmark inference latency on edge hardware.',
    estimatedPrepHours: 14,
  },
  'AST Parsing': {
    studyFocus:
      'Traverse syntax trees with Python ast or Tree-sitter to flag unsafe patterns deterministically.',
    estimatedPrepHours: 12,
  },
  Pandas: {
    studyFocus:
      'Clean tabular datasets, handle missing timestamps, and run grouped feature aggregations.',
    estimatedPrepHours: 8,
  },
  'React Native': {
    studyFocus:
      'Implement offline-first local storage queues, navigation stacks, and background sync.',
    estimatedPrepHours: 14,
  },
};

const BASE_SEED_PROJECTS: ProjectIdea[] = [
  {
    id: 'proj-concept-graph',
    title: 'Adaptive Lecture Note & Concept Graph Synthesizer',
    domain: 'AI/ML',
    difficulty: 'Intermediate',
    estimatedWeeks: 10,
    teamSize: 'Team of 2–3',
    summary:
      'Transform messy lecture slides and textbook excerpts into an interactive prerequisite knowledge graph with spaced-repetition gap detection.',
    problemStatement:
      'Undergraduate students accumulate disconnected PDFs and slides across courses, making it difficult to identify which foundational concepts block comprehension of advanced topics.',
    proposedSolution:
      'Ingest course PDFs via a FastAPI pipeline, extract key concepts with Gemini embeddings, build a directed prerequisite DAG in NetworkX/PostgreSQL, and surface interactive study paths in React.',
    uniqueSolution:
      'Links each concept node directly to timestamped slide citations and highlights prerequisite gaps before exams rather than producing generic flat summaries.',
    requiredSkills: ['Python', 'FastAPI', 'React', 'Vector Embeddings', 'NetworkX'],
    technologies: ['Python', 'FastAPI', 'Gemini API', 'PostgreSQL', 'React', 'TypeScript'],
    academicFit: 'Ideal for 3rd/4th year NLP, EdTech, or Applied AI semester capstones.',
    roadmap: [
      {
        id: 'cg-p1',
        phase: 'Phase 01',
        title: 'Document Ingestion & Concept Extraction',
        durationWeeks: 2,
        objectives: [
          'Parse syllabus and lecture PDFs into clean section chunks with page metadata',
          'Define normalized concept schema in PostgreSQL',
        ],
        deliverables: [
          'Working PDF chunking CLI & API endpoint',
          'Sample dataset of 3 annotated university courses',
        ],
      },
      {
        id: 'cg-p2',
        phase: 'Phase 02',
        title: 'Embedding Similarity & Prerequisite DAG',
        durationWeeks: 3,
        objectives: [
          'Generate concept embeddings and compute semantic cosine similarity edges',
          'Enforce acyclic prerequisite ordering with NetworkX',
        ],
        deliverables: [
          'Graph builder module with cycle resolution',
          'Precision/recall evaluation against manual syllabus ordering',
        ],
      },
      {
        id: 'cg-p3',
        phase: 'Phase 03',
        title: 'Interactive Graph Workspace & Quiz Gap Check',
        durationWeeks: 3,
        objectives: [
          'Render interactive concept neighborhood view in React + TypeScript',
          'Highlight weak prerequisite nodes from quick diagnostic quizzes',
        ],
        deliverables: [
          'Interactive frontend concept explorer',
          'Student mastery tracking API',
        ],
      },
      {
        id: 'cg-p4',
        phase: 'Phase 04',
        title: 'Benchmarking & Capstone Defense',
        durationWeeks: 2,
        objectives: [
          'Run peer usability testing with 10+ students',
          'Document architecture, ablation metrics, and limitations',
        ],
        deliverables: [
          'Evaluation report & latency benchmarks',
          'Final presentation deck and deployment guide',
        ],
      },
    ],
  },
  {
    id: 'proj-explainable-triage',
    title: 'Explainable Chest Radiograph Triage Assistant',
    domain: 'AI/ML',
    difficulty: 'Advanced',
    estimatedWeeks: 12,
    teamSize: 'Team of 3',
    summary:
      'Prioritize medical imaging review queues using calibrated confidence scores and Grad-CAM visual saliency overlays.',
    problemStatement:
      'High-volume clinics face backlogs in reviewing routine chest X-rays while black-box classifiers lack visual accountability for clinicians.',
    proposedSolution:
      'Train a calibrated PyTorch vision backbone on public de-identified datasets and expose Grad-CAM heatmaps alongside uncertainty intervals in a FastAPI + React review console.',
    uniqueSolution:
      'Combines out-of-distribution abstention thresholds with side-by-side anatomical attention maps so uncertain scans are flagged for immediate human review.',
    requiredSkills: ['Python', 'PyTorch', 'FastAPI', 'React', 'Docker'],
    technologies: ['PyTorch', 'FastAPI', 'OpenCV', 'React', 'Docker'],
    academicFit: 'Strong fit for senior Computer Vision or Healthcare AI research capstones.',
    roadmap: [
      {
        id: 'xt-p1',
        phase: 'Phase 01',
        title: 'Dataset Curation & Baseline Classifier',
        durationWeeks: 3,
        objectives: [
          'Prepare stratified splits from public NIH/CheXpert subsets',
          'Establish AUROC baseline with DenseNet/ResNet',
        ],
        deliverables: [
          'Reproducible preprocessing pipeline',
          'Baseline validation metrics notebook',
        ],
      },
      {
        id: 'xt-p2',
        phase: 'Phase 02',
        title: 'Confidence Calibration & Grad-CAM',
        durationWeeks: 3,
        objectives: [
          'Apply temperature scaling to calibrate probability outputs',
          'Generate layer-wise Grad-CAM overlay tensors',
        ],
        deliverables: [
          'Calibration reliability diagrams',
          'Inference service returning heatmaps',
        ],
      },
      {
        id: 'xt-p3',
        phase: 'Phase 03',
        title: 'Clinician Triage Queue UI',
        durationWeeks: 4,
        objectives: [
          'Build queue sorting by urgency and model confidence',
          'Implement overlay opacity slider and structured feedback notes',
        ],
        deliverables: [
          'Interactive FastAPI + React triage workstation',
          'Containerized inference stack',
        ],
      },
      {
        id: 'xt-p4',
        phase: 'Phase 04',
        title: 'Robustness Audit & Final Report',
        durationWeeks: 2,
        objectives: [
          'Evaluate subgroup fairness and failure modes',
          'Finalize ethical & clinical disclaimer documentation',
        ],
        deliverables: [
          'Model card and robustness audit',
          'Capstone defense demo',
        ],
      },
    ],
  },
  {
    id: 'proj-campus-routing',
    title: 'Accessible Campus Wayfinding & Indoor Routing Engine',
    domain: 'Web Development',
    difficulty: 'Intermediate',
    estimatedWeeks: 9,
    teamSize: 'Team of 2–3',
    summary:
      'Compute step-free, elevator-aware walking routes across university buildings with live construction/outage overrides.',
    problemStatement:
      'Standard map apps ignore indoor hallways, ramps, elevator outages, and steep stairs that directly impact students with mobility needs.',
    proposedSolution:
      'Model campus walkways and building floor transitions as weighted multi-modal graphs in PostgreSQL/PostGIS and serve accessible turn-by-turn routes via a responsive React web app.',
    uniqueSolution:
      'Supports instant obstacle reporting (broken elevator or blocked ramp) that dynamically re-weights graph edges for all active commuters.',
    requiredSkills: ['TypeScript', 'React', 'PostgreSQL', 'Tailwind CSS', 'FastAPI'],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'PostgreSQL'],
    academicFit: 'High-impact Software Engineering or Web Systems project with tangible campus value.',
    roadmap: [
      {
        id: 'cr-p1',
        phase: 'Phase 01',
        title: 'Campus Accessibility Graph Modeling',
        durationWeeks: 2,
        objectives: [
          'Digitize building entrances, ramps, and elevator nodes',
          'Design edge-weight schema for slope and surface type',
        ],
        deliverables: [
          'Graph seed dataset for 5+ campus buildings',
          'PostgreSQL schema migration',
        ],
      },
      {
        id: 'cr-p2',
        phase: 'Phase 02',
        title: 'Constraint-Aware Shortest Path API',
        durationWeeks: 3,
        objectives: [
          'Implement A*/Dijkstra routing with step-free constraints',
          'Add live barrier override endpoints',
        ],
        deliverables: [
          'FastAPI routing service with unit tests',
          'Route comparison benchmarks',
        ],
      },
      {
        id: 'cr-p3',
        phase: 'Phase 03',
        title: 'Responsive Web Map & Report UI',
        durationWeeks: 2,
        objectives: [
          'Build accessible keyboard-navigable route selector',
          'Add barrier reporting modal and moderation queue',
        ],
        deliverables: [
          'WCAG-checked React frontend',
          'End-to-end route preview demo',
        ],
      },
      {
        id: 'cr-p4',
        phase: 'Phase 04',
        title: 'Accessibility Audit & Pilot Testing',
        durationWeeks: 2,
        objectives: [
          'Verify screen-reader compatibility and mobile usability',
          'Conduct field walk-through accuracy check',
        ],
        deliverables: [
          'Accessibility audit report',
          'Final project documentation',
        ],
      },
    ],
  },
  {
    id: 'proj-lab-notebook',
    title: 'Collaborative Electronic Lab Notebook & Reproducibility Hub',
    domain: 'Web Development',
    difficulty: 'Intermediate',
    estimatedWeeks: 10,
    teamSize: 'Team of 2–4',
    summary:
      'Versioned experiment logging platform linking lab protocols, dataset hashes, and code commits for undergraduate research groups.',
    problemStatement:
      'Student research labs lose experiment context across scattered spreadsheets, Slack threads, and unversioned local scripts.',
    proposedSolution:
      'Provide structured experiment templates, SHA-256 dataset fingerprinting, GitHub commit linking, and role-based advisor sign-off in a full-stack web workspace.',
    uniqueSolution:
      'Auto-generates reproducibility checklists before final lab report submission by verifying every figure traces back to a pinned dataset hash and commit.',
    requiredSkills: ['React', 'TypeScript', 'PostgreSQL', 'Python', 'Docker'],
    technologies: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Docker'],
    academicFit: 'Ideal for Software Engineering II or Database Systems semester deliverables.',
    roadmap: [
      {
        id: 'ln-p1',
        phase: 'Phase 01',
        title: 'Schema & Experiment Entry Editor',
        durationWeeks: 3,
        objectives: [
          'Model protocols, runs, artifacts, and advisor reviews',
          'Build structured markdown + parameter form editor',
        ],
        deliverables: [
          'Normalized PostgreSQL schema',
          'Experiment creation flow',
        ],
      },
      {
        id: 'ln-p2',
        phase: 'Phase 02',
        title: 'Artifact Hashing & Git Commit Linking',
        durationWeeks: 3,
        objectives: [
          'Compute client/server file checksums on upload',
          'Attach repository commit metadata to each run',
        ],
        deliverables: [
          'Provenance verification service',
          'Run diff comparison view',
        ],
      },
      {
        id: 'ln-p3',
        phase: 'Phase 03',
        title: 'Advisor Sign-Off & Export',
        durationWeeks: 2,
        objectives: [
          'Add review comments and approval status workflow',
          'Export reproducibility bundle manifest',
        ],
        deliverables: [
          'Role-based workspace dashboard',
          'JSON/PDF experiment summary export',
        ],
      },
      {
        id: 'ln-p4',
        phase: 'Phase 04',
        title: 'Integration Testing & Handover',
        durationWeeks: 2,
        objectives: [
          'Run multi-user concurrency and permission tests',
          'Prepare lab onboarding guide',
        ],
        deliverables: [
          'Automated test suite',
          'Deployment & user manual',
        ],
      },
    ],
  },
  {
    id: 'proj-ast-scanner',
    title: 'AST-Driven Static Security & Secret Hygiene Scanner',
    domain: 'Cybersecurity',
    difficulty: 'Intermediate',
    estimatedWeeks: 8,
    teamSize: 'Team of 2',
    summary:
      'Detect hardcoded secrets, SQL injection sinks, and unsafe deserialization in student repositories using deterministic AST rules.',
    problemStatement:
      'Student teams frequently commit API keys, unsanitized SQL f-strings, and insecure subprocess calls right before project demos.',
    proposedSolution:
      'Combine Python AST / Tree-sitter taint rules with entropy checks and Gemini-assisted remediation explanations inside a GitHub-friendly CLI and web dashboard.',
    uniqueSolution:
      'Explains each vulnerability in the context of the student’s exact function call and proposes a minimal patch diff instead of noisy regex alerts.',
    requiredSkills: ['Python', 'AST Parsing', 'TypeScript', 'React', 'Git'],
    technologies: ['Python', 'Tree-sitter', 'FastAPI', 'React', 'Docker'],
    academicFit: 'Excellent fit for Application Security or Compiler/Program Analysis courses.',
    roadmap: [
      {
        id: 'as-p1',
        phase: 'Phase 01',
        title: 'Rule Engine & Secret Entropy Detector',
        durationWeeks: 2,
        objectives: [
          'Implement AST visitor for SQLi, eval, and shell=True sinks',
          'Add Shannon entropy + prefix secret scanner',
        ],
        deliverables: [
          'CLI scanner outputting SARIF JSON',
          'Benchmark suite of vulnerable snippets',
        ],
      },
      {
        id: 'as-p2',
        phase: 'Phase 02',
        title: 'False-Positive Filtering & Fix Guidance',
        durationWeeks: 2,
        objectives: [
          'Track local variable sanitization across function scopes',
          'Generate safe refactor examples',
        ],
        deliverables: [
          'Precision/recall benchmark report',
          'Remediation formatter',
        ],
      },
      {
        id: 'as-p3',
        phase: 'Phase 03',
        title: 'Audit Dashboard & Pre-Commit Hook',
        durationWeeks: 2,
        objectives: [
          'Build web triage dashboard for repository findings',
          'Package pre-commit Git hook script',
        ],
        deliverables: [
          'Interactive findings dashboard',
          'Installable pre-commit integration',
        ],
      },
      {
        id: 'as-p4',
        phase: 'Phase 04',
        title: 'Validation & Security Writeup',
        durationWeeks: 2,
        objectives: [
          'Benchmark against OWASP Python test cases',
          'Document threat model and rule coverage',
        ],
        deliverables: [
          'Evaluation benchmark table',
          'Capstone presentation',
        ],
      },
    ],
  },
  {
    id: 'proj-auth-anomaly',
    title: 'Campus SSO Login Anomaly & Phishing Triage Workbench',
    domain: 'Cybersecurity',
    difficulty: 'Advanced',
    estimatedWeeks: 11,
    teamSize: 'Team of 2–3',
    summary:
      'Detect impossible-travel logins, credential-stuffing bursts, and lookalike campus phishing domains in simulated university auth logs.',
    problemStatement:
      'University IT teams must quickly separate benign VPN/student travel logins from coordinated credential-stuffing and phishing campaigns.',
    proposedSolution:
      'Stream synthetic auth events through Isolation Forest / rule-based anomaly scoring in Python, enrich suspicious domains, and present analyst triage playbooks.',
    uniqueSolution:
      'Pairs statistical anomaly scores with deterministic SOC investigation playbooks so student analysts learn incident response reasoning.',
    requiredSkills: ['Python', 'Scikit-learn', 'SQL', 'FastAPI', 'React'],
    technologies: ['Python', 'Scikit-learn', 'PostgreSQL', 'FastAPI', 'React'],
    academicFit: 'Designed for Network Security, SOC Analytics, or Applied ML Security tracks.',
    roadmap: [
      {
        id: 'aa-p1',
        phase: 'Phase 01',
        title: 'Synthetic Auth Telemetry Generator',
        durationWeeks: 2,
        objectives: [
          'Generate realistic normal + attack login event streams',
          'Store indexed session logs in PostgreSQL',
        ],
        deliverables: [
          'Labeled synthetic auth log dataset',
          'Log ingestion pipeline',
        ],
      },
      {
        id: 'aa-p2',
        phase: 'Phase 02',
        title: 'Anomaly Scoring & Feature Pipeline',
        durationWeeks: 3,
        objectives: [
          'Extract geo-velocity, ASN, and failure-burst features',
          'Train Isolation Forest + threshold rules',
        ],
        deliverables: [
          'Detection evaluation metrics (F1 / FPR)',
          'Scoring microservice',
        ],
      },
      {
        id: 'aa-p3',
        phase: 'Phase 03',
        title: 'SOC Analyst Triage Console',
        durationWeeks: 4,
        objectives: [
          'Display alert timelines and feature contributions',
          'Add playbook checklist and alert disposition tracking',
        ],
        deliverables: [
          'Interactive React SOC dashboard',
          'Incident export report',
        ],
      },
      {
        id: 'aa-p4',
        phase: 'Phase 04',
        title: 'Adversarial Testing & Defense',
        durationWeeks: 2,
        objectives: [
          'Test evasion scenarios like low-and-slow spraying',
          'Finalize architecture & limitations report',
        ],
        deliverables: [
          'Red-team evaluation summary',
          'Final presentation',
        ],
      },
    ],
  },
  {
    id: 'proj-greenhouse-iot',
    title: 'Solar Micro-Greenhouse Telemetry & Irrigation Controller',
    domain: 'IoT',
    difficulty: 'Intermediate',
    estimatedWeeks: 10,
    teamSize: 'Team of 2–3',
    summary:
      'Low-power ESP32 environmental monitoring network automating drip irrigation based on soil moisture, VPD, and solar battery budget.',
    problemStatement:
      'Campus botanical gardens and small urban greenhouses waste water and lose seedlings when irrigation schedules ignore microclimate shifts.',
    proposedSolution:
      'Deploy ESP32 nodes publishing soil moisture, temperature, and humidity over MQTT to a FastAPI + Timescale/PostgreSQL backend with automated threshold actuation.',
    uniqueSolution:
      'Adapts sensor sampling and pump duty cycles dynamically to remaining solar battery state-of-charge to prevent brownouts.',
    requiredSkills: ['ESP32', 'MQTT', 'Python', 'PostgreSQL', 'React'],
    technologies: ['ESP32', 'MicroPython/C++', 'MQTT', 'FastAPI', 'PostgreSQL', 'React'],
    academicFit: 'Strong embedded + cloud IoT capstone for ECE and CS joint teams.',
    roadmap: [
      {
        id: 'gi-p1',
        phase: 'Phase 01',
        title: 'Sensor Node & Power Budget Prototype',
        durationWeeks: 3,
        objectives: [
          'Calibrate capacitive soil and DHT/BME280 sensors on ESP32',
          'Measure deep-sleep current draw',
        ],
        deliverables: [
          'Breadboard hardware schematic',
          'Firmware publishing JSON readings',
        ],
      },
      {
        id: 'gi-p2',
        phase: 'Phase 02',
        title: 'MQTT Broker & Time-Series Ingestion',
        durationWeeks: 2,
        objectives: [
          'Configure authenticated Mosquitto MQTT broker',
          'Persist telemetry and relay state in PostgreSQL',
        ],
        deliverables: [
          'Dockerized broker + ingestion worker',
          'Telemetry REST API',
        ],
      },
      {
        id: 'gi-p3',
        phase: 'Phase 03',
        title: 'Automation Rules & Greenhouse Dashboard',
        durationWeeks: 3,
        objectives: [
          'Implement hysteresis-safe irrigation schedule rules',
          'Build live sensor charts and manual override controls',
        ],
        deliverables: [
          'Web monitoring dashboard',
          'Automated pump safety interlocks',
        ],
      },
      {
        id: 'gi-p4',
        phase: 'Phase 04',
        title: 'Field Reliability Trial',
        durationWeeks: 2,
        objectives: [
          'Run 7-day continuous stability and dropout recovery test',
          'Document BOM and calibration curves',
        ],
        deliverables: [
          '7-day uptime & water-savings report',
          'Hardware enclosure & demo',
        ],
      },
    ],
  },
  {
    id: 'proj-tinyml-acoustics',
    title: 'TinyML Edge Acoustic Fault Detector for Lab Machinery',
    domain: 'IoT',
    difficulty: 'Advanced',
    estimatedWeeks: 12,
    teamSize: 'Team of 2–3',
    summary:
      'Run quantized audio anomaly detection directly on microcontroller hardware to spot bearing wear or belt slip in campus maker labs.',
    problemStatement:
      '3D printers, CNC mills, and HVAC fans in university maker spaces suffer costly failures because subtle acoustic anomalies go unnoticed.',
    proposedSolution:
      'Capture MFCC spectrograms, train a compact autoencoder in Python, quantize to TensorFlow Lite for Microcontrollers, and stream only anomaly alerts over MQTT.',
    uniqueSolution:
      'Processes raw audio completely on-device to preserve workshop privacy and bandwidth, transmitting only compressed health scores.',
    requiredSkills: ['Python', 'TensorFlow Lite', 'ESP32', 'MQTT', 'React'],
    technologies: ['TensorFlow Lite', 'ESP32-S3', 'Python', 'MQTT', 'FastAPI', 'React'],
    academicFit: 'Ideal for Edge AI, Embedded Systems, or Signal Processing capstones.',
    roadmap: [
      {
        id: 'ta-p1',
        phase: 'Phase 01',
        title: 'Acoustic Recording & Feature Extraction',
        durationWeeks: 3,
        objectives: [
          'Collect normal vs. simulated fault audio clips',
          'Implement fixed-point MFCC feature extraction',
        ],
        deliverables: [
          'Curated workshop acoustic dataset',
          'Spectrogram preprocessing pipeline',
        ],
      },
      {
        id: 'ta-p2',
        phase: 'Phase 02',
        title: 'Model Training & Int8 Quantization',
        durationWeeks: 3,
        objectives: [
          'Train compact autoencoder / CNN classifier',
          'Quantize to int8 TFLite and verify accuracy drop < 2%',
        ],
        deliverables: [
          'Quantized `.tflite` C array model',
          'Confusion matrix & ROC report',
        ],
      },
      {
        id: 'ta-p3',
        phase: 'Phase 03',
        title: 'On-Device Inference & Alert Stream',
        durationWeeks: 4,
        objectives: [
          'Deploy TFLite Micro inference loop on ESP32',
          'Build live machine health status dashboard',
        ],
        deliverables: [
          'Edge firmware with latency telemetry',
          'Workshop alert dashboard',
        ],
      },
      {
        id: 'ta-p4',
        phase: 'Phase 04',
        title: 'Benchmarks & Defense',
        durationWeeks: 2,
        objectives: [
          'Measure RAM, flash footprint, and inference ms',
          'Present live fault-detection demo',
        ],
        deliverables: [
          'Hardware resource benchmark table',
          'Final project thesis/slides',
        ],
      },
    ],
  },
  {
    id: 'proj-curriculum-gap',
    title: 'Curriculum-to-Industry Skill Demand Explorer',
    domain: 'Data Science',
    difficulty: 'Beginner',
    estimatedWeeks: 8,
    teamSize: 'Team of 2',
    summary:
      'Analyze university course syllabi against live engineering role requirements using TF-IDF/embedding clustering to spot curriculum gaps.',
    problemStatement:
      'Undergraduates rarely know which electives actually cover the tools requested in internships or where self-study is required.',
    proposedSolution:
      'Parse course catalogs and job skill taxonomies in Pandas/Scikit-learn, compute topic coverage similarity, and visualize elective pathways in React.',
    uniqueSolution:
      'Recommends minimal 2-course elective combinations that maximize coverage of a student’s target career track.',
    requiredSkills: ['Python', 'Pandas', 'Scikit-learn', 'SQL', 'React'],
    technologies: ['Python', 'Pandas', 'Scikit-learn', 'PostgreSQL', 'React'],
    academicFit: 'Accessible Data Science & Visualization project for 2nd/3rd year students.',
    roadmap: [
      {
        id: 'cg2-p1',
        phase: 'Phase 01',
        title: 'Syllabus & Role Dataset Cleaning',
        durationWeeks: 2,
        objectives: [
          'Normalize skill aliases across syllabi and job descriptions',
          'Load structured entities into PostgreSQL',
        ],
        deliverables: [
          'Cleaned skill taxonomy CSV/SQL tables',
          'Exploratory data notebook',
        ],
      },
      {
        id: 'cg2-p2',
        phase: 'Phase 02',
        title: 'Cosine Similarity & Coverage Scoring',
        durationWeeks: 2,
        objectives: [
          'Compute TF-IDF & embedding similarity between courses and roles',
          'Build greedy set-cover elective recommender',
        ],
        deliverables: [
          'Similarity matrix and recommender module',
          'Unit tests for edge cases',
        ],
      },
      {
        id: 'cg2-p3',
        phase: 'Phase 03',
        title: 'Interactive Skill Gap Explorer UI',
        durationWeeks: 2,
        objectives: [
          'Create career track selector and skill overlap breakdown',
          'Show recommended electives and self-study gaps',
        ],
        deliverables: [
          'Interactive web explorer',
          'API documentation',
        ],
      },
      {
        id: 'cg2-p4',
        phase: 'Phase 04',
        title: 'Validation & Final Presentation',
        durationWeeks: 2,
        objectives: [
          'Compare recommendations against department advising tracks',
          'Prepare methodology report',
        ],
        deliverables: [
          'Validation writeup',
          'Live demo deck',
        ],
      },
    ],
  },
  {
    id: 'proj-field-survey',
    title: 'Offline-First Environmental Field Survey Mobile App',
    domain: 'Mobile Development',
    difficulty: 'Intermediate',
    estimatedWeeks: 9,
    teamSize: 'Team of 2–3',
    summary:
      'Capture geo-tagged ecological observations, photos, and sensor notes offline in rural field sites with conflict-free sync upon reconnect.',
    problemStatement:
      'Environmental science students conducting field surveys lose data or revert to paper clipboards in areas without cellular coverage.',
    proposedSolution:
      'Build a React Native app backed by an offline mutation queue and local SQLite cache that reconciles cleanly with a FastAPI + PostgreSQL sync endpoint.',
    uniqueSolution:
      'Uses deterministic client UUIDs and field-level merge timestamps so multiple students can survey adjacent transects offline without overwriting each other.',
    requiredSkills: ['React Native', 'TypeScript', 'SQL', 'FastAPI', 'PostgreSQL'],
    technologies: ['React Native', 'TypeScript', 'SQLite', 'FastAPI', 'PostgreSQL'],
    academicFit: 'Ideal for Mobile Computing or Environmental Informatics interdisciplinary teams.',
    roadmap: [
      {
        id: 'fs-p1',
        phase: 'Phase 01',
        title: 'Offline Schema & Local Queue',
        durationWeeks: 2,
        objectives: [
          'Design SQLite observation schema and pending-sync outbox',
          'Build dynamic survey form renderer',
        ],
        deliverables: [
          'Offline form prototype',
          'Local persistence unit tests',
        ],
      },
      {
        id: 'fs-p2',
        phase: 'Phase 02',
        title: 'Idempotent Batch Sync Backend',
        durationWeeks: 3,
        objectives: [
          'Implement FastAPI batch upsert endpoint with conflict detection',
          'Handle photo chunk upload retries',
        ],
        deliverables: [
          'Idempotent sync API',
          'Conflict resolution tests',
        ],
      },
      {
        id: 'fs-p3',
        phase: 'Phase 03',
        title: 'GPS Tagging & Sync Status Center',
        durationWeeks: 2,
        objectives: [
          'Attach GPS coordinates and accuracy metadata',
          'Show clear queued/synced/conflict indicators',
        ],
        deliverables: [
          'Complete mobile workflow',
          'CSV/GeoJSON export view',
        ],
      },
      {
        id: 'fs-p4',
        phase: 'Phase 04',
        title: 'Airplane-Mode Field Trial',
        durationWeeks: 2,
        objectives: [
          'Simulate multi-device offline edits and reconnect merge',
          'Document battery and storage benchmarks',
        ],
        deliverables: [
          'Field trial verification log',
          'Capstone presentation',
        ],
      },
    ],
  },
];

export const SEED_PROJECTS: ProjectIdea[] = [
  ...BASE_SEED_PROJECTS,
  ...EXPANDED_PROJECTS,
];

export const SEED_TEAMMATES: TeammateProfile[] = [
  {
    id: 'peer-ananya',
    name: 'Ananya Sharma',
    university: 'IIT Hyderabad',
    academicYear: '3rd Year',
    department: 'Computer Science',
    preferredDomain: 'AI/ML',
    skills: ['Python', 'PyTorch', 'Vector Embeddings', 'FastAPI', 'NetworkX'],
    interests: ['Applied Machine Learning', 'Academic Tools', 'Open Science'],
    availability: '12–15 hrs/week · Evenings & Weekends',
    bio: 'Focusing on NLP pipelines, graph algorithms, and reproducible ML evaluation harnesses for semester capstones.',
  },
  {
    id: 'peer-rohan',
    name: 'Rohan Kulkarni',
    university: 'BITS Pilani',
    academicYear: '3rd Year',
    department: 'Software Engineering',
    preferredDomain: 'Web Development',
    skills: ['TypeScript', 'React', 'Tailwind CSS', 'PostgreSQL', 'Docker'],
    interests: ['Campus Accessibility', 'Developer Tooling', 'Data Visualization'],
    availability: '10–14 hrs/week · Flexible',
    bio: 'Frontend and database systems builder who enjoys turning complex API outputs into accessible, fast interfaces.',
  },
  {
    id: 'peer-meera',
    name: 'Meera Nair',
    university: 'NIT Surathkal',
    academicYear: '4th Year',
    department: 'Electronics & Communication',
    preferredDomain: 'IoT',
    skills: ['ESP32', 'MQTT', 'TensorFlow Lite', 'Python', 'Linux'],
    interests: ['Edge Computing', 'Smart Agriculture', 'Healthcare AI'],
    availability: '15 hrs/week · Lab + Remote',
    bio: 'Hardware-to-cloud engineer experienced in low-power sensor nodes, firmware debugging, and edge model quantization.',
  },
  {
    id: 'peer-kabir',
    name: 'Kabir Verma',
    university: 'IIIT Bangalore',
    academicYear: '4th Year',
    department: 'Cybersecurity & Systems',
    preferredDomain: 'Cybersecurity',
    skills: ['Python', 'AST Parsing', 'Scikit-learn', 'Docker', 'SQL'],
    interests: ['AppSec & Static Analysis', 'Developer Tooling'],
    availability: '10–12 hrs/week · Weeknights',
    bio: 'Interested in static program analysis, automated secret scanning, and threat-detection telemetry.',
  },
];

export const DEFAULT_DEMO_STUDENT: StudentProfile = {
  id: 'demo-student-aarav',
  name: 'Aarav Mehta',
  email: 'aarav.mehta@university.edu',
  university: 'National Institute of Technology',
  academicYear: '3rd Year',
  department: 'Computer Science & Engineering',
  skills: ['Python', 'React', 'TypeScript', 'SQL', 'Git'],
  interests: ['Applied Machine Learning', 'Academic Tools', 'Developer Tooling'],
  preferredDomain: 'AI/ML',
  difficultyPreference: 'Intermediate',
  bio: '3rd Year CS undergraduate looking for an AI/ML or full-stack capstone with clear evaluation benchmarks and balanced team roles.',
  isDemoAccount: true,
};

export const INITIAL_DEMO_SAVED_IDS: string[] = ['proj-concept-graph'];

export const INITIAL_DEMO_ACTIVITY: ActivityItem[] = [
  {
    id: 'act-init-1',
    type: 'saved_project',
    title: 'Saved Adaptive Lecture Note & Concept Graph Synthesizer',
    detail: 'AI/ML · Intermediate',
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 'act-init-2',
    type: 'completed_milestone',
    title: 'Checked off Phase 01: Document Ingestion & Concept Extraction',
    detail: 'Adaptive Lecture Note & Concept Graph Synthesizer',
    timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
];
