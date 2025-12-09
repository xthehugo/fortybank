export const validateCardNumber = (numero_tarjeta) => {
  return /^\d{16}$/.test(numero_tarjeta);
};

export const validateCVV = (cvv) => {
  return /^\d{3}$/.test(cvv);
};

export const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const validatePhoneNumber = (telefono) => {
  return /^\d{7,15}$/.test(telefono);
};

export const validateDNI = (dni) => {
  return /^\d{8}$/.test(dni);
};

export const validatePassword = (password) => {
  return password.length >= 6;
};

export const validateAmount = (monto) => {
  return !isNaN(monto) && parseFloat(monto) > 0;
};
