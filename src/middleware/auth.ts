import type { NextFunction, Request, Response } from 'express';
import { checkIsAdminInDb } from '../db/repository.js';
import { adminAuth } from '../lib/firebase-admin.js';
import { getServerOwnerEmail } from '../server/env.js';

export interface AuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  photoURL: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser | null;
}

type TokenVerifyResult =
  | { status: 'missing' }
  | { status: 'ok'; user: AuthUser }
  | { status: 'expired' }
  | { status: 'revoked' }
  | { status: 'invalid' };

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

async function verifyRequestToken(req: Request): Promise<TokenVerifyResult> {
  const token = extractBearerToken(req);
  if (!token) return { status: 'missing' };

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const nameVal = typeof decoded.name === 'string' ? decoded.name : '';
    const picVal = typeof decoded.picture === 'string' ? decoded.picture : '';

    return {
      status: 'ok',
      user: {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email : null,
        emailVerified: decoded.email_verified === true,
        displayName: nameVal,
        photoURL: picVal,
      },
    };
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/id-token-expired') {
      return { status: 'expired' };
    }
    if (code === 'auth/id-token-revoked') {
      return { status: 'revoked' };
    }
    console.error('Auth verification failed:', code || (error instanceof Error ? error.message : 'unknown'));
    return { status: 'invalid' };
  }
}

function sendUnauthorized(res: Response, status: Exclude<TokenVerifyResult['status'], 'ok'>): void {
  if (status === 'missing') {
    res.status(401).json({ error: 'Authentication required', code: 'auth_required' });
    return;
  }
  if (status === 'expired') {
    res.status(401).json({
      error: 'Your session expired. Please sign in again.',
      code: 'session_expired',
    });
    return;
  }
  if (status === 'revoked') {
    res.status(401).json({
      error: 'Your session was revoked. Please sign in again.',
      code: 'session_revoked',
    });
    return;
  }
  res.status(401).json({
    error: 'Invalid authentication token. Please sign in again.',
    code: 'invalid_token',
  });
}

export function isVerifiedOwner(authUser: AuthUser | null | undefined): boolean {
  if (!authUser || !authUser.email || !authUser.emailVerified) return false;
  return authUser.email.toLowerCase() === getServerOwnerEmail().toLowerCase();
}

export async function resolveUserRoles(
  authUser: AuthUser | null | undefined,
): Promise<{ isOwner: boolean; isAdmin: boolean }> {
  if (!authUser || !authUser.emailVerified) {
    return { isOwner: false, isAdmin: false };
  }
  const ownerFlag = isVerifiedOwner(authUser);
  if (ownerFlag) {
    return { isOwner: true, isAdmin: true };
  }
  const adminFlag = await checkIsAdminInDb(authUser.uid, authUser.email);
  return { isOwner: false, isAdmin: adminFlag };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== 'ok') {
      sendUnauthorized(res, result.status);
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Authentication check failed', code: 'auth_failed' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await verifyRequestToken(req);
    req.authUser = result.status === 'ok' ? result.user : null;
  } catch {
    req.authUser = null;
  }
  next();
}

export async function requireEditor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== 'ok') {
      sendUnauthorized(res, result.status);
      return;
    }
    const { isOwner, isAdmin } = await resolveUserRoles(result.user);
    if (!isOwner && !isAdmin) {
      res.status(403).json({
        error: 'Editor permissions required for this action.',
        code: 'forbidden_editor',
      });
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error('Editor authorization error:', error);
    next(error);
  }
}

export async function requireOwner(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== 'ok') {
      sendUnauthorized(res, result.status);
      return;
    }
    if (!isVerifiedOwner(result.user)) {
      res.status(403).json({
        error: 'Owner permissions required for this action.',
        code: 'forbidden_owner',
      });
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error('Owner authorization error:', error);
    next(error);
  }
}
