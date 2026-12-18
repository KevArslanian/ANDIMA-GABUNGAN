'use client';

// Terjemahan halaman lupa password (email, scan wajah, password baru).
// Cara kerjanya meniru komponen <Text> PISD-B: teks asli dicari di kamus lalu ditampilkan sesuai bahasa web
// gabungan (cookie andima-hrms-language lewat useLanguage), jadi ikut berganti saat bahasa diganti.
// Pesan error dari /api/password-reset juga ada di kamus ini, jadi API tidak perlu diubah.
import type { ReactNode } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

type Language = 'en' | 'id';
type Pair = { en: string; id: string };

const pairs: Pair[] = [
  // Sapaan
  { en: 'Good Morning', id: 'Selamat Pagi' },
  { en: 'Good Afternoon', id: 'Selamat Siang' },
  { en: 'Good Evening', id: 'Selamat Malam' },

  // Halaman input email
  { en: 'Please enter your Andima Email to reset the password', id: 'Silakan masukkan email Andima Anda untuk mengatur ulang password' },
  { en: 'Email', id: 'Email' },
  { en: 'BACK', id: 'KEMBALI' },
  { en: 'NEXT', id: 'LANJUT' },
  { en: 'Email are required.', id: 'Email wajib diisi.' },
  { en: 'Invalid email format (example: name@andima.co.id).', id: 'Format email tidak valid (contoh: nama@andima.co.id).' },
  { en: 'Email could not be checked. Please try again.', id: 'Email tidak dapat diperiksa. Silakan coba lagi.' },
  { en: 'Unable to check email. Check your connection and try again.', id: 'Tidak dapat memeriksa email. Periksa koneksi Anda lalu coba lagi.' },

  // Pesan dari API /api/password-reset
  { en: 'Request is too large.', id: 'Permintaan terlalu besar.' },
  { en: 'Request body must be valid JSON.', id: 'Isi permintaan harus berupa JSON yang valid.' },
  { en: 'Invalid reset action.', id: 'Aksi reset tidak valid.' },
  { en: 'Too many attempts. Please wait a few minutes and try again.', id: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.' },
  { en: 'Account could not be checked. Please try again.', id: 'Akun tidak dapat diperiksa. Silakan coba lagi.' },
  { en: 'Email not found', id: 'Email tidak ditemukan' },
  { en: 'This account is not linked to a valid Auth user.', id: 'Akun ini tidak terhubung dengan pengguna Auth yang valid.' },
  { en: 'New password are required.', id: 'Password baru wajib diisi.' },
  { en: 'Password could not be checked. Please try again.', id: 'Password tidak dapat diperiksa. Silakan coba lagi.' },
  { en: 'No matching ANDIMA account was found for this email.', id: 'Tidak ditemukan akun ANDIMA yang cocok dengan email ini.' },
  { en: 'You used this password recently, Try a different password', id: 'Anda baru saja memakai password ini, gunakan password lain' },
  { en: 'Live face data is invalid. Please scan again.', id: 'Data wajah dari kamera tidak valid. Silakan pindai ulang.' },
  { en: 'Face template could not be checked. Please try again.', id: 'Template wajah tidak dapat diperiksa. Silakan coba lagi.' },
  { en: 'Face template is not registered for this email.', id: 'Template wajah belum terdaftar untuk email ini.' },
  { en: 'The saved face template is not compatible with this scanner.', id: 'Template wajah yang tersimpan tidak cocok dengan pemindai ini.' },
  { en: 'The saved face template is incomplete. Contact HR Admin.', id: 'Template wajah yang tersimpan belum lengkap. Hubungi Admin HR.' },
  { en: 'Your face does not match the email, please rescan or enter the correct email.', id: 'Wajah Anda tidak cocok dengan email, silakan pindai ulang atau masukkan email yang benar.' },
  { en: 'Password must be 8 to 15 characters long and include letters, numbers, and special characters.', id: 'Password harus 8 sampai 15 karakter dan mengandung huruf, angka, serta karakter khusus.' },
  { en: 'Complete face verification before resetting your password.', id: 'Selesaikan verifikasi wajah sebelum mengatur ulang password.' },
  { en: 'Face verification expired. Please verify your face again.', id: 'Verifikasi wajah sudah kedaluwarsa. Silakan verifikasi wajah lagi.' },
  { en: 'This account is inactive. Contact HR Admin.', id: 'Akun ini tidak aktif. Hubungi Admin HR.' },
  { en: 'Account profile could not be checked. Please try again.', id: 'Profil akun tidak dapat diperiksa. Silakan coba lagi.' },
  { en: 'Password could not be updated. Please try again.', id: 'Password tidak dapat diperbarui. Silakan coba lagi.' },
  { en: 'Password reset service is unavailable. Please try again later.', id: 'Layanan reset password sedang tidak tersedia. Silakan coba lagi nanti.' },

  // Halaman scan wajah: judul dan kartu kamera
  { en: 'Secure identity scan', id: 'Pemindaian identitas aman' },
  { en: 'Facial verification and liveness action', id: 'Verifikasi wajah dan aksi liveness' },
  { en: 'Please complete the facial verification to finish the password reset process', id: 'Silakan selesaikan verifikasi wajah untuk menyelesaikan proses reset password' },
  { en: 'Live identity input', id: 'Input identitas langsung' },
  { en: 'Camera verification', id: 'Verifikasi kamera' },
  // Tombol "Scanning" lebih dulu dari label status "Memindai": keduanya berbahasa Inggris "Scanning".
  { en: 'Scanning', id: 'Pindai' },
  { en: 'Checking', id: 'Memeriksa' },
  { en: 'Scanning', id: 'Memindai' },
  { en: 'Verified', id: 'Terverifikasi' },
  { en: 'Failed', id: 'Gagal' },
  { en: 'Ready', id: 'Siap' },
  { en: 'Face verified', id: 'Wajah terverifikasi' },
  { en: 'Face verification failed', id: 'Verifikasi wajah gagal' },
  { en: 'Preparing camera', id: 'Menyiapkan kamera' },
  { en: 'Checking face match', id: 'Memeriksa kecocokan wajah' },
  { en: 'Camera not yet active', id: 'Kamera belum aktif' },
  { en: 'Face verified successfully.', id: 'Wajah berhasil diverifikasi.' },
  { en: 'Please check your email or scan your face again.', id: 'Silakan periksa email atau pindai wajah kembali.' },
  { en: 'Loading the camera and face model…', id: 'Memuat kamera dan model wajah…' },
  { en: 'Please wait…', id: 'Tunggu sebentar…' },
  { en: 'Click Scanning to grant camera access and load the model', id: 'Klik Pindai untuk memberi akses kamera dan memuat model' },
  { en: 'Cancel Scanning', id: 'Batalkan Pemindaian' },
  { en: 'Try again', id: 'Coba lagi' },

  // Pop-up hasil scan
  { en: 'Face Verification Success', id: 'Verifikasi Wajah Berhasil' },
  { en: 'Face Verification Failed', id: 'Verifikasi Wajah Gagal' },
  { en: 'Reset session expired. Please enter your email again.', id: 'Sesi reset sudah berakhir. Silakan masukkan email Anda lagi.' },
  { en: 'Your face could not be verified. Please scan again.', id: 'Wajah Anda tidak dapat diverifikasi. Silakan pindai lagi.' },
  { en: 'Please click the OKE button to proceed with the password reset.', id: 'Silakan klik tombol OKE untuk melanjutkan reset password.' },
  { en: 'The reset service could not be reached. Please check your connection and try again.', id: 'Layanan reset tidak dapat dihubungi. Periksa koneksi Anda lalu coba lagi.' },

  // Instruksi dan status kamera
  { en: 'Face detected. Checking the match…', id: 'Wajah terdeteksi. Memeriksa kecocokan…' },
  { en: 'Only one face may be visible.', id: 'Hanya satu wajah boleh terlihat.' },
  { en: 'Lighting is too low. Move to a brighter place.', id: 'Cahaya kurang memadai. Pindah ke tempat yang lebih terang.' },
  { en: 'Position one face inside the camera frame.', id: 'Posisikan satu wajah ke dalam bingkai kamera.' },
  { en: 'Move your face a little closer to the camera.', id: 'Dekatkan wajah sedikit ke kamera.' },
  { en: 'Move a little away from the camera.', id: 'Menjauh sedikit dari kamera.' },
  { en: 'Center your face in the frame.', id: 'Posisikan wajah tepat di tengah.' },
  { en: 'Make sure your face is clearly visible and the camera is in focus.', id: 'Pastikan wajah terlihat jelas dan kamera fokus.' },
  { en: 'The face model has not produced face data yet. Make sure the camera and model have finished loading.', id: 'Model belum menghasilkan data wajah. Pastikan kamera dan model selesai dimuat.' },
  { en: 'Face detected. Follow the liveness instructions on the camera.', id: 'Wajah terdeteksi. Ikuti instruksi liveness di kamera.' },
  { en: 'Face the camera and hold still briefly.', id: 'Hadap lurus ke kamera dan tahan sebentar.' },
  { en: 'Preparing the camera and face model…', id: 'Menyiapkan kamera dan model wajah…' },
  { en: 'Camera active. Follow the instructions shown.', id: 'Kamera aktif. Ikuti instruksi yang muncul.' },
  { en: 'Press Scanning to turn on the camera.', id: 'Tekan Pindai untuk mengaktifkan kamera.' },
  { en: 'Press Scanning to try face verification again.', id: 'Tekan Pindai untuk mencoba verifikasi wajah lagi.' },
  { en: 'The face model failed to process the camera. Try starting again.', id: 'Model wajah gagal memproses kamera. Coba mulai lagi.' },
  { en: 'This browser does not support camera access.', id: 'Browser ini tidak mendukung akses kamera.' },
  { en: 'Camera permission has not been granted. Allow camera access in your browser and try again.', id: 'Izin kamera belum diberikan. Izinkan akses kamera di browser lalu coba lagi.' },
  { en: 'No camera was found. Connect or select an available camera and try again.', id: 'Kamera tidak ditemukan. Sambungkan atau pilih kamera yang tersedia lalu coba lagi.' },
  { en: 'The camera is being used by another app. Close that app and try again.', id: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.' },
  { en: 'The face model failed to load. Check your internet connection and browser WebGL support.', id: 'Model wajah gagal dimuat. Periksa koneksi internet dan dukungan WebGL browser.' },

  // Halaman password baru
  { en: 'Please enter and confirm your new password.', id: 'Silakan masukkan dan konfirmasi password baru Anda.' },
  { en: 'New Password', id: 'Password Baru' },
  { en: 'Confirm Password', id: 'Konfirmasi Password' },
  { en: 'CONFIRM', id: 'KONFIRMASI' },
  { en: 'Confirm password are required.', id: 'Konfirmasi password wajib diisi.' },
  { en: 'The confirmed password does not match the new password.', id: 'Konfirmasi password tidak sama dengan password baru.' },
  { en: 'Your password has been successfully changed; please use the new password to log in', id: 'Password Anda berhasil diubah; silakan gunakan password baru untuk login' },
];

// Teks asli (Inggris atau Indonesia, sama seperti sumber PISD-B) -> pasangan terjemahannya.
const dictionary = new Map<string, Pair>();
for (const pair of pairs) {
  if (!dictionary.has(pair.en)) dictionary.set(pair.en, pair);
  if (!dictionary.has(pair.id)) dictionary.set(pair.id, pair);
}
// Teks sumber PISD-B yang menyebut tombol "Scanning" di kalimat Indonesia.
const aliases: Record<string, string> = {
  'Tekan Scanning untuk mengaktifkan kamera.': 'Press Scanning to turn on the camera.',
  'Tekan Scanning untuk mencoba verifikasi wajah lagi.': 'Press Scanning to try face verification again.',
};
for (const [source, english] of Object.entries(aliases)) {
  const pair = dictionary.get(english);
  if (pair) dictionary.set(source, pair);
}

// Status kamera yang berisi angka frame.
const patterns: Array<{ match: RegExp; render: (groups: string[], language: Language) => string }> = [
  {
    match: /^(?:Wajah stabil\. Memeriksa kecocokan|Face is steady\. Checking the match) \((\d+)\/(\d+)\)…$/,
    render: ([done, total], language) => language === 'en'
      ? `Face is steady. Checking the match (${done}/${total})…`
      : `Wajah stabil. Memeriksa kecocokan (${done}/${total})…`,
  },
  {
    match: /^(?:Hadap lurus ke kamera\. Frame terkumpul|Face the camera directly\. Frames collected): (\d+)\/(\d+)\.$/,
    render: ([done, total], language) => language === 'en'
      ? `Face the camera directly. Frames collected: ${done}/${total}.`
      : `Hadap lurus ke kamera. Frame terkumpul: ${done}/${total}.`,
  },
];

export function translateReset(text: string, language: Language): string {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const pair = dictionary.get(trimmed);
  let translated: string | null = pair ? pair[language] : null;
  if (!translated) {
    for (const pattern of patterns) {
      const found = trimmed.match(pattern.match);
      if (found) {
        translated = pattern.render(found.slice(1), language);
        break;
      }
    }
  }
  if (!translated) return text;
  // Pertahankan spasi di awal/akhir teks asli (mis. "Liveness ").
  const leading = text.slice(0, text.length - text.trimStart().length);
  const trailing = text.slice(text.trimEnd().length);
  return `${leading}${translated}${trailing}`;
}

/** Pengganti <Text> PISD-B untuk halaman lupa password. `dynamic` diterima agar pemakaiannya sama dengan PISD-B. */
export function Text({ children }: { children?: ReactNode; dynamic?: boolean }) {
  const { language } = useLanguage();
  if (typeof children === 'string') return <>{translateReset(children, language)}</>;
  return <>{children}</>;
}
