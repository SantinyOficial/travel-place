import jwt, { SignOptions } from 'jsonwebtoken';

const JWT_SECRET: string = process.env.JWT_SECRET || 'secret_key_change_in_production';
const JWT_EXPIRE: string | number = process.env.JWT_EXPIRE || '24h';

export const generateToken = (payload: any): string => {
  const options: SignOptions = { expiresIn: JWT_EXPIRE as any };
  return jwt.sign(payload, JWT_SECRET, options);
};

export const verifyToken = (token: string): any => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Token inválido o expirado');
  }
};
