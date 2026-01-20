import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me';
const COOKIE_NAME = 'lesvoorbereiding_token';

export type AuthPayload = {
  userId: string;
  email: string;
};

export const hashPassword = async (password: string) => bcrypt.hash(password, 10);

export const verifyPassword = async (password: string, hash: string) =>
  bcrypt.compare(password, hash);

export const signToken = (payload: AuthPayload) =>
  jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

export const setAuthCookie = (token: string) => {
  cookies().set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
};

export const clearAuthCookie = () => {
  cookies().delete(COOKIE_NAME);
};

export const getAuthFromCookies = (): AuthPayload | null => {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch (error) {
    return null;
  }
};
