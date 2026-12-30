// app/utils/msg91Whatsapp.ts
// Every outbound WhatsApp message goes through here: the official Meta
// WhatsApp Business API via MSG91. Green API (unofficial WhatsApp Web
// automation, ban risk) was retired on 2026-12-30, so there is no fallback.
//
// A send references a pre-approved Meta template by name with positional
// {{1}}, {{2}}... variables; arbitrary free text cannot be sent. A template
// must also not start or end on a variable.
//
// Endpoint, confirmed against docs.msg91.com/whatsapp/template-bulk: host is
// control.msg91.com (not api.msg91.com) and the path needs the trailing
// /bulk/. MSG91 can answer 200 OK for a message WhatsApp then drops, so
// verify a new template by receiving it, not by the response.

import { normalizeIndianPhone } from "@/app/utils/phone";

// Template names -- confirmed exact matches to what's approved in MSG91's Template
// Manager. The first 6 (2026-09-12) cover OTP, order status, and back-in-stock;
// the 9 below (also 2026-09-12, all approved) are Stage 4 batch 1 -- the
// best-effort side-channel sends (alerts, leads, reminders, referral, enquiry).
// Content for several was redesigned to fit a fixed-template shape -- see
// IMPROVEMENTS.md Tier 3 WhatsApp item and the individual sender functions
// below for what changed and why. order_note and referral_share (also
// approved) are deferred to the order-status batch, since they're embedded in
// or follow that flow rather than being standalone sends.
export const MSG91_WHATSAPP_TEMPLATES = {
  otp: "tohfa_otp",
  orderConfirmed: "order_confirmed",
  orderShipped: "order_shipped",
  orderDelivered: "order_delivered",
  orderCancelled: "order_cancelled",
  backInStock: "back_in_stock",
  rlsAlert: "rls_alert",
  stockDriftAlert: "stock_drift_alert",
  reviewReminder: "review_reminder",
  checkoutNudge: "checkout_nudge",
  leadProductEnquiry: "lead_product_enquiry",
  leadCorporateGifting: "lead_corporate_gifting",
  leadCatalogueDownload: "lead_catalogue_download",
  referralReward: "referral_reward",
  enquiryAlert: "enquiry_alert",
  // Stage 4 batch 2 (order status). orderConfirmed/Shipped/Delivered/Cancelled
  // above were approved in the original batch but never wired to any call
  // site until now -- see sendOrderConfirmedWhatsapp / sendOrderStatusWhatsapp
  // below. orderNote and referralShare are sent as their own follow-up
  // message rather than embedded in the status template, since WhatsApp
  // templates can't do the variable-conditional blocks free text can.
  orderNote: "order_note",
  referralShare: "referral_share",
  // Added when Green API was retired -- these four had only ever been free
  // text there. Each must exist and be approved in MSG91 under this name.
  businessNewOrder: "business_new_order",
  lowStockAlert: "low_stock_alert",
  oversellAlert: "oversell_alert",
  orderProcessing: "order_processing",
} as const;

export type Msg91TemplateName = (typeof MSG91_WHATSAPP_TEMPLATES)[keyof typeof MSG91_WHATSAPP_TEMPLATES];

export interface Msg91TemplateSend {
  to: string; // raw or normalized Indian phone -- normalized internally
  templateName: Msg91TemplateName;
  // Positional values filling {{1}}, {{2}}, ... in template body order.
  variables: string[];
}

export function isMsg91WhatsappConfigured(): boolean {
  return Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_WHATSAPP_NUMBER);
}

// Pure request-body builder, split out from the network call so the shape can
// be unit-tested without mocking fetch. Positional variables fill body_1,
// body_2, ... in order -- MSG91's component naming for a template's body
// placeholders (see the file-header note on verifying this against live docs).
export function buildMsg91TemplatePayload(integratedNumber: string, to: string, templateName: string, variables: string[]) {
  const phone = normalizeIndianPhone(to);
  const components = variables.reduce<Record<string, { type: "text"; value: string }>>((acc, value, i) => {
    // Meta rejects newlines, tabs and long runs of spaces inside a variable.
    acc[`body_${i + 1}`] = { type: "text", value: value.replace(/\s+/g, " ").trim() };
    return acc;
  }, {});

  return {
    integrated_number: integratedNumber,
    content_type: "template" as const,
    payload: {
      messaging_product: "whatsapp" as const,
      type: "template" as const,
      template: {
        name: templateName,
        language: { code: "en", policy: "deterministic" },
        to_and_components: [{ to: [phone], components }],
      },
    },
  };
}

// Shared network call for every MSG91 template send below -- same host,
// path, and headers regardless of which template. `errorLabel` is folded
// into the thrown message so each caller's error stays as specific as it
// was before this was factored out.
async function postMsg91TemplateMessage(authKey: string, body: unknown, errorLabel: string): Promise<void> {
  const res = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", {
    method: "POST",
    headers: { "Content-Type": "application/json", accept: "application/json", authkey: authKey },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`MSG91 WhatsApp send failed: ${errorLabel} ${res.status} ${await res.text()}`);
  }
}

// Best-effort by design -- silently no-ops when not configured, throws on a real send failure so the
// caller's existing try/catch (every call site already has one) logs it.
export async function sendMsg91WhatsappTemplate({ to, templateName, variables }: Msg91TemplateSend): Promise<void> {
  const authKey = process.env.MSG91_AUTH_KEY;
  const integratedNumber = process.env.MSG91_WHATSAPP_NUMBER;
  if (!authKey || !integratedNumber) return;

  const body = buildMsg91TemplatePayload(integratedNumber, to, templateName, variables);
  const recipient = body.payload.template.to_and_components[0].to[0];
  await postMsg91TemplateMessage(authKey, body, `${recipient} ${templateName}`);
}

// tohfa_otp's namespace, read off MSG91's own per-template "Code" sample
// (dashboard -> Templates -> tohfa_otp -> </> Code) -- see buildMsg91OtpPayload
// for why this template needs it and the generic builder above doesn't.
const MSG91_OTP_NAMESPACE = "b9b40f4e_b8a6_493c_b1e4_1d6aa240f1e8";

// tohfa_otp needs a request shape the generic builder above can't produce,
// discovered 2026-09-12 after stage 3 shipped and the first live OTP send
// got a 200 OK from MSG91 but the WhatsApp never arrived -- a silent
// delivery failure, not an HTTP error, so nothing in the app's own logs
// caught it. Fixed by pulling the exact sample MSG91 generates for this
// specific template (its "Code" button in the dashboard), which has two
// things the generic path is missing:
//   1. `namespace` -- Meta ties an Authentication-category template to a
//      specific namespace; the generic builder never sends one, which
//      apparently didn't matter for back_in_stock (a Marketing template,
//      proven live) but does for this one.
//   2. `button_1` -- the template's own "Copy code" button is a real
//      component of the approved template, not decoration; it needs the
//      same code value as body_1, or WhatsApp accepts the request and
//      drops the message rather than sending it without a working button.
// Kept as its own builder (not folded into buildMsg91TemplatePayload)
// because it's the only template with a button or a namespace requirement
// -- generalizing the other 5 templates' builder for one exception would
// just add unused optional params to every call site.
export function buildMsg91OtpPayload(integratedNumber: string, to: string, code: string) {
  const phone = normalizeIndianPhone(to);
  return {
    integrated_number: integratedNumber,
    content_type: "template" as const,
    payload: {
      messaging_product: "whatsapp" as const,
      type: "template" as const,
      template: {
        name: MSG91_WHATSAPP_TEMPLATES.otp,
        language: { code: "en", policy: "deterministic" },
        namespace: MSG91_OTP_NAMESPACE,
        to_and_components: [
          {
            to: [phone],
            components: {
              body_1: { type: "text" as const, value: code },
              button_1: { subtype: "url" as const, type: "text" as const, value: code },
            },
          },
        ],
      },
    },
  };
}

export async function sendMsg91OtpTemplate(to: string, code: string): Promise<void> {
  const authKey = process.env.MSG91_AUTH_KEY;
  const integratedNumber = process.env.MSG91_WHATSAPP_NUMBER;
  if (!authKey || !integratedNumber) return;

  const body = buildMsg91OtpPayload(integratedNumber, to, code);
  const recipient = body.payload.template.to_and_components[0].to[0];
  await postMsg91TemplateMessage(authKey, body, `${recipient} tohfa_otp`);
}

export async function sendBackInStockWhatsapp(phone: string, productName: string, productUrl: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.backInStock, variables: [productName, productUrl] });
}

// `tohfa_otp` is a Meta Authentication-category template with a fixed,
// Meta-authored body. Callers check isMsg91WhatsappConfigured() first: an
// unconfigured send is a silent no-op, and OTP is on the checkout path.
export async function sendOtpWhatsapp(phone: string, code: string): Promise<void> {
  await sendMsg91OtpTemplate(phone, code);
}

// ============================================================================
// Best-effort side-channel sends (alerts, leads, reminders, referral,
// enquiry). Every call site wraps its own send in try/catch.
// ============================================================================

// Templates cannot render a variable-length list, so this carries a count;
// the violated policies are in the Vercel logs.
export async function sendRlsAlertWhatsapp(phone: string, violations: string[]): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.rlsAlert, variables: [String(violations.length)] });
}

export async function sendStockDriftAlertWhatsapp(phone: string, driftCount: number, healed: number, heal: boolean): Promise<void> {
  await sendMsg91WhatsappTemplate({
    to: phone,
    templateName: MSG91_WHATSAPP_TEMPLATES.stockDriftAlert,
    variables: [String(driftCount), heal ? ` Auto-healed ${healed}.` : ""],
  });
}

export async function sendReviewReminderWhatsapp(phone: string, firstName: string, orderId: string, reviewUrl: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.reviewReminder, variables: [firstName, orderId, reviewUrl] });
}

// Shared by the abandoned-checkout cron and the admin's manual lead resend.
export async function sendCheckoutNudgeWhatsapp(phone: string, firstName: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.checkoutNudge, variables: [firstName] });
}

export async function sendLeadProductEnquiryWhatsapp(phone: string, productName?: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.leadProductEnquiry, variables: [productName || "this piece"] });
}

export async function sendLeadCorporateGiftingWhatsapp(phone: string, firstName: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.leadCorporateGifting, variables: [firstName] });
}

export async function sendLeadCatalogueDownloadWhatsapp(phone: string, firstName: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.leadCatalogueDownload, variables: [firstName] });
}

export async function sendReferralRewardWhatsapp(phone: string, discountPercent: number, code: string): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.referralReward, variables: [String(discountPercent), code] });
}

export async function sendEnquiryAlertWhatsapp(
  phone: string,
  productName: string,
  price: number | null | undefined,
  outOfStock: boolean,
  productUrl: string
): Promise<void> {
  const stockText = outOfStock ? "out of stock" : "in stock";
  const priceText = typeof price === "number" && price > 0 ? `₹${price.toLocaleString("en-IN")}` : "price on request";
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.enquiryAlert, variables: [productName, priceText, stockText, productUrl] });
}

export async function sendLowStockAlertWhatsapp(phone: string, productName: string, remaining: number): Promise<void> {
  await sendMsg91WhatsappTemplate({ to: phone, templateName: MSG91_WHATSAPP_TEMPLATES.lowStockAlert, variables: [productName, String(remaining)] });
}

export async function sendOversellAlertWhatsapp(phone: string, productName: string, ordered: number, inStock: number): Promise<void> {
  await sendMsg91WhatsappTemplate({
    to: phone,
    templateName: MSG91_WHATSAPP_TEMPLATES.oversellAlert,
    variables: [productName, String(ordered), String(inStock)],
  });
}

// ============================================================================
// Order messages
// ============================================================================

export interface BusinessNewOrderVars {
  orderId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  items: string;
  amount: number;
  isCod: boolean;
  invoiceUrl: string;
}

// The internal alert to the business number and supplier numbers. Items and
// address are clipped so a big order cannot push the body past WhatsApp's
// 1024-character limit; the invoice link carries the full detail.
export async function sendBusinessNewOrderWhatsapp(phone: string, v: BusinessNewOrderVars): Promise<void> {
  const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
  await sendMsg91WhatsappTemplate({
    to: phone,
    templateName: MSG91_WHATSAPP_TEMPLATES.businessNewOrder,
    variables: [
      v.orderId,
      v.customerName,
      v.customerPhone,
      clip(v.address, 250),
      clip(v.items || "N/A", 350),
      v.amount.toLocaleString("en-IN"),
      v.isCod ? "Cash on delivery (collect)" : "Paid online",
      v.invoiceUrl,
    ],
  });
}

// The automatic customer confirmation after checkout.
export async function sendOrderConfirmedWhatsapp(
  phone: string,
  vars: { customerName: string; orderId: string; totalAmount: number; invoiceUrl: string }
): Promise<void> {
  await sendMsg91WhatsappTemplate({
    to: phone,
    templateName: MSG91_WHATSAPP_TEMPLATES.orderConfirmed,
    variables: [vars.customerName, vars.orderId, vars.totalAmount.toLocaleString("en-IN"), vars.invoiceUrl],
  });
}

export interface OrderStatusMsg91Input {
  status: string;
  orderId: string;
  courierName?: string | null;
  awbNumber?: string | null;
  invoiceUrl: string;
  reviewUrl?: string;
  comment?: string;
  referralCode?: string;
  referralDiscountPercent?: number;
}

// Sends the status template, then any follow-ups (the admin's one-off note,
// the referral share line) as separate messages, because a template cannot
// hold a conditional block. Any status other than shipped / delivered /
// cancelled is "still being prepared".
export async function sendOrderStatusWhatsapp(phone: string, input: OrderStatusMsg91Input): Promise<void> {
  if (input.status === "shipped") {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.orderShipped,
      variables: [input.orderId, input.courierName || "our courier partner", input.awbNumber || "to follow", input.invoiceUrl],
    });
  } else if (input.status === "delivered") {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.orderDelivered,
      // reviewUrl is normally always set for a delivered order (see the
      // caller), but the template requires a value for every variable --
      // fall back to the invoice link rather than send a broken slot on
      // the rare order with no resolvable review product.
      variables: [input.orderId, input.invoiceUrl, input.reviewUrl || input.invoiceUrl],
    });
  } else if (input.status === "cancelled") {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.orderCancelled,
      variables: [input.orderId],
    });
  } else {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.orderProcessing,
      variables: [input.orderId, input.invoiceUrl],
    });
  }

  if (input.comment) {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.orderNote,
      variables: [input.orderId, input.comment],
    });
  }

  if (input.status === "delivered" && input.referralCode && input.referralDiscountPercent) {
    await sendMsg91WhatsappTemplate({
      to: phone,
      templateName: MSG91_WHATSAPP_TEMPLATES.referralShare,
      variables: [String(input.referralDiscountPercent), input.referralCode],
    });
  }
}
