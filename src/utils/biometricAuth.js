/**
 * UTILIDAD DE AUTENTICACIÓN BIOMÉTRICA
 * Implementa WebAuthn API para autenticación con huella digital
 */

// Convertir ArrayBuffer a Base64
const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
};

// Convertir Base64 a ArrayBuffer
const base64ToArrayBuffer = (base64) => {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Verifica si el dispositivo soporta autenticación biométrica
 */
export const isBiometricAvailable = async () => {
  // Verificar si el navegador soporta WebAuthn
  if (!window.PublicKeyCredential) {
    return {
      available: false,
      reason: 'Tu navegador no soporta autenticación biométrica'
    };
  }

  // Verificar si hay autenticadores disponibles (plataforma)
  try {
    const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) {
      return {
        available: false,
        reason: 'Tu dispositivo no tiene sensor biométrico disponible'
      };
    }

    return {
      available: true,
      reason: 'Autenticación biométrica disponible'
    };
  } catch (error) {
    console.error('Error verificando biometría:', error);
    return {
      available: false,
      reason: 'Error al verificar capacidades biométricas'
    };
  }
};

/**
 * Registra la huella digital del usuario y guarda en LocalStorage
 * @param {string} userEmail - Email del usuario
 * @param {string} password - Contraseña del usuario (para login automático)
 * @returns {Object} Resultado del registro
 */
export const registerBiometric = async (userEmail, password) => {
  try {
    // Verificar disponibilidad
    const { available, reason } = await isBiometricAvailable();
    if (!available) {
      throw new Error(reason);
    }

    // Generar un challenge único
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    // Configuración de la credencial
    const publicKeyOptions = {
      challenge: challenge,
      rp: {
        name: 'FortyBank',
        id: window.location.hostname // Dominio actual
      },
      user: {
        id: new TextEncoder().encode(userEmail),
        name: userEmail,
        displayName: userEmail.split('@')[0]
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 } // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // Usar sensor del dispositivo
        userVerification: 'required', // Requiere verificación (huella/face)
        requireResidentKey: false
      },
      timeout: 60000,
      attestation: 'none'
    };

    // Crear credencial
    const credential = await navigator.credentials.create({
      publicKey: publicKeyOptions
    });

    if (!credential) {
      throw new Error('No se pudo crear la credencial biométrica');
    }

    // Guardar en LocalStorage (credencial + datos de usuario)
    const biometricData = {
      credentialId: credential.id,
      email: userEmail,
      password: password, // Encriptado en producción real
      registeredAt: new Date().toISOString()
    };

    localStorage.setItem('fortybank_biometric', JSON.stringify(biometricData));

    return {
      success: true,
      credentialId: credential.id,
      message: '¡Huella digital registrada exitosamente!'
    };

  } catch (error) {
    console.error('Error al registrar biometría:', error);
    
    // Mensajes amigables para el usuario
    let message = 'Error al registrar huella digital';
    if (error.name === 'NotAllowedError') {
      message = 'Registro cancelado. Por favor, autoriza el uso de tu huella digital.';
    } else if (error.name === 'InvalidStateError') {
      message = 'Esta huella ya está registrada para esta cuenta.';
    } else if (error.message) {
      message = error.message;
    }

    return {
      success: false,
      message
    };
  }
};

/**
 * Autentica al usuario usando su huella digital
 * @returns {Object} Resultado de autenticación con credenciales del usuario
 */
export const authenticateWithBiometric = async () => {
  try {
    // Verificar disponibilidad
    const { available, reason } = await isBiometricAvailable();
    if (!available) {
      throw new Error(reason);
    }

    // Verificar si hay datos biométricos guardados
    const storedData = localStorage.getItem('fortybank_biometric');
    if (!storedData) {
      throw new Error('No hay huella digital registrada. Por favor, activa la autenticación biométrica primero.');
    }

    const biometricData = JSON.parse(storedData);

    // Generar challenge
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    // Configuración de autenticación
    const publicKeyOptions = {
      challenge: challenge,
      timeout: 60000,
      rpId: window.location.hostname,
      allowCredentials: [{
        type: 'public-key',
        id: base64ToArrayBuffer(biometricData.credentialId)
      }],
      userVerification: 'required'
    };

    // Solicitar autenticación
    const assertion = await navigator.credentials.get({
      publicKey: publicKeyOptions
    });

    if (!assertion) {
      throw new Error('No se pudo verificar la huella digital');
    }

    // Si la autenticación fue exitosa, devolver credenciales guardadas
    return {
      success: true,
      email: biometricData.email,
      password: biometricData.password,
      message: '¡Autenticación biométrica exitosa!'
    };

  } catch (error) {
    console.error('Error en autenticación biométrica:', error);
    
    let message = 'Error al autenticar con huella digital';
    if (error.name === 'NotAllowedError') {
      message = 'Autenticación cancelada o huella no reconocida.';
    } else if (error.name === 'InvalidStateError') {
      message = 'No hay huella digital registrada para esta cuenta.';
    } else if (error.message) {
      message = error.message;
    }

    return {
      success: false,
      message
    };
  }
};

/**
 * Obtiene información sobre el tipo de biometría disponible
 */
export const getBiometricType = () => {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (/iphone|ipad|ipod/.test(userAgent)) {
    return 'Touch ID / Face ID';
  } else if (/android/.test(userAgent)) {
    return 'Huella Digital';
  } else if (/windows/.test(userAgent)) {
    return 'Windows Hello';
  } else if (/mac/.test(userAgent)) {
    return 'Touch ID';
  }
  
  return 'Biometría';
};

/**
 * Verifica si hay huella digital registrada
 * @returns {boolean}
 */
export const hasBiometricRegistered = () => {
  return localStorage.getItem('fortybank_biometric') !== null;
};

/**
 * Elimina la huella digital registrada
 */
export const removeBiometric = () => {
  localStorage.removeItem('fortybank_biometric');
  return {
    success: true,
    message: 'Huella digital eliminada exitosamente'
  };
};

/**
 * Obtiene el email asociado a la huella registrada
 * @returns {string|null}
 */
export const getBiometricEmail = () => {
  const storedData = localStorage.getItem('fortybank_biometric');
  if (!storedData) return null;
  
  try {
    const data = JSON.parse(storedData);
    return data.email;
  } catch {
    return null;
  }
};
