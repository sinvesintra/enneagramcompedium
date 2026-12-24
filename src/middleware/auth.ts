import type { NextFunction, Request, Response } from 'express';
import { checkIsAdminInDb } from '../db/repository.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { OWNER_EMAIL } from '../lib/validation.ts';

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

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

async function verifyRequestToken(req: Request): Promise<AuthUser | null> {
  const token = extractBearerToken(req);
  if (!token) return null;

  const decoded = await adminAuth.verifyIdToken(token);
  const nameVal = typeof decoded.name === 'string' ? decoded.name : '';
  const picVal = typeof decoded.picture === 'string' ? decoded.picture : '';

  return {
    uid: decoded.uid,
    email: typeof decoded.email === 'string' ? decoded.email : null,
    emailVerified: decoded.email_verified === true,
    displayName: nameVal,
    photoURL: picVal,
  };
}

export function isVerifiedOwner(authUser: AuthUser | null | undefined): boolean {
  if (!authUser || !authUser.email || !authUser.emailVerified) return false;
  return authUser.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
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
    const authUser = await verifyRequestToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    req.authUser = authUser;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    req.authUser = await verifyRequestToken(req);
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
    const authUser = await verifyRequestToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { isOwner, isAdmin } = await resolveUserRoles(authUser);
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Editor permissions required' });
      return;
    }
    req.authUser = authUser;
    next();
  } catch (error) {
    console.error('Editor authorization failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export async function requireOwner(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authUser = await verifyRequestToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!isVerifiedOwner(authUser)) {
      res.status(403).json({ error: 'Owner permissions required' });
      return;
    }
    req.authUser = authUser;
    next();
  } catch (error) {
    console.error('Owner authorization failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}
