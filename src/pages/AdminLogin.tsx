import { FormEvent, useState } from "react";
import { Alert, Button, Paper, TextField } from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import { Navigate, useNavigate } from "react-router-dom";
import { BRAND_LOGOS, BRAND_NAME } from "../config/branding";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured, supabaseConfigError } from "../services/supabase/client";
import "../styles/AdminLogin.scss";

const loginErrorMessage = () => "Email o contraseña incorrectos.";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { session, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (session) return <Navigate to="/admin" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!isSupabaseConfigured) {
      setError(supabaseConfigError ?? "Configura las variables de Supabase para usar el login real.");
      return;
    }

    try {
      setIsSubmitting(true);
      await signIn(email.trim(), password);
      navigate("/admin");
    } catch {
      setError(loginErrorMessage());
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login">
      <Paper className="admin-login__card">
        <img src={BRAND_LOGOS.login} alt={BRAND_NAME} />
        <LockIcon className="admin-login__icon" />
        <h1>Entrar al panel</h1>
        <p>Administra productos, textos, ingresos y egresos del polirubro.</p>

        <form onSubmit={submit}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            fullWidth
            required
            autoFocus
          />
          <TextField
            label="Contraseña"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            fullWidth
            required
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={isSubmitting}>
            Ingresar
          </Button>
        </form>
      </Paper>
    </main>
  );
}
