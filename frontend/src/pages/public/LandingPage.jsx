import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PublicNavbar from "../../components/layout/PublicNavbar";
import PublicFooter from "../../components/layout/PublicFooter";
import PaketCard from "../../components/PaketCard";
import api from "../../lib/api";
import { formatRupiah } from "../../lib/format";

const CheckIcon = ({ className = "w-4 h-4 shrink-0" }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M13.3333 4L5.99999 11.3333L2.66666 8"
      strokeWidth="1.66667"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="#00A63E"
    />
  </svg>
);

const ArrowRightSmall = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-4 h-4 shrink-0"
  >
    <path
      d="M3 8H12.3333"
      stroke="#CAD5E2"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7.66667 3.33334L12.3333 8L7.66667 12.6667"
      stroke="#CAD5E2"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Ubah data layanan dari API menjadi bentuk kartu bersama (PaketCard). */
const kePaketKartu = (layanan) => ({
  id: layanan.id_layanan,
  nama: layanan.nama_layanan,
  deskripsi: layanan.deskripsi ?? "",
  harga:
    layanan.satuan === "bab"
      ? `${formatRupiah(layanan.biaya ?? 0)} / bab`
      : formatRupiah(layanan.biaya ?? 0),
  ketentuan: layanan.ketentuan ?? "",
  benefit: layanan.benefit ?? "",
  bestseller: Boolean(layanan.bestseller),
});

const PIPELINE_STEPS = [
  {
    label: "Naskah Diterima",
    pillBg: "bg-[#EFF6FF]",
    dotBg: "bg-[#155DFC]",
    textColor: "text-[#1447E6]",
    ring: "shadow-[0_0_0_1px_rgba(21,93,252,0.2)_inset]",
  },
  {
    label: "Proses Editing",
    pillBg: "bg-[#F5F3FF]",
    dotBg: "bg-[#7F22FE]",
    textColor: "text-[#7008E7]",
    ring: "shadow-[0_0_0_1px_rgba(127,34,254,0.2)_inset]",
  },
  {
    label: "Pengajuan ISBN",
    pillBg: "bg-[#FFF7ED]",
    dotBg: "bg-[#FF6900]",
    textColor: "text-[#CA3500]",
    ring: "shadow-[0_0_0_1px_rgba(245,73,0,0.25)_inset]",
  },
  {
    label: "Proses Cetak",
    pillBg: "bg-[#F0FDFA]",
    dotBg: "bg-[#009689]",
    textColor: "text-[#00786F]",
    ring: "shadow-[0_0_0_1px_rgba(0,150,137,0.2)_inset]",
  },
  {
    label: "Terbit",
    pillBg: "bg-[#F0FDF4]",
    dotBg: "bg-[#00A63E]",
    textColor: "text-[#008236]",
    ring: "shadow-[0_0_0_1px_rgba(0,166,62,0.2)_inset]",
  },
];

export default function LandingPage() {
  const carouselRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [paketAPI, setPaketAPI] = useState(null);

  useEffect(() => {
    let aktif = true;

    api
      .get("/layanan")
      .then((res) => {
        if (!aktif) return;
        setPaketAPI((res.data.layanan ?? []).map(kePaketKartu));
      })
      .catch(() => {
        if (aktif) setPaketAPI([]);
      });

    return () => {
      aktif = false;
    };
  }, []);

  const daftarPaket = paketAPI ?? [];

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setScrollProgress(maxScroll > 0 ? el.scrollLeft / maxScroll : 0);
  };

  const scrollCarousel = (direction) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 364, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col bg-[#F8FAFC] min-h-screen w-full font-inter text-[#0F172B]">
      {/* Navbar */}
      <PublicNavbar />

      {/* Hero Section */}
      <section
        id="top"
        className="relative w-full min-h-[467px] bg-[#0F2036] overflow-hidden flex items-center"
      >
        <img
          src="/ImageTumpukanBukuDiSampingBukuCatatanDanPenaDiAtasMejaKayu.png"
          className="absolute inset-0 w-full h-full object-cover"
          alt="Tumpukan buku di samping buku catatan dan pena di atas meja kayu"
        />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(15,32,54,0.95)_0%,rgba(15,32,54,0.75)_50%,rgba(15,32,54,0.45)_100%)]" />
        <div className="relative z-10 mx-auto max-w-[1280px] w-full px-6 py-16">
          <div className="max-w-[672px]">
            <h1 className="text-[#FFB900] font-lora text-4xl sm:text-5xl font-bold leading-[1.15] tracking-[-0.025em]">
              Dari naskah hingga buku terbit, semua terpantau di satu tempat.
            </h1>
            <div className="flex flex-wrap items-center gap-3 pt-8">
              <Link
                to="/register"
                className="cursor-pointer whitespace-nowrap flex px-6 h-12 justify-center items-center gap-2 rounded-lg bg-[#FE9A00] hover:bg-[#e58b00] transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)]"
              >
                <span className="text-[#0F172B] text-base font-semibold leading-6">
                  Daftar Sekarang
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                >
                  <path
                    d="M4.16667 10H15.8333"
                    stroke="#0F172B"
                    strokeWidth="1.66667"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10 4.16666L15.8333 10L10 15.8333"
                    stroke="#0F172B"
                    strokeWidth="1.66667"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
              <Link
                to="/login"
                className="cursor-pointer whitespace-nowrap flex px-6 h-12 justify-center items-center gap-2 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 transition-colors text-white text-base font-semibold leading-6"
              >
                Masuk ke Akun
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Tentang Kami & Misi */}
      <section id="tentang" className="w-full scroll-mt-20 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="max-w-[827px]">
            <p className="text-[#BB4D00] text-sm font-semibold leading-5 tracking-[0.025em]">
              Tentang kami
            </p>
            <h2 className="mt-2 text-[#172E4B] font-lora text-3xl sm:text-4xl font-bold leading-[1.25]">
              Selamat datang di Jasa Penerbit Buku kami!
            </h2>
            <div className="mt-6 space-y-5 text-[#45556C] text-base sm:text-lg leading-[29.25px]">
              <p>
                Kami adalah mitra yang tepat untuk mewujudkan impian Anda
                menjadi seorang penulis yang diterbitkan. Dengan pengalaman
                dalam industri penerbitan dan tim yang berdedikasi, kami siap
                membantu Anda menerbitkan karya Anda dengan profesionalisme dan
                kreativitas.
              </p>
              <p>
                Kami perusahaan penerbit buku yang berdedikasi untuk
                menginspirasi dan memberdayakan penulis untuk mewujudkan impian
                mereka menjadi penulis yang diterbitkan. Sebagai mitra tepercaya
                bagi para penulis, kami berkomitmen untuk menyediakan layanan
                penerbitan yang profesional, kreatif, dan terpercaya.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-8">
              {["Profesional", "Kreatif", "Terpercaya"].map((item) => (
                <div
                  key={item}
                  className="flex py-1.5 px-3 items-center gap-1.5 rounded-full bg-[#F0F4F9]"
                >
                  <CheckIcon />
                  <span className="text-[#1E3A5F] text-sm font-semibold leading-5">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Misi Card */}
          <div className="mt-12 rounded-2xl bg-[#1E3A5F] shadow-[0_12px_40px_-8px_rgba(15,23,42,0.22)] p-8 sm:p-10 relative overflow-hidden">
            <div className="rounded-full bg-[#FE9A00]/20 w-56 h-56 absolute -right-12 -top-16 pointer-events-none" />
            <div className="relative z-10">
              <div className="flex justify-center items-center rounded-xl bg-[#FE9A00] w-12 h-12">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6"
                >
                  <circle cx="12" cy="12" r="10" stroke="#172E4B" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6" stroke="#172E4B" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" stroke="#172E4B" strokeWidth="2" />
                </svg>
              </div>
              <p className="mt-6 text-[#FFB900] text-sm font-semibold leading-5 tracking-[0.14em] uppercase">
                Misi
              </p>
              <p className="mt-3 text-white font-lora text-xl sm:text-2xl font-semibold leading-[33px] max-w-[748px]">
                Menjadi pilihan utama bagi penulis yang ingin menerbitkan karya
                mereka dengan kualitas terbaik dan mencapai kesuksesan dalam
                industri penerbitan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Kerja */}
      <section
        id="cara-kerja"
        className="w-full scroll-mt-20 border-t border-slate-200 bg-[#F8FAFC] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="max-w-[672px]">
            <p className="text-[#BB4D00] text-sm font-semibold leading-5 tracking-[0.025em]">
              Cara kerja
            </p>
            <h2 className="mt-2 text-[#172E4B] font-lora text-3xl sm:text-4xl font-bold leading-10">
              Tiga langkah, tanpa ribet
            </h2>
            <p className="mt-3 text-[#45556C] text-base sm:text-lg leading-7">
              Tidak perlu lagi mengirim berkas lewat chat dan menunggu kabar.
              Semua tercatat rapi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            {/* Step 01 */}
            <div className="relative flex flex-col items-start p-8 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04),0_4px_16px_-4px_rgba(15,23,42,0.08)]">
              <span className="absolute right-6 top-6 text-[#F1F5F9] font-lora text-5xl font-bold leading-[48px] select-none">
                01
              </span>
              <div className="flex justify-center items-center rounded-xl bg-[#1E3A5F] w-12 h-12">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6"
                >
                  <path
                    d="M16 21V19C16 17.9391 15.5786 16.9217 14.8284 16.1716C14.0783 15.4214 13.0609 15 12 15H6C4.93913 15 3.92172 15.4214 3.17157 16.1716C2.42143 16.9217 2 17.9391 2 19V21"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="9"
                    cy="7"
                    r="4"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M19 8V14"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 11H16"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="mt-6 text-[#0F172B] text-xl font-semibold leading-7">
                Daftar akun
              </h3>
              <p className="mt-2 text-[#45556C] text-base leading-[26px]">
                Buat akun penulis dengan email dan nomor kontak aktif. Hanya
                butuh satu menit.
              </p>
            </div>

            {/* Step 02 */}
            <div className="relative flex flex-col items-start p-8 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04),0_4px_16px_-4px_rgba(15,23,42,0.08)]">
              <span className="absolute right-6 top-6 text-[#F1F5F9] font-lora text-5xl font-bold leading-[48px] select-none">
                02
              </span>
              <div className="flex justify-center items-center rounded-xl bg-[#1E3A5F] w-12 h-12">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6"
                >
                  <path
                    d="M6 22C5.46957 22 4.96086 21.7893 4.58579 21.4142C4.21071 21.0391 4 20.5304 4 20V4C4 3.46957 4.21071 2.96086 4.58579 2.58579C4.96086 2.21072 5.46957 2 6 2H14C14.3166 1.99949 14.6301 2.06161 14.9225 2.18277C15.215 2.30394 15.4806 2.48176 15.704 2.706L19.292 6.294C19.5168 6.51751 19.6952 6.78335 19.8167 7.07616C19.9382 7.36898 20.0005 7.68297 20 8V20C20 20.5304 19.7893 21.0391 19.4142 21.4142C19.0391 21.7893 18.5304 22 18 22H6Z"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M14 2V7C14 7.26522 14.1054 7.51957 14.2929 7.70711C14.4804 7.89464 14.7348 8 15 8H20"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 12V18"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M15 15L12 12L9 15"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="mt-6 text-[#0F172B] text-xl font-semibold leading-7">
                Pesan &amp; unggah naskah
              </h3>
              <p className="mt-2 text-[#45556C] text-base leading-[26px]">
                Pilih paket, isi data naskah, unggah berkas (PDF/DOC/DOCX) dan
                bukti transfer.
              </p>
            </div>

            {/* Step 03 */}
            <div className="relative flex flex-col items-start p-8 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04),0_4px_16px_-4px_rgba(15,23,42,0.08)]">
              <span className="absolute right-6 top-6 text-[#F1F5F9] font-lora text-5xl font-bold leading-[48px] select-none">
                03
              </span>
              <div className="flex justify-center items-center rounded-xl bg-[#1E3A5F] w-12 h-12">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6"
                >
                  <path
                    d="M22 12H19.52C19.083 11.9991 18.6577 12.1413 18.3091 12.405C17.9606 12.6686 17.708 13.0392 17.59 13.46L15.24 21.82C15.2249 21.8719 15.1933 21.9175 15.15 21.95C15.1067 21.9825 15.0541 22 15 22C14.9459 22 14.8933 21.9825 14.85 21.95C14.8067 21.9175 14.7751 21.8719 14.76 21.82L9.24 2.18C9.22485 2.12807 9.19327 2.08246 9.15 2.05C9.10673 2.01754 9.05409 2 9 2C8.94591 2 8.89327 2.01754 8.85 2.05C8.80673 2.08246 8.77515 2.12807 8.76 2.18L6.41 10.54C6.29246 10.9592 6.04138 11.3285 5.69486 11.592C5.34835 11.8555 4.92532 11.9988 4.49 12H2"
                    stroke="#FFB900"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="mt-6 text-[#0F172B] text-xl font-semibold leading-7">
                Pantau status
              </h3>
              <p className="mt-2 text-[#45556C] text-base leading-[26px]">
                Lihat perkembangan naskah dari editing hingga terbit, lengkap
                dengan catatan admin.
              </p>
            </div>
          </div>

          {/* 5-Stage Pipeline */}
          <div className="mt-10 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white">
            <p className="text-[#0F172B] text-sm font-semibold leading-5">
              Lima tahap yang selalu bisa Anda pantau
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {PIPELINE_STEPS.map((step, idx) => (
                <div key={step.label} className="flex items-center gap-2">
                  <div
                    className={`flex py-1 px-2.5 items-center gap-1.5 rounded-full ${step.pillBg} ${step.ring}`}
                  >
                    <span className={`rounded-full ${step.dotBg} w-1.5 h-1.5`} />
                    <span
                      className={`${step.textColor} text-xs font-semibold leading-4`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < PIPELINE_STEPS.length - 1 && <ArrowRightSmall />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Paket Penerbitan */}
      <section id="paket" className="w-full scroll-mt-20 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="max-w-[672px]">
            <p className="text-[#BB4D00] text-sm font-semibold leading-5 tracking-[0.025em]">
              Paket penerbitan
            </p>
            <h2 className="mt-2 text-[#172E4B] font-lora text-3xl sm:text-4xl font-bold leading-10">
              Pilih paket sesuai kebutuhan Anda
            </h2>
            <p className="mt-3 text-[#45556C] text-base sm:text-lg leading-7">
              Enam paket dengan harga transparan, semuanya sudah termasuk ISBN.
              Pembayaran cukup transfer bank dan unggah bukti.
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4 mt-10">
            <div className="flex items-center gap-2">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-4 h-4 shrink-0"
              >
                <path
                  d="M12.6667 5.33334L15.3333 8L12.6667 10.6667"
                  stroke="#62748E"
                  strokeWidth="1.33333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M1.33333 8H14.6667"
                  stroke="#62748E"
                  strokeWidth="1.33333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3.33333 5.33334L0.666664 8L3.33333 10.6667"
                  stroke="#62748E"
                  strokeWidth="1.33333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-[#62748E] text-sm leading-5">
                Geser untuk melihat semua paket
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Paket sebelumnya"
                onClick={() => scrollCarousel(-1)}
                className={`cursor-pointer flex justify-center items-center rounded-full border border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] w-11 h-11 transition-opacity ${
                  scrollProgress <= 0.02 ? "opacity-40" : "hover:bg-slate-50"
                }`}
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                >
                  <path
                    d="M12.5 15L7.5 10L12.5 5"
                    stroke="#1E3A5F"
                    strokeWidth="1.66667"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Paket berikutnya"
                onClick={() => scrollCarousel(1)}
                className={`cursor-pointer flex justify-center items-center rounded-full border border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] w-11 h-11 transition-opacity ${
                  scrollProgress >= 0.98 ? "opacity-40" : "hover:bg-slate-50"
                }`}
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                >
                  <path
                    d="M7.5 15L12.5 10L7.5 5"
                    stroke="#1E3A5F"
                    strokeWidth="1.66667"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Horizontal Carousel */}
          <div className="relative mt-5">
            <div
              ref={carouselRef}
              onScroll={handleScroll}
              className="no-scrollbar flex items-stretch gap-6 overflow-x-auto scroll-smooth pt-2 pb-6 pr-12 snap-x snap-mandatory"
            >
              {paketAPI === null ? (
                <p className="py-10 text-sm text-[#62748E]">Memuat paket penerbitan…</p>
              ) : daftarPaket.length === 0 ? (
                <p className="py-10 text-sm text-[#62748E]">
                  Paket belum tersedia. Silakan kembali lagi nanti.
                </p>
              ) : (
                daftarPaket.map((pkg) => (
                  <PaketCard
                    key={pkg.id}
                    paket={pkg}
                    className="snap-start shrink-0 w-[320px] sm:w-[340px]"
                  >
                    <Link
                      to="/login"
                      className="cursor-pointer whitespace-nowrap flex px-4 justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] w-full h-11 text-white text-[15px] font-semibold"
                    >
                      Pilih Paket
                    </Link>
                  </PaketCard>
                ))
              )}
            </div>

            {/* Right edge fade */}
            <div className="pointer-events-none hidden md:block absolute right-0 top-0 bottom-6 w-12 bg-[linear-gradient(270deg,#FFFFFF_0%,rgba(255,255,255,0.85)_40%,rgba(255,255,255,0)_100%)]" />
          </div>

          {/* Scroll indicator bar */}
          {daftarPaket.length > 0 && (
            <div className="flex justify-center pt-2">
              <div className="rounded-full bg-[#E2E8F0] w-80 h-1 overflow-hidden relative">
                <div
                  className="rounded-full bg-[#1E3A5F] h-1 w-[125px] transition-transform duration-150"
                  style={{
                    transform: `translateX(${scrollProgress * (320 - 125)}px)`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Video Ulasan Buku */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04),0_4px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col md:flex-row">
            <div className="relative w-full md:w-80 h-48 md:h-auto bg-[#172E4B] shrink-0">
              <img
                src="/ImageCuplikanVideoUlasanBukuLiterasiLangsungTerbit.png"
                className="opacity-90 w-full h-full object-cover"
                alt="Cuplikan video ulasan buku Literasi Langsung Terbit"
              />
              <div className="absolute inset-0 flex justify-center items-center">
                <button
                  type="button"
                  aria-label="Putar video ulasan buku"
                  className="cursor-pointer flex justify-center items-center rounded-full bg-[#E7000B] hover:bg-[#c9000a] transition-colors shadow-[0_12px_40px_-8px_rgba(15,23,42,0.22)] w-14 h-14"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-6 h-6 ml-0.5"
                  >
                    <path
                      d="M5 4.99998C4.9999 4.64807 5.09265 4.30237 5.26888 3.99777C5.44512 3.69318 5.69861 3.44047 6.00375 3.26518C6.30889 3.08988 6.65488 2.99821 7.00679 2.9994C7.3587 3.0006 7.70406 3.09462 8.008 3.27198L20.005 10.27C20.3078 10.4457 20.5591 10.6977 20.7339 11.001C20.9088 11.3042 21.0009 11.6481 21.0012 11.9981C21.0015 12.3482 20.91 12.6922 20.7357 12.9957C20.5614 13.2993 20.3105 13.5518 20.008 13.728L8.008 20.728C7.70406 20.9053 7.3587 20.9994 7.00679 21.0006C6.65488 21.0018 6.30889 20.9101 6.00375 20.7348C5.69861 20.5595 5.44512 20.3068 5.26888 20.0022C5.09265 19.6976 4.9999 19.3519 5 19V4.99998Z"
                      fill="white"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-6 flex flex-col justify-center gap-2 flex-1">
              <p className="text-[#BB4D00] text-xs font-semibold leading-4 tracking-[0.025em]">
                Benefit di semua paket
              </p>
              <h3 className="text-[#0F172B] text-xl font-semibold leading-7">
                Video Ulasan Buku
              </h3>
              <p className="text-[#45556C] text-sm leading-[22.75px] max-w-[480px]">
                Setiap buku yang terbit mendapat video ulasan untuk promosi.
                Lihat contohnya di kanal YouTube @langsungterbit.
              </p>
              <div className="pt-1">
                <a
                  href="https://www.youtube.com/@langsungterbit"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-[#1E3A5F] hover:underline text-sm font-semibold leading-5"
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4"
                  >
                    <circle cx="8" cy="8" r="6.66667" stroke="#1E3A5F" strokeWidth="1.33333" />
                    <path
                      d="M6.66667 5.33334L10.6667 8L6.66667 10.6667V5.33334Z"
                      stroke="#1E3A5F"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Tonton Video Ulasan Buku</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="w-full bg-white pb-24">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="rounded-3xl bg-[#1E3A5F] px-6 py-14 sm:py-16 relative overflow-hidden flex flex-col items-center text-center">
            <div className="rounded-full bg-[#FE9A00]/20 w-72 h-72 absolute -right-12 -top-20 pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center max-w-[680px]">
              <svg
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-10 h-10"
              >
                <path
                  d="M33.3333 21.6667C33.3333 30 27.5 34.1667 20.5667 36.5834C20.2036 36.7064 19.8092 36.7005 19.45 36.5667C12.5 34.1667 6.66667 30 6.66667 21.6667V10C6.66667 9.558 6.84226 9.13408 7.15482 8.82152C7.46738 8.50896 7.89131 8.33337 8.33333 8.33337C11.6667 8.33337 15.8333 6.33337 18.7333 3.80004C19.0864 3.49837 19.5356 3.33263 20 3.33263C20.4644 3.33263 20.9136 3.49837 21.2667 3.80004C24.1833 6.35004 28.3333 8.33337 31.6667 8.33337C32.1087 8.33337 32.5326 8.50896 32.8452 8.82152C33.1577 9.13408 33.3333 9.558 33.3333 10V21.6667Z"
                  stroke="#FFB900"
                  strokeWidth="3.33333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 20L18.3333 23.3333L25 16.6667"
                  stroke="#FFB900"
                  strokeWidth="3.33333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <h2 className="mt-4 text-white font-lora text-3xl sm:text-4xl font-bold leading-tight">
                Naskah Anda tidak akan tercecer lagi
              </h2>
              <p className="mt-3 text-[#E1E9F2] text-base sm:text-lg leading-7">
                Daftar gratis dan ajukan naskah pertama Anda hari ini.
              </p>
              <div className="flex flex-wrap justify-center items-center gap-3 mt-8">
                <Link
                  to="/register"
                  className="cursor-pointer whitespace-nowrap px-6 h-12 rounded-lg bg-[#FE9A00] hover:bg-[#e58b00] transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-[#0F172B] text-base font-semibold"
                >
                  Daftar Sekarang
                </Link>
                <Link
                  to="/login"
                  className="cursor-pointer whitespace-nowrap px-6 h-12 rounded-lg bg-transparent hover:bg-white/10 transition-colors shadow-[0_0_0_1px_rgba(255,255,255,0.3)] text-white text-base font-semibold"
                >
                  Saya sudah punya akun
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <PublicFooter />
    </div>
  );
}
