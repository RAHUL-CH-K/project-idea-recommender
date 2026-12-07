import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createProductionApiRouter } from './src/server/apiRouter.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();
import {
  ACADEMIC_YEARS,
  DEFAULT_DEMO_STUDENT,
  DIFFICULTY_LEVELS,
  INITIAL_DEMO_ACTIVITY,
  INITIAL_DEMO_SAVED_IDS,
  PROJECT_DOMAINS,
  SEED_PROJECTS,
  SEED_TEAMMATES,
} from './src/data/seedData.ts';
import {
  computeComplementaryTeammates,
  computeProjectRecommendations,
} from './src/services/matchingEngine.ts';
import type {
  AcademicYear,
  ActivityItem,
  ActivityType,
  DifficultyLevel,
  ProjectDomain,
  StudentProfile,
  WorkspaceSnapshot,
} from './src/types/index.ts';

interface StoredAccount {
  id: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  profile: StudentProfile;
  savedProjectIds: string[];
  completedMilestoneMap: Record<string, string[]>;
  invitedTeammateIds: string[];
  activity: ActivityItem[];
}

interface PersistedDemoStore {
  version: number;
  accounts: Record<string, StoredAccount>;
}

interface AuthenticatedRequest extends Request {
  authUserId?: string;
  authToken?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'demo-store.json');

// Verify strict path confinement before any filesystem write
function assertSafeStorePath(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Attempted write outside confined data directory.');
  }
  return resolved;
}

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function createInitialStore(): PersistedDemoStore {
  const demoCreds = hashPassword('demo-student-preview');
  return {
    version: 1,
    accounts: {
      [DEFAULT_DEMO_STUDENT.id]: {
        id: DEFAULT_DEMO_STUDENT.id,
        email: DEFAULT_DEMO_STUDENT.email.toLowerCase(),
        passwordSalt: demoCreds.salt,
        passwordHash: demoCreds.hash,
        profile: { ...DEFAULT_DEMO_STUDENT },
        savedProjectIds: [...INITIAL_DEMO_SAVED_IDS],
        completedMilestoneMap: {
          'proj-concept-graph': ['cg-p1'],
        },
        invitedTeammateIds: [],
        activity: [...INITIAL_DEMO_ACTIVITY],
      },
    },
  };
}

function loadStore(): PersistedDemoStore {
  try {
    const safePath = assertSafeStorePath(STORE_PATH);
    if (!fs.existsSync(safePath)) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(safePath, 'utf-8');
    const parsed = JSON.parse(raw) as PersistedDemoStore;
    if (!parsed || typeof parsed !== 'object' || !parsed.accounts) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    if (!parsed.accounts[DEFAULT_DEMO_STUDENT.id]) {
      parsed.accounts[DEFAULT_DEMO_STUDENT.id] =
        createInitialStore().accounts[DEFAULT_DEMO_STUDENT.id];
      saveStore(parsed);
    }
    return parsed;
  } catch {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: PersistedDemoStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const safePath = assertSafeStorePath(STORE_PATH);
  const tempPath = assertSafeStorePath(path.join(DATA_DIR, `demo-store.${process.pid}.tmp`));
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tempPath, safePath);
}

const demoStore: PersistedDemoStore = loadStore();

// Server-side in-memory Bearer token sessions (never persisted to browser localStorage)
const activeSessions = new Map<string, { userId: string; createdAt: number }>();

function issueSessionToken(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, { userId, createdAt: Date.now() });
  return token;
}

function recordActivity(
  account: StoredAccount,
  type: ActivityType,
  title: string,
  detail: string,
): void {
  const item: ActivityItem = {
    id: `act-${crypto.randomBytes(6).toString('hex')}`,
    type,
    title,
    detail,
    timestamp: new Date().toISOString(),
  };
  account.activity = [item, ...account.activity].slice(0, 25);
}

function buildWorkspaceSnapshot(account: StoredAccount): WorkspaceSnapshot {
  const recommendations = computeProjectRecommendations(
    SEED_PROJECTS,
    account.profile,
    account.savedProjectIds,
    account.completedMilestoneMap,
  );
  const teammates = computeComplementaryTeammates(
    SEED_TEAMMATES,
    account.profile,
    recommendations,
    account.savedProjectIds,
    account.invitedTeammateIds,
  );

  return {
    student: account.profile,
    recommendations,
    savedProjectIds: account.savedProjectIds,
    completedMilestoneMap: account.completedMilestoneMap,
    teammates,
    activity: account.activity,
    apiMetadata: {
      runtime: 'Node.js Express (/api/v1)',
      apiVersion: '1.0.0-demo',
      demoMode: true,
      fastApiCompatible: true,
    },
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function sanitizeStringList(input: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= maxItems) break;
  }
  return cleaned;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ detail: 'Authentication required. Sign in to continue.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = activeSessions.get(token);
  if (!session || !demoStore.accounts[session.userId]) {
    res.status(401).json({ detail: 'Demo session expired or invalid. Please sign in again.' });
    return;
  }
  req.authUserId = session.userId;
  req.authToken = token;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  const api = express.Router();

  // Mount shared production routes (/health, /public/projects, /ai/*)
  api.use(createProductionApiRouter('express-node'));

  // One-click Demo Student Sign-In
  api.post('/auth/demo', (_req: Request, res: Response) => {
    const account = demoStore.accounts[DEFAULT_DEMO_STUDENT.id];
    const token = issueSessionToken(account.id);
    recordActivity(
      account,
      'signed_in',
      'Entered Demo Student Workspace',
      'Demo authentication session started (not connected to production OAuth)',
    );
    saveStore(demoStore);
    res.json({
      token,
      student: account.profile,
      authMode: 'demo',
      notice:
        'Signed into persistent DEMO student workspace. Profile edits, saves, and team invites are stored locally on the server.',
    });
  });

  // Student Demo Registration
  api.post('/auth/register', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const university = typeof body.university === 'string' ? body.university.trim() : '';
    const department =
      typeof body.department === 'string' && body.department.trim()
        ? body.department.trim().slice(0, 80)
        : 'Computer Science';
    const academicYear: AcademicYear = ACADEMIC_YEARS.includes(body.academicYear)
      ? body.academicYear
      : '3rd Year';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ detail: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ detail: 'Please enter a valid student email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ detail: 'Password must be at least 8 characters long.' });
      return;
    }
    if (university.length < 2 || university.length > 100) {
      res.status(400).json({ detail: 'Please enter your university or college name.' });
      return;
    }

    const existing = Object.values(demoStore.accounts).find(
      (acc) => acc.email.toLowerCase() === email,
    );
    if (existing) {
      res.status(409).json({
        detail: 'A demo account with this email already exists. Please sign in instead.',
      });
      return;
    }

    const id = `student-${crypto.randomBytes(6).toString('hex')}`;
    const creds = hashPassword(password);
    const profile: StudentProfile = {
      id,
      name,
      email,
      university,
      academicYear,
      department,
      skills: ['Python', 'Git', 'SQL'],
      interests: ['Applied Machine Learning', 'Academic Tools'],
      preferredDomain: 'AI/ML',
      difficultyPreference: 'Intermediate',
      bio: `${academicYear} ${department} undergraduate at ${university}.`,
      isDemoAccount: false,
    };

    const newAccount: StoredAccount = {
      id,
      email,
      passwordSalt: creds.salt,
      passwordHash: creds.hash,
      profile,
      savedProjectIds: [],
      completedMilestoneMap: {},
      invitedTeammateIds: [],
      activity: [
        {
          id: `act-${crypto.randomBytes(6).toString('hex')}`,
          type: 'signed_in',
          title: 'Created demo student account',
          detail: `${university} · ${academicYear} ${department}`,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    demoStore.accounts[id] = newAccount;
    saveStore(demoStore);

    const token = issueSessionToken(id);
    res.status(201).json({
      token,
      student: profile,
      authMode: 'demo',
      notice:
        'Demo account created and stored persistently. Update your skills in Student Profile to calibrate DEMO project scores.',
    });
  });

  // Student Demo Login
  api.post('/auth/login', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ detail: 'Enter both a valid email address and password.' });
      return;
    }

    const account = Object.values(demoStore.accounts).find(
      (acc) => acc.email.toLowerCase() === email,
    );
    if (!account || !verifyPassword(password, account.passwordSalt, account.passwordHash)) {
      res.status(401).json({
        detail:
          'Invalid demo credentials. Check your email/password, register a new demo student account, or use the Demo Student Workspace button.',
      });
      return;
    }

    const token = issueSessionToken(account.id);
    recordActivity(account, 'signed_in', 'Signed into student workspace', account.email);
    saveStore(demoStore);

    res.json({
      token,
      student: account.profile,
      authMode: 'demo',
      notice: 'Signed in via local demo authentication.',
    });
  });

  api.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.authToken) {
      activeSessions.delete(req.authToken);
    }
    res.json({ status: 'signed_out' });
  });

  // Complete Workspace Snapshot (FastAPI-ready aggregate endpoint)
  api.get('/workspace', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    res.json(buildWorkspaceSnapshot(account));
  });

  // Update Student Profile
  api.put('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    const body = req.body ?? {};

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const university = typeof body.university === 'string' ? body.university.trim() : '';
    const department = typeof body.department === 'string' ? body.department.trim() : '';
    const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 400) : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ detail: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ detail: 'Please provide a valid email address.' });
      return;
    }
    if (university.length < 2 || university.length > 100) {
      res.status(400).json({ detail: 'University name must be between 2 and 100 characters.' });
      return;
    }
    if (department.length < 2 || department.length > 80) {
      res.status(400).json({ detail: 'Department must be between 2 and 80 characters.' });
      return;
    }
    if (!ACADEMIC_YEARS.includes(body.academicYear as AcademicYear)) {
      res.status(400).json({ detail: 'Invalid academic year selection.' });
      return;
    }
    if (!PROJECT_DOMAINS.includes(body.preferredDomain as ProjectDomain)) {
      res.status(400).json({ detail: 'Invalid preferred project domain.' });
      return;
    }
    if (!DIFFICULTY_LEVELS.includes(body.difficultyPreference as DifficultyLevel)) {
      res.status(400).json({ detail: 'Invalid difficulty preference.' });
      return;
    }

    const skills = sanitizeStringList(body.skills, 25, 40);
    const interests = sanitizeStringList(body.interests, 15, 50);

    if (skills.length === 0) {
      res.status(400).json({ detail: 'Add at least one technical skill so DEMO matching can run.' });
      return;
    }

    // Prevent email collision with a different account
    const duplicate = Object.values(demoStore.accounts).find(
      (other) => other.id !== account.id && other.email.toLowerCase() === email,
    );
    if (duplicate) {
      res.status(409).json({ detail: 'Another demo account already uses this email address.' });
      return;
    }

    account.email = email;
    account.profile = {
      ...account.profile,
      name,
      email,
      university,
      department,
      academicYear: body.academicYear as AcademicYear,
      preferredDomain: body.preferredDomain as ProjectDomain,
      difficultyPreference: body.difficultyPreference as DifficultyLevel,
      skills,
      interests,
      bio,
    };

    recordActivity(
      account,
      'updated_profile',
      'Updated student profile & skill vector',
      `${skills.length} skills · ${account.profile.preferredDomain} · ${account.profile.difficultyPreference}`,
    );
    saveStore(demoStore);

    res.json(buildWorkspaceSnapshot(account));
  });

  // Save Project
  api.post('/saved/:projectId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    const { projectId } = req.params;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) {
      res.status(400).json({ detail: 'Invalid project identifier.' });
      return;
    }

    const seedProject = SEED_PROJECTS.find((p) => p.id === projectId);
    const body = req.body ?? {};
    const title =
      seedProject?.title ??
      (typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 140)
        : `Project #${projectId}`);
    const domain =
      seedProject?.domain ??
      (typeof body.domain === 'string' && body.domain.trim()
        ? body.domain.trim().slice(0, 60)
        : 'Supabase Catalog');
    const difficulty =
      seedProject?.difficulty ??
      (typeof body.difficulty === 'string' && body.difficulty.trim()
        ? body.difficulty.trim().slice(0, 40)
        : '');

    if (!seedProject && !body.title) {
      res.status(404).json({ detail: 'Project not found.' });
      return;
    }

    if (!account.savedProjectIds.includes(projectId)) {
      account.savedProjectIds = [projectId, ...account.savedProjectIds];
      recordActivity(
        account,
        'saved_project',
        `Saved ${title}`,
        difficulty ? `${domain} · ${difficulty}` : domain,
      );
      saveStore(demoStore);
    }

    res.json(buildWorkspaceSnapshot(account));
  });

  // Unsave Project
  api.delete('/saved/:projectId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    const { projectId } = req.params;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) {
      res.status(400).json({ detail: 'Invalid project identifier.' });
      return;
    }

    const seedProject = SEED_PROJECTS.find((p) => p.id === projectId);
    const body = req.body ?? {};
    const title =
      seedProject?.title ??
      (typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 140)
        : `Project #${projectId}`);
    const domain =
      seedProject?.domain ??
      (typeof body.domain === 'string' && body.domain.trim()
        ? body.domain.trim().slice(0, 60)
        : 'Supabase Catalog');

    if (!seedProject && !account.savedProjectIds.includes(projectId) && !body.title) {
      res.status(404).json({ detail: 'Project not found.' });
      return;
    }

    if (account.savedProjectIds.includes(projectId)) {
      account.savedProjectIds = account.savedProjectIds.filter((id) => id !== projectId);
      recordActivity(
        account,
        'unsaved_project',
        `Removed ${title} from saved projects`,
        domain,
      );
      saveStore(demoStore);
    }

    res.json(buildWorkspaceSnapshot(account));
  });

  // Toggle Development Roadmap Milestone Completion
  api.post(
    '/roadmap/:projectId/milestones/:milestoneId/toggle',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const account = demoStore.accounts[req.authUserId!];
      const { projectId, milestoneId } = req.params;
      if (
        !/^[a-zA-Z0-9_-]{1,64}$/.test(projectId) ||
        !/^[a-zA-Z0-9_-]{1,64}$/.test(milestoneId)
      ) {
        res.status(400).json({ detail: 'Invalid project or milestone identifier.' });
        return;
      }

      const seedProject = SEED_PROJECTS.find((p) => p.id === projectId);
      const seedMilestone = seedProject?.roadmap.find((m) => m.id === milestoneId);
      const body = req.body ?? {};

      if (seedProject && !seedMilestone) {
        res.status(404).json({ detail: 'Roadmap milestone not found.' });
        return;
      }
      if (!seedProject && typeof body.title !== 'string') {
        res.status(404).json({ detail: 'Project not found.' });
        return;
      }

      const projectTitle =
        seedProject?.title ?? body.title.trim().slice(0, 140);
      const phaseLabel =
        seedMilestone?.phase ??
        (typeof body.phase === 'string' && body.phase.trim()
          ? body.phase.trim().slice(0, 40)
          : 'Phase');
      const milestoneTitle =
        seedMilestone?.title ??
        (typeof body.milestoneTitle === 'string' && body.milestoneTitle.trim()
          ? body.milestoneTitle.trim().slice(0, 140)
          : milestoneId);

      const current = account.completedMilestoneMap[projectId] ?? [];
      if (current.includes(milestoneId)) {
        account.completedMilestoneMap[projectId] = current.filter((id) => id !== milestoneId);
      } else {
        account.completedMilestoneMap[projectId] = [...current, milestoneId];
        recordActivity(
          account,
          'completed_milestone',
          `Checked off ${phaseLabel}: ${milestoneTitle}`,
          projectTitle,
        );
      }
      saveStore(demoStore);
      res.json(buildWorkspaceSnapshot(account));
    },
  );

  // Send Teammate Collaboration Request
  api.post('/invites/:teammateId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    const { teammateId } = req.params;
    const peer = SEED_TEAMMATES.find((t) => t.id === teammateId);
    if (!peer) {
      res.status(404).json({ detail: 'Student profile not found.' });
      return;
    }

    if (!account.invitedTeammateIds.includes(teammateId)) {
      account.invitedTeammateIds = [teammateId, ...account.invitedTeammateIds];
      recordActivity(
        account,
        'sent_invite',
        `Sent collaboration request to ${peer.name}`,
        `${peer.university} · ${peer.preferredDomain}`,
      );
      saveStore(demoStore);
    }

    res.json(buildWorkspaceSnapshot(account));
  });

  // Withdraw Teammate Collaboration Request
  api.delete('/invites/:teammateId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = demoStore.accounts[req.authUserId!];
    const { teammateId } = req.params;
    const peer = SEED_TEAMMATES.find((t) => t.id === teammateId);
    if (!peer) {
      res.status(404).json({ detail: 'Student profile not found.' });
      return;
    }

    if (account.invitedTeammateIds.includes(teammateId)) {
      account.invitedTeammateIds = account.invitedTeammateIds.filter((id) => id !== teammateId);
      recordActivity(
        account,
        'cancelled_invite',
        `Withdrew request to ${peer.name}`,
        peer.university,
      );
      saveStore(demoStore);
    }

    res.json(buildWorkspaceSnapshot(account));
  });

  app.use('/api/v1', api);

  // Return JSON 404 for unknown API paths
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ detail: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Project Idea Recommender listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
