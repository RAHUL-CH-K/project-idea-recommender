import express, { type NextFunction, type Request, type Response } from 'express';
import { createProductionApiRouter } from '../src/server/apiRouter.ts';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// Optional CORS allowlist when frontend and backend are hosted on separate origins;
// same-origin Vercel deployments require no wildcard CORS.
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const allowedRaw = process.env.ALLOWED_ORIGINS?.trim();
  if (origin && allowedRaw) {
    const allowed = allowedRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowed.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use('/api/v1', createProductionApiRouter('vercel-serverless'));

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ detail: 'API endpoint not found.' });
});

export default app;
