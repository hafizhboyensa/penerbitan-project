import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cek sesi saat aplikasi pertama dimuat (cookie httpOnly).
  useEffect(() => {
    let aktif = true;
    api
      .get("/auth/me")
      .then((res) => aktif && setUser(res.data))
      .catch(() => aktif && setUser(null))
      .finally(() => aktif && setLoading(false));
    return () => {
      aktif = false;
    };
  }, []);

  const login = useCallback(async (identifier, password) => {
    const res = await api.post("/auth/login", { identifier, password });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api.post("/auth/register", payload);
    return res.data;
  }, []);

  const verifyOtp = useCallback(async (email, otp) => {
    const res = await api.post("/auth/verify-otp", { email, otp });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const resendOtp = useCallback(async (email, kanal_verifikasi) => {
    const res = await api.post("/auth/resend-otp", { email, kanal_verifikasi });
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Tetap ke landing page walau permintaan ke server gagal.
    } finally {
      // Reload penuh ke landing page tanpa setUser(null) lebih dulu:
      // state auth di-reset saat aplikasi dimuat ulang, sehingga guard
      // rute terproteksi tidak sempat me-render halaman login.
      window.location.replace("/");
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const res = await api.put("/auth/profile", payload);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const changePassword = useCallback(async (payload) => {
    const res = await api.put("/auth/password", payload);
    return res.data;
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    const res = await api.post("/auth/google", { credential });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      login,
      loginWithGoogle,
      register,
      verifyOtp,
      resendOtp,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, loading, login, loginWithGoogle, register, verifyOtp, resendOtp, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
};

export default AuthContext;
