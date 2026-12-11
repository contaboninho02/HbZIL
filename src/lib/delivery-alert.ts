export const DELIVERY_ALERT_LABEL = "Pendente de Atualização Cadastral";

export type DeliveryAlertInstructions = {
  name?: string | null;
  nome?: string | null;
  download_url?: string | null;
  downloadUrl?: string | null;
};

export type DeliveryAlertWhatsapp = {
  name?: string | null;
  nome?: string | null;
  phone?: string | null;
  telefone?: string | null;
  url?: string | null;
  link?: string | null;
};

export type DeliveryAlertTracking = {
  url?: string | null;
  codigo?: string | null;
  code?: string | null;
  transportadora?: string | null;
  carrier?: string | null;
};

export type DeliveryAlert = {
  titulo?: string | null;
  title?: string | null;
  mensagem?: string | null;
  message?: string | null;
  descricao?: string | null;
  instructions?: DeliveryAlertInstructions | null;
  instrucoes?: DeliveryAlertInstructions | null;
  whatsapp?: DeliveryAlertWhatsapp | null;
  whats?: DeliveryAlertWhatsapp | null;
  tracking?: DeliveryAlertTracking | null;
};

export type DeliveryAlertInfo = {
  title: string;
  message: string | null;
  fileName: string | null;
  fileUrl: string | null;
  whatsappName: string | null;
  whatsappPhone: string | null;
  whatsappUrl: string | null;
  trackingUrl: string | null;
  trackingCode: string | null;
  carrier: string | null;
};

export function safeHttpUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(String(url).trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function firstText(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export function hasDeliveryAlert(alert?: DeliveryAlert | null): boolean {
  return Boolean(alert) && typeof alert === "object";
}

export function readDeliveryAlert(
  alert?: DeliveryAlert | null,
): DeliveryAlertInfo | null {
  if (!hasDeliveryAlert(alert)) return null;

  const instructions = alert!.instructions ?? alert!.instrucoes ?? null;
  const whatsapp = alert!.whatsapp ?? alert!.whats ?? null;
  const tracking = alert!.tracking ?? null;

  return {
    title: firstText(alert!.titulo, alert!.title) ?? DELIVERY_ALERT_LABEL,
    message: firstText(alert!.mensagem, alert!.message, alert!.descricao),
    fileName: firstText(instructions?.name, instructions?.nome),
    fileUrl: safeHttpUrl(instructions?.download_url ?? instructions?.downloadUrl),
    whatsappName: firstText(whatsapp?.name, whatsapp?.nome),
    whatsappPhone: firstText(whatsapp?.phone, whatsapp?.telefone),
    whatsappUrl: safeHttpUrl(whatsapp?.url ?? whatsapp?.link),
    trackingUrl: safeHttpUrl(tracking?.url),
    trackingCode: firstText(tracking?.codigo, tracking?.code),
    carrier: firstText(tracking?.transportadora, tracking?.carrier),
  };
}
