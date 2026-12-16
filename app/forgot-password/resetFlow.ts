// Alur lupa password lewat scan wajah (disalin dari PISD-B).
export const RESET_EMAIL_KEY = 'andima-reset-email';
export const RESET_NEW_PASSWORD_KEY = 'andima-reset-new-password';
export const RESET_CONFIRM_PASSWORD_KEY = 'andima-reset-confirm-password';
export const RESET_FACE_VERIFICATION_TOKEN_KEY = 'andima-reset-face-verification-token';
export const RESET_EMAIL_VERIFIED_KEY = 'andima-reset-verified-email';

export const RESET_EMAIL_REGEX = /^[^\s@]+@andima\.co\.id$/i;
export const RESET_PASSWORD_MIN_LENGTH = 8;
export const RESET_PASSWORD_MAX_LENGTH = 15;
export const RESET_PASSWORD_STRONG_REGEX = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).+$/;
