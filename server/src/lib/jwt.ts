import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthTokenPayload {
  sub: string;
  ver: number;
}

const signOptions: SignOptions = {
  expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
};

export const signToken = (payload: AuthTokenPayload): string =>
  jwt.sign(payload, env.JWT_SECRET, signOptions);

export const verifyToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (
    typeof decoded === 'string' ||
    !decoded.sub ||
    typeof decoded.ver !== 'number' ||
    !Number.isInteger(decoded.ver) ||
    decoded.ver < 0
  ) {
    throw new Error('Некоректний вміст токена');
  }
  return {
    sub: String(decoded.sub),
    ver: decoded.ver,
  };
};
