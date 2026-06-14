export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  }).format(value || 0);

export const onlyNumbers = (value: string) => value.replace(/\D/g, "");

export const PUBLIC_WHATSAPP_PHONE = "3571638022";
export const PUBLIC_WHATSAPP_MESSAGE = "Hola! Quiero consultar por productos de Polirubro Rocío.";

export const whatsappLink = (phone: string, text: string) => {
  const cleanPhone = onlyNumbers(phone);
  const finalPhone = cleanPhone.startsWith("54") ? cleanPhone : `54${cleanPhone}`;
  return `https://wa.me/${finalPhone}?text=${encodeURIComponent(text)}`;
};

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const stockStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    in_stock: "Disponible",
    low_stock: "Stock bajo",
    out_of_stock: "Sin stock"
  };

  return labels[status] ?? "Disponible";
};
