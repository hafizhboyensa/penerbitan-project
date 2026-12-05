import nodemailer from "nodemailer";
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
 * Mengirim email menggunakan Nodemailer jika SMTP dikonfigurasi,
 * atau console log jika EMAIL_MODE=console.
 */
export const kirimEmail = async ({ to, subject, text }) => {
  // Host contoh (smtp.example.com) atau host kosong tidak mungkin dihubungi.
  const smtpSiap =
    env.emailMode === "smtp" &&
    Boolean(env.smtp.host) &&
    !env.smtp.host.includes("example.com");

  if (!smtpSiap) {
    if (env.isProduction) {
      throw new Error(
        "SMTP belum dikonfigurasi dengan benar. Periksa SMTP_HOST, SMTP_USER, dan SMTP_PASS."
      );
    }
    console.log("\n=== EMAIL (console) ===");
    console.log(`To      : ${to}`);
    console.log(`Subject : ${subject}`);
    console.log(text);
    console.log("=== END EMAIL ===\n");
    return { mode: "console" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });

    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
    });
    return { mode: "smtp", success: true };
  } catch (error) {
    console.error("Gagal mengirim email via SMTP:", error);
    throw new Error(`Gagal mengirim email: ${error.message}`);
  }
};

/**
 * Mengirim pesan WhatsApp menggunakan API Fonnte.
 */
export const kirimWhatsAppFonnte = async ({ target, message }) => {
  const token = env.fonnteToken;
  if (!token) {
    console.log("\n=== WHATSAPP FONNTE (simulation) ===");
    console.log(`Target  : ${target}`);
    console.log(`Message : ${message}`);
    console.log("=== END WHATSAPP ===\n");
    return { mode: "simulation", success: true };
  }

  try {
    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target,
        message,
        countryCode: "62",
      }),
    });

    const data = await response.json();
    if (!data.status) {
      throw new Error(data.reason || "Gagal mengirim WhatsApp via Fonnte");
    }
    return { mode: "fonnte", success: true, data };
  } catch (error) {
    console.error("Gagal mengirim WhatsApp via Fonnte:", error);
    throw new Error(`Gagal mengirim WhatsApp: ${error.message}`);
  }
};

export const kirimEmailResetPassword = async ({ email, nama, token }) => {
  const url = `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return kirimEmail({
    to: email,
    subject: `Reset kata sandi akun ${nama}`,
    text: `Halo ${nama},\n\nKami menerima permintaan reset kata sandi.\nBuka tautan berikut (berlaku 30 menit):\n${url}\n\nAbaikan email ini jika Anda tidak meminta reset.`,
  });
};
