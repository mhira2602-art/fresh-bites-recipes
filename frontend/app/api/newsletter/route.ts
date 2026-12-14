import { NextResponse } from "next/server";

const NEWSLETTER_FORM_ID = "50";

function jsonResponse(
  body: Record<string, string>,
  status: number,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDuplicateSubscription(value: unknown): boolean {
  if (!isRecord(value) || !Array.isArray(value.invalid_fields)) {
    return false;
  }

  return value.invalid_fields.some(
    (field) =>
      isRecord(field) &&
      field.field === "your-email" &&
      field.message === "You're already subscribed!",
  );
}

function getContactFormFeedbackUrl(): URL {
  const apiRoot = process.env.WORDPRESS_AUTH_API_URL;
  if (!apiRoot) {
    throw new Error("WordPress API URL is not configured.");
  }

  const endpointUrl = new URL(apiRoot);
  if (endpointUrl.protocol !== "http:" && endpointUrl.protocol !== "https:") {
    throw new Error("Unsupported WordPress API protocol.");
  }

  endpointUrl.pathname = `${endpointUrl.pathname.replace(/\/+$/, "")}/contact-form-7/v1/contact-forms/${NEWSLETTER_FORM_ID}/feedback`;
  endpointUrl.search = "";
  endpointUrl.hash = "";
  return endpointUrl;
}

export async function POST(request: Request) {
  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return jsonResponse(
      { error: "invalid_request", message: "Request body must be valid JSON." },
      400,
    );
  }

  if (
    !isRecord(requestBody) ||
    Object.keys(requestBody).length !== 1 ||
    typeof requestBody.email !== "string"
  ) {
    return jsonResponse(
      { error: "invalid_email", message: "Enter a valid email address and try again." },
      400,
    );
  }

  const email = requestBody.email.trim();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return jsonResponse(
      { error: "invalid_email", message: "Enter a valid email address and try again." },
      400,
    );
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getContactFormFeedbackUrl();
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Newsletter signup is not configured correctly." },
      500,
    );
  }

  const formData = new FormData();
  formData.set("your-email", email);
  formData.set("_wpcf7_unit_tag", `wpcf7-f${NEWSLETTER_FORM_ID}-o1`);

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "newsletter_service_unavailable", message: "Unable to reach the newsletter service. Please try again." },
      502,
    );
  }

  let result: unknown;
  try {
    result = await wordpressResponse.json();
  } catch {
    return jsonResponse(
      { error: "invalid_newsletter_response", message: "The newsletter service returned an invalid response." },
      502,
    );
  }

  if (!wordpressResponse.ok || !isRecord(result) || typeof result.status !== "string") {
    return jsonResponse(
      { error: "newsletter_submission_failed", message: "Unable to subscribe right now. Please try again." },
      502,
    );
  }

  if (result.status === "mail_sent") {
    return jsonResponse({ message: "Thanks for subscribing!" }, 200);
  }

  if (result.status === "mail_failed") {
    return jsonResponse(
      {
        message:
          "Thanks for subscribing! Your submission was received, but WordPress could not send its notification email.",
      },
      200,
    );
  }

  if (result.status === "validation_failed") {
    if (isDuplicateSubscription(result)) {
      return jsonResponse(
        { error: "already_subscribed", message: "You're already subscribed!" },
        400,
      );
    }

    return jsonResponse(
      { error: "invalid_email", message: "Enter a valid email address and try again." },
      400,
    );
  }

  return jsonResponse(
    { error: "newsletter_submission_failed", message: "Unable to subscribe right now. Please try again." },
    502,
  );
}
