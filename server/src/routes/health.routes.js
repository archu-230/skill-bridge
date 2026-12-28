import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDatabaseStatus();

  return sendResponse(
    res,
    200,
    {
      service: 'Skill Bridge API',
      status: 'ok',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: db,
    },
    'Skill Bridge API is running'
  );
});

export default router;
