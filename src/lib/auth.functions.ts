import { createServerFn } from "@tanstack/react-start";

/** Validates a seller ID on the server. Seller accounts live only in server code; add more entries here. */
export const loginSeller = createServerFn({ method: "POST" })
  .inputValidator((input: { sellerId: string; role?: "seller" | "admin" }) => ({ role: input?.role === "admin" ? ("admin" as const) : ("seller" as const), sellerId: String(input?.sellerId ?? "").trim().toUpperCase().slice(0, 32) }))
  .handler(async ({ data }) => {
    const SELLERS: Record<string, { employee_id: number; full_name: string }> = {
      "24B032169": { employee_id: 1, full_name: "Aigerim Sadykova" },
    };
    const ADMINS: Record<string, { employee_id: number; full_name: string }> = {
      ADMIN001: { employee_id: 0, full_name: "Администратор" },
    };
    if (data.role === "admin") {
      const a = ADMINS[data.sellerId];
      if (!a) return { ok: false as const, error: "Администратор ID қате. ID-ді тексеріп, қайталап көріңіз." };
      const { signToken } = await import("./session-token.server");
      return { ok: true as const, seller: { seller_id: data.sellerId, ...a, role: "admin" as const, token: await signToken({ seller_id: data.sellerId, employee_id: a.employee_id, role: "admin" }) } };
    }
    const s = SELLERS[data.sellerId];
    if (!s) return { ok: false as const, error: "Сатушы ID қате. ID-ді тексеріп, қайталап көріңіз." };
    const { signToken } = await import("./session-token.server");
    return { ok: true as const, seller: { seller_id: data.sellerId, ...s, role: "seller" as const, token: await signToken({ seller_id: data.sellerId, employee_id: s.employee_id, role: "seller" }) } };
  });
