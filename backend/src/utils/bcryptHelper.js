import bcrypt from 'bcrypt';

export const hashPassword = async (contraseña) => {
  return await bcrypt.hash(contraseña, 10);
};

export const comparePassword = async (contraseña, hash) => {
  return await bcrypt.compare(contraseña, hash);
};
