import { Button, Stack, Typography } from "@mui/material";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { ReactNode } from "react";
import "../styles/EmptyState.scss";

type EmptyStateProps = {
  title: string;
  description: string;
  actionText: string;
  onAction: () => void;
  icon: ReactNode;
};

export default function EmptyState({ title, description, actionText, onAction, icon }: EmptyStateProps) {
  return (
    <Stack className="empty-state-card">
      <div className="empty-state-card__icon">{icon}</div>
      <Typography variant="h3">{title}</Typography>
      <Typography>{description}</Typography>
      <Button variant="contained" startIcon={<WhatsAppIcon />} onClick={onAction}>
        {actionText}
      </Button>
    </Stack>
  );
}
