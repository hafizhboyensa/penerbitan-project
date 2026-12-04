import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import api, { getErrorMessage } from "../../lib/api";

/**
 * Tombol "Masuk dengan Google" menggunakan GoogleLogin resmi.
 */
const GoogleLoginButton = ({
  redirectTo = null,
}) => {
  const [error, setError] = useState("");

  const handleSuccess = async (credentialResponse) => {
    setError("");
    try {
      const token = credentialResponse.credential;
      const res = await api.post("/auth/google", { credential: token });
      const { user, profilBelumLengkap } = res.data;

      if (profilBelumLengkap) {
        // Simpan email sementara di sessionStorage untuk form lengkapi profil
        sessionStorage.setItem("google_email_pending", user.email);
        window.location.href = "/lengkapi-profil-google";
      } else {
        if (redirectTo) {
          window.location.href = redirectTo;
        } else {
          window.location.href =
            user?.role === "admin" ? "/panel" : "/penulis/status";
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "Login dengan Google gagal."));
    }
  };

  const handleError = () => {
    setError("Login dengan Google dibatalkan atau gagal.");
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex justify-center [&>div]:w-full">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={handleError}
          text="signin_with"
          shape="rectangular"
          size="large"
          width="100%"
        />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600 text-center">
          {error}
        </p>
      )}
    </div>
  );
};

export default GoogleLoginButton;
