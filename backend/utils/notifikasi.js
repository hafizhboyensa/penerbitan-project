import env from "../config/env.js";

const KANAL_VALID = ["sistem", "email"];

export const buatNotifikasi = async (
  client,
  { id_pengguna, id_naskah = null, judul = null, pesan, jenis = "umum", kanal = "sistem" }
) => {
  if (!id_pengguna) return null;

  const kanalAman = KANAL_VALID.includes(kanal) ? kanal : "sistem";
  const hasil = await client.query(
    `INSERT INTO notifikasi
       (id_pengguna, id_naskah, judul, pesan, jenis, kanal, sudah_dibaca, tanggal_kirim)
     VALUES ($1, $2, $3, $4, $5, $6, false, now())
     RETURNING *`,
    [id_pengguna, id_naskah, judul, pesan, jenis, kanalAman]
  );

  return hasil.rows[0];
};

/**
 * Mode console dipakai selama development. Saat EMAIL_MODE=smtp,
 * fungsi ini nanti bisa diganti dengan nodemailer tanpa mengubah pemanggil.
 */
export const kirimEmail = async ({ to, subject, text }) => {
  if (env.emailMode === "console") {
    console.log("\n=== EMAIL (console) ===");
    console.log(`To      : ${to}`);
    console.log(`Subject : ${subject}`);
    console.log(text);
    console.log("=== END EMAIL ===\n");
    return { mode: "console" };
  }

  console.warn(`EMAIL_MODE=${env.emailMode} belum didukung. Email ke ${to} tidak dikirim.`);
  return { mode: env.emailMode, skipped: true };
};

export const kirimEmailResetPassword = async ({ email, nama, token }) => {
  const url = `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return kirimEmail({
    to: email,
    subject: `Reset kata sandi akun ${nama}`,
    text: `Halo ${nama},\n\nKami menerima permintaan reset kata sandi.\nBuka tautan berikut (berlaku 30 menit):\n${url}\n\nAbaikan email ini jika Anda tidak meminta reset.`,
  });
};
