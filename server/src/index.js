import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extractLogosFromUrl, closeBrowser } from './extractor.js';
import { SecurityError } from './security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST_DIR = path.resolve(__dirname, '../../client/dist');

const PORT = Number(process.env.PORT) || 4000;
const REQUEST_TIMEOUT_MS = 35000;

const app = express();

// Trust reverse proxy (Render, Railway, Fly.io, etc.) for accurate rate-limit IPs
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : []),
];

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin requests (no Origin header) and explicitly allowed dev/prod origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST'],
  })
);
app.use(express.json({ limit: '100kb' }));

// Rate limiting: 20 extraction requests per minute per IP
const extractLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many extraction requests. Please wait a minute before trying again.',
    code: 'RATE_LIMITED',
  },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'white-label-logo-extractor' });
});

app.post('/api/extract-logo', extractLimiter, async (req, res) => {
  const { url } = req.body || {};

  // Hard server-side request timeout
  let finished = false;
  const timeoutHandle = setTimeout(() => {
    if (!finished) {
      finished = true;
      res.status(504).json({
        error: 'Logo extraction timed out. You can try again or upload your logo manually.',
        code: 'TIMEOUT',
      });
    }
  }, REQUEST_TIMEOUT_MS);

  try {
    const result = await extractLogosFromUrl(url);
    if (finished) return;
    finished = true;
    clearTimeout(timeoutHandle);

    if (!result.logos || result.logos.length === 0) {
      return res.status(404).json({
        error:
          'No header or navigation logo could be automatically detected on this website. Please upload the company logo manually.',
        code: 'LOGO_NOT_FOUND',
        hostname: result.hostname,
        companyName: result.companyName,
      });
    }

    return res.json({
      success: true,
      url: result.url,
      hostname: result.hostname,
      companyName: result.companyName,
      logos: result.logos,
    });
  } catch (err) {
    if (finished) return;
    finished = true;
    clearTimeout(timeoutHandle);

    if (err instanceof SecurityError) {
      return res.status(err.statusCode || 400).json({
        error: err.message,
        code: err.code,
      });
    }

    return res.status(502).json({
      error: err?.message || 'Unable to extract logo from this website. Please upload it manually.',
      code: 'EXTRACTION_FAILED',
    });
  }
});

// Serve built React frontend in production (single-container deployment)
if (fs.existsSync(CLIENT_DIST_DIR)) {
  app.use(express.static(CLIENT_DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
}

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[white-label-server] Running on http://localhost:${PORT}`);
});

async function shutdown() {
  console.log('\n[white-label-server] Shutting down...');
  await closeBrowser();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
