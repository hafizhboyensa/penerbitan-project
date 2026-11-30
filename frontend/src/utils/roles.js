/** Halaman utama tiap role setelah login. */
export const getHomePath = (role) => {
  if (role === "super_admin" || role === "admin") return "/panel";
  return "/penulis/status";
};

/** Tujuan menu "Profil Saya" di topbar. */
export const getProfilePath = (role) => {
  if (role === "super_admin" || role === "admin") return "/panel";
  return "/penulis/profil";
};
