import { FormEvent, useEffect, useState } from "react";
import { Alert, Button, Paper, TextField } from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import { useStore } from "../../context/StoreContext";
import type { StoreSettings } from "../../types";
import { onlyNumbers } from "../../utils/format";
import "../../styles/AdminPages.scss";

export default function AdminSettings() {
  const { settings, updateSettings, error } = useStore();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (isSaving) return;

    if (!form.businessName.trim()) {
      setFormError("El nombre del negocio es obligatorio.");
      return;
    }

    if (!onlyNumbers(form.whatsapp)) {
      setFormError("El WhatsApp necesita al menos un numero para armar el link.");
      return;
    }

    try {
      setIsSaving(true);
      await updateSettings({ ...form, whatsapp: onlyNumbers(form.whatsapp) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2400);
    } catch {
      setFormError("No se pudieron guardar los cambios. Revisá permisos o intentá nuevamente.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page__heading">
        <span>Personalizacion</span>
        <h1>Configuracion</h1>
        <p>Cambia textos de la landing, WhatsApp, Instagram, horarios y datos del negocio.</p>
      </div>

      <Paper className="admin-panel-card">
        {saved && <Alert severity="success">Cambios guardados correctamente.</Alert>}
        {error && <Alert severity="warning">{error}</Alert>}
        {formError && <Alert severity="error">{formError}</Alert>}
        <form onSubmit={submit} className="settings-form">
          <TextField
            label="Nombre del negocio"
            value={form.businessName}
            onChange={(event) => setForm({ ...form, businessName: event.target.value })}
            required
            fullWidth
            disabled={isSaving}
          />
          <TextField
            label="Slogan"
            value={form.slogan}
            onChange={(event) => setForm({ ...form, slogan: event.target.value })}
            fullWidth
            disabled={isSaving}
          />
          <TextField
            label="Titulo principal"
            value={form.heroTitle}
            onChange={(event) => setForm({ ...form, heroTitle: event.target.value })}
            fullWidth
            className="settings-form__wide"
            disabled={isSaving}
          />
          <TextField
            label="Descripcion principal"
            value={form.heroSubtitle}
            onChange={(event) => setForm({ ...form, heroSubtitle: event.target.value })}
            fullWidth
            multiline
            minRows={3}
            className="settings-form__wide"
            disabled={isSaving}
          />
          <TextField
            label="WhatsApp"
            value={form.whatsapp}
            onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
            required
            fullWidth
            helperText="Solo numero. Ejemplo: 3571638022 o 543571638022"
            disabled={isSaving}
          />
          <TextField
            label="Instagram"
            value={form.instagram}
            onChange={(event) => setForm({ ...form, instagram: event.target.value })}
            fullWidth
            disabled={isSaving}
          />
          <TextField
            label="Direccion"
            value={form.address}
            onChange={(event) => setForm({ ...form, address: event.target.value })}
            fullWidth
            disabled={isSaving}
          />
          <TextField
            label="Horarios"
            value={form.openingHours}
            onChange={(event) => setForm({ ...form, openingHours: event.target.value })}
            fullWidth
            disabled={isSaving}
          />
          <TextField
            label="Sobre el polirubro"
            value={form.aboutText}
            onChange={(event) => setForm({ ...form, aboutText: event.target.value })}
            fullWidth
            multiline
            minRows={4}
            className="settings-form__wide"
            disabled={isSaving}
          />

          <div className="settings-form__actions">
            <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={isSaving}>
              {isSaving ? "Guardando..." : "Guardar cambios"}
            </Button>
          </div>
        </form>
      </Paper>
    </div>
  );
}
