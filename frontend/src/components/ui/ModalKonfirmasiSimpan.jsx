import Modal from "./Modal";

/**
 * Modal konfirmasi sebelum data disimpan.
 * `onBatal` menutup modal (halaman menjaga agar tidak tertutup saat loading);
 * `onConfirm` menjalankan penyimpanan.
 */
const ModalKonfirmasiSimpan = ({
  open,
  onBatal,
  onConfirm,
  memuat = false,
  judul = "Konfirmasi Simpan",
  isi = "Simpan perubahan ini? Data yang diubah akan langsung tersimpan.",
  labelTombol = "Simpan",
}) => (
  <Modal
    open={open}
    onClose={onBatal}
    title={judul}
    size="sm"
    kelasZ="z-[70]"
    footer={
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onBatal}
          className="btn-outline"
          disabled={memuat}
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="btn-primary"
          disabled={memuat}
        >
          {memuat ? "Menyimpan…" : labelTombol}
        </button>
      </div>
    }
  >
    <p className="text-sm leading-6 text-muted">{isi}</p>
  </Modal>
);

export default ModalKonfirmasiSimpan;
