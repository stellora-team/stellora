import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { OAuth2Client } from 'google-auth-library';
import nodemailer from 'nodemailer';

const scrypt = promisify(crypto.scrypt);
const app = express();
const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET ?? 'stellora-development-secret-change-me';
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const dataFile = path.resolve(process.env.DATA_FILE ?? './data/users.json');
const googleClient = new OAuth2Client();
const revokedSessions = new Set<string>();

type StoredUser = {
  id: string;
  email: string;
  displayName: string;
  passwordHash?: string;
  googleSub?: string;
  createdAtUtc: string;
  timeZone: string;
  resetTokenHash?: string;
  resetTokenExpiresAtUtc?: string;
};

type Database = { users: StoredUser[] };

function readDatabase(): Database {
  if (!fs.existsSync(dataFile)) return { users: [] };
  return JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Database;
}

function writeDatabase(database: Database): void {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(database, null, 2), 'utf8');
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, salt, digestHex] = stored.split('$');
  if (algorithm !== 'scrypt' || !salt || !digestHex) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const digest = Buffer.from(digestHex, 'hex');
  return digest.length === derived.length && crypto.timingSafeEqual(digest, derived);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

function signJwt(payload: Record<string, unknown>, expiresInSeconds: number): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64Url(JSON.stringify({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  }));
  const signature = base64Url(
    crypto.createHmac('sha256', jwtSecret).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expected = crypto
    .createHmac('sha256', jwtSecret)
    .update(`${header}.${body}`)
    .digest('base64url');
  const actual = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actual.length !== expectedBuffer.length || !crypto.timingSafeEqual(actual, expectedBuffer)) {
    return null;
  }
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
  if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
  if (typeof payload.jti !== 'string' || revokedSessions.has(payload.jti)) return null;
  return payload;
}

function issueSession(user: StoredUser): { accessToken: string; tokenType: string; expiresAtUtc: string } {
  const expiresInSeconds = 60 * 60 * 24;
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
  return {
    accessToken: signJwt({ sub: user.id, email: user.email, jti: crypto.randomUUID() }, expiresInSeconds),
    tokenType: 'Bearer',
    expiresAtUtc: expiresAt.toISOString(),
  };
}

function publicUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAtUtc: user.createdAtUtc,
  };
}

function profileUser(user: StoredUser) {
  return { ...publicUser(user), timeZone: user.timeZone };
}

function error(res: Response, status: number, message: string): void {
  res.status(status).json({ title: message, detail: message });
}

app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()) ?? true,
  credentials: true,
}));
app.use(express.json({ limit: '64kb' }));

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const displayName = String(req.body?.displayName ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (!isValidEmail(email)) return error(res, 400, 'Введіть коректну адресу електронної пошти.');
  if (displayName.length < 2) return error(res, 400, 'Ім’я має містити щонайменше 2 символи.');
  if (password.length < 12 || password.length > 128) {
    return error(res, 400, 'Пароль має містити від 12 до 128 символів.');
  }

  const database = readDatabase();
  if (database.users.some((user) => user.email === email)) {
    return error(res, 409, 'Цю адресу електронної пошти вже зареєстровано.');
  }

  const user: StoredUser = {
    id: crypto.randomUUID(),
    email,
    displayName,
    passwordHash: await hashPassword(password),
    createdAtUtc: new Date().toISOString(),
    timeZone: 'UTC',
  };
  database.users.push(user);
  writeDatabase(database);
  res.status(200).json(publicUser(user));
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const password = String(req.body?.password ?? '');
  const database = readDatabase();
  const user = database.users.find((item) => item.email === email);
  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return error(res, 401, 'Неправильна адреса електронної пошти або пароль.');
  }
  res.status(200).json(issueSession(user));
});

app.post('/api/auth/google', async (req: Request, res: Response) => {
  const idToken = String(req.body?.idToken ?? '');
  if (!googleClientId) {
    return error(res, 503, 'Вхід через Google не налаштовано.');
  }
  if (!idToken) return error(res, 400, 'Google ID token обов’язковий.');

  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: googleClientId });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      return error(res, 401, 'Не вдалося перевірити обліковий запис Google.');
    }

    const email = normalizeEmail(payload.email);
    const database = readDatabase();
    let user = database.users.find((item) => item.googleSub === payload.sub || item.email === email);
    if (!user) {
      user = {
        id: crypto.randomUUID(),
        email,
        displayName: payload.name?.trim() || email.split('@')[0],
        googleSub: payload.sub,
        createdAtUtc: new Date().toISOString(),
        timeZone: 'UTC',
      };
      database.users.push(user);
    } else if (!user.googleSub) {
      user.googleSub = payload.sub;
    }
    writeDatabase(database);
    res.status(200).json(issueSession(user));
  } catch {
    error(res, 401, 'Google-токен недійсний або прострочений.');
  }
});


app.post('/api/auth/logout', (req: Request, res: Response) => {
  const authorization = req.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    const payload = verifyJwt(authorization.slice(7));
    if (payload && typeof payload.jti === 'string') revokedSessions.add(payload.jti);
  }
  res.status(200).send();
});

app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const database = readDatabase();
  const user = database.users.find((item) => item.email === email);
  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetTokenExpiresAtUtc = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    writeDatabase(database);

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT ?? 587);
    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_PASSWORD;
    const mailFrom = process.env.MAIL_FROM ?? smtpUser;

    if (!smtpHost || !smtpUser || !smtpPassword || !mailFrom) {
      if (process.env.NODE_ENV !== 'production') {
        console.log(`Password reset token for ${email}: ${resetToken}`);
      }
      return error(res, 503, 'Пошта для відновлення пароля не налаштована.');
    }

    const resetUrlBase = process.env.RESET_URL_BASE ?? 'http://localhost:5173';
    const resetUrl = new URL(resetUrlBase);
    resetUrl.searchParams.set('email', email);
    resetUrl.searchParams.set('token', resetToken);

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPassword,
        },
      });

      await transporter.sendMail({
        from: mailFrom,
        to: email,
        subject: 'Відновлення пароля Stellora',
        text: `Для відновлення пароля відкрийте посилання: ${resetUrl.toString()}\nПосилання діє 30 хвилин.`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;color:#24163d">
            <h2>Відновлення пароля Stellora</h2>
            <p>Щоб встановити новий пароль, натисніть кнопку нижче.</p>
            <p><a href="${resetUrl.toString()}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#7652c7;color:#fff;text-decoration:none">Встановити новий пароль</a></p>
            <p>Посилання діє 30 хвилин.</p>
          </div>
        `,
      });
    } catch (mailError) {
      console.error('Failed to send password reset email:', mailError);
      return error(res, 502, 'Не вдалося надіслати лист для відновлення пароля.');
    }
  }
  res.status(200).send();
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const token = String(req.body?.token ?? '');
  const newPassword = String(req.body?.newPassword ?? '');
  if (newPassword.length < 12 || newPassword.length > 128) {
    return error(res, 400, 'Пароль має містити від 12 до 128 символів.');
  }

  const database = readDatabase();
  const user = database.users.find((item) => item.email === email);
  const tokenHash = crypto.createHash('sha256').update(token).digest();
  const storedTokenHash = user?.resetTokenHash
    ? Buffer.from(user.resetTokenHash, 'hex')
    : null;
  if (
    !user?.resetTokenHash ||
    !user.resetTokenExpiresAtUtc ||
    !storedTokenHash ||
    storedTokenHash.length !== tokenHash.length ||
    !crypto.timingSafeEqual(storedTokenHash, tokenHash) ||
    Date.parse(user.resetTokenExpiresAtUtc) <= Date.now()
  ) {
    return error(res, 400, 'Посилання для відновлення недійсне або прострочене.');
  }

  user.passwordHash = await hashPassword(newPassword);
  delete user.resetTokenHash;
  delete user.resetTokenExpiresAtUtc;
  writeDatabase(database);
  res.status(200).send();
});

function requireUser(req: Request, res: Response, next: NextFunction): void {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    error(res, 401, 'Сесію закінчено. Увійдіть знову.');
    return;
  }
  const payload = verifyJwt(authorization.slice(7));
  if (!payload || typeof payload.sub !== 'string') {
    error(res, 401, 'Сесію закінчено. Увійдіть знову.');
    return;
  }
  const user = readDatabase().users.find((item) => item.id === payload.sub);
  if (!user) {
    error(res, 401, 'Сесію закінчено. Увійдіть знову.');
    return;
  }
  res.locals.user = user;
  next();
}

app.get('/api/users/me', requireUser, (req: Request, res: Response) => {
  res.status(200).json(profileUser(res.locals.user as StoredUser));
});

app.listen(port, () => {
  console.log(`Stellora API listening on http://localhost:${port}`);
});
