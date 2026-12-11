// @ts-nocheck
import { test, expect } from "bun:test";
import {
  DELIVERY_ALERT_LABEL,
  hasDeliveryAlert,
  readDeliveryAlert,
  safeHttpUrl,
} from "./delivery-alert";

const ALERT = {
  message: "Seus dados de entrega estão incompletos.",
  instructions: {
    name: "instrucoes-correcao.pdf",
    download_url: "https://files.transportadora.com/tmp/instrucoes-123.pdf",
  },
  whatsapp: {
    name: "Transportadora Rápida",
    phone: "+55 11 99999-0000",
    url: "https://wa.me/5511999990000?text=Pedido%20123",
  },
};

test("delivery_alert exposes message, instruction file and whatsapp link", () => {
  const info = readDeliveryAlert(ALERT);
  expect(info).not.toBeNull();
  expect(info!.message).toBe("Seus dados de entrega estão incompletos.");
  expect(info!.fileName).toBe("instrucoes-correcao.pdf");
  expect(info!.fileUrl).toBe("https://files.transportadora.com/tmp/instrucoes-123.pdf");
  expect(info!.whatsappName).toBe("Transportadora Rápida");
  expect(info!.whatsappPhone).toBe("+55 11 99999-0000");
  expect(info!.whatsappUrl).toBe("https://wa.me/5511999990000?text=Pedido%20123");
});

test("pending label is always shown even when the API omits a title", () => {
  const info = readDeliveryAlert(ALERT);
  expect(info!.title).toBe(DELIVERY_ALERT_LABEL);
  expect(DELIVERY_ALERT_LABEL).toBe("Pendente de Atualização Cadastral");
});

test("missing file or whatsapp leaves the matching section hidden", () => {
  const info = readDeliveryAlert({ message: "Fale com a transportadora." });
  expect(info!.message).toBe("Fale com a transportadora.");
  expect(info!.fileUrl).toBeNull();
  expect(info!.fileName).toBeNull();
  expect(info!.whatsappUrl).toBeNull();
});

test("non-http links are never rendered as clickable", () => {
  const info = readDeliveryAlert({
    instructions: { download_url: "javascript:alert(1)" },
    whatsapp: { url: "data:text/html,hi" },
    tracking: { url: "javascript:alert(1)" },
  });
  expect(info!.fileUrl).toBeNull();
  expect(info!.whatsappUrl).toBeNull();
  expect(info!.trackingUrl).toBeNull();
  expect(safeHttpUrl("https://ok.example/a.pdf")).toBe("https://ok.example/a.pdf");
});

test("no delivery alert means the order renders normally", () => {
  expect(hasDeliveryAlert(undefined)).toBe(false);
  expect(hasDeliveryAlert(null)).toBe(false);
  expect(readDeliveryAlert(null)).toBeNull();
  expect(readDeliveryAlert(undefined)).toBeNull();
});
