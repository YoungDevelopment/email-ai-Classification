// A stand-in CRM endpoint so the action executor has something to call during
// the demo. Echoes the payload back as a confirmation.
export async function POST(req: Request) {
  let payload: unknown = null;
  try {
    payload = await req.json();
  } catch {
    payload = null;
  }
  return Response.json({
    ok: true,
    crm: "Mock CRM",
    action: "opt-out recorded",
    received: payload,
    confirmationId: `CRM-${Date.now().toString(36).toUpperCase()}`,
  });
}
