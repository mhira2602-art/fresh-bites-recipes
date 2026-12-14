import { NextResponse } from "next/server";
import { cookies } from "next/headers";

type AuthEndpoint = "login" | "register";

type AuthUser = {
  id: number;
  username: string;
  email: string;
  display_name: string;
};

export const AUTH_SESSION_COOKIE_NAME = "fresh_bites_session";

type WordPressEndpoint = AuthEndpoint | "me" | "logout" | "saved-recipes";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.username === "string" &&
    typeof value.email === "string" &&
    typeof value.display_name === "string"
  );
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function getWordPressEndpointUrl(endpoint: WordPressEndpoint): URL {
  const apiRoot = process.env.WORDPRESS_AUTH_API_URL;
  if (!apiRoot) {
    throw new Error("WordPress authentication API URL is not configured.");
  }

  const endpointUrl = new URL(apiRoot);
  if (endpointUrl.protocol !== "http:" && endpointUrl.protocol !== "https:") {
    throw new Error("Unsupported WordPress API protocol.");
  }

  endpointUrl.pathname = `${endpointUrl.pathname.replace(/\/+$/, "")}/fresh-bites/v1/${endpoint}`;
  endpointUrl.search = "";
  endpointUrl.hash = "";
  return endpointUrl;
}

async function getWordPressError(
  response: Response,
  fallbackMessage: string,
): Promise<{ error: string; message: string }> {
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return { error: "authentication_failed", message: fallbackMessage };
  }

  return {
    error:
      isRecord(result) && typeof result.code === "string"
        ? result.code
        : "authentication_failed",
    message:
      isRecord(result) && typeof result.message === "string"
        ? result.message.slice(0, 500)
        : fallbackMessage,
  };
}

function expireSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: AUTH_SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function handleAuthRequest(
  request: Request,
  endpoint: AuthEndpoint,
): Promise<NextResponse> {
  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return jsonResponse(
      { error: "invalid_request", message: "Request body must be valid JSON." },
      400,
    );
  }

  if (!isRecord(requestBody)) {
    return jsonResponse(
      { error: "invalid_request", message: "Provide the required authentication fields." },
      400,
    );
  }

  const requiredFields =
    endpoint === "login"
      ? ["username", "password"]
      : ["username", "email", "password"];

  if (
    Object.keys(requestBody).some((field) => !requiredFields.includes(field)) ||
    requiredFields.some((field) => typeof requestBody[field] !== "string")
  ) {
    return jsonResponse(
      { error: "invalid_request", message: "Provide the required authentication fields." },
      400,
    );
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getWordPressEndpointUrl(endpoint);
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Authentication is not configured correctly." },
      500,
    );
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "authentication_service_unavailable", message: "Unable to reach the authentication service." },
      502,
    );
  }

  let result: unknown;
  try {
    result = await wordpressResponse.json();
  } catch {
    if (wordpressResponse.ok) {
      return jsonResponse(
        { error: "invalid_authentication_response", message: "The authentication service returned an invalid response." },
        502,
      );
    }

    return jsonResponse(
      { error: "authentication_failed", message: "The authentication request failed." },
      wordpressResponse.status,
    );
  }

  if (!wordpressResponse.ok) {
    const errorCode =
      isRecord(result) && typeof result.code === "string"
        ? result.code
        : "authentication_failed";
    const errorMessage =
      isRecord(result) && typeof result.message === "string"
        ? result.message.slice(0, 500)
        : "The authentication request failed.";

    return jsonResponse(
      { error: errorCode, message: errorMessage },
      wordpressResponse.status,
    );
  }

  if (
    !isRecord(result) ||
    typeof result.token !== "string" ||
    !/^[1-9][0-9]*\.[a-f0-9]{64}$/i.test(result.token) ||
    typeof result.expires_at !== "number" ||
    !Number.isSafeInteger(result.expires_at) ||
    !isAuthUser(result.user)
  ) {
    return jsonResponse(
      { error: "invalid_authentication_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  const expiresAt = new Date(result.expires_at * 1000);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    return jsonResponse(
      { error: "invalid_authentication_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  const user: AuthUser = {
    id: result.user.id,
    username: result.user.username,
    email: result.user.email,
    display_name: result.user.display_name,
  };
  const response = jsonResponse({ user }, wordpressResponse.status);

  if (endpoint === "login") {
    response.cookies.set({
      name: AUTH_SESSION_COOKIE_NAME,
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
  }

  return response;
}

export async function handleProfileRequest(
  request: Request,
  method: "GET" | "PUT",
): Promise<NextResponse> {
  const sessionToken = (await cookies()).get(AUTH_SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return jsonResponse(
      { error: "rest_unauthorized", message: "Authentication required." },
      401,
    );
  }

  let requestBody: Record<string, unknown> | undefined;
  if (method === "PUT") {
    let parsedBody: unknown;
    try {
      parsedBody = await request.json();
    } catch {
      return jsonResponse(
        { error: "invalid_request", message: "Request body must be valid JSON." },
        400,
      );
    }

    const allowedFields = ["display_name", "email"];
    if (
      !isRecord(parsedBody) ||
      Object.keys(parsedBody).length === 0 ||
      Object.keys(parsedBody).some((field) => !allowedFields.includes(field)) ||
      Object.values(parsedBody).some((value) => typeof value !== "string")
    ) {
      return jsonResponse(
        { error: "invalid_profile", message: "Provide a display name or email address to update." },
        400,
      );
    }
    requestBody = parsedBody;
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getWordPressEndpointUrl("me");
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Authentication is not configured correctly." },
      500,
    );
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${sessionToken}`,
        ...(requestBody ? { "Content-Type": "application/json" } : {}),
      },
      ...(requestBody ? { body: JSON.stringify(requestBody) } : {}),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "authentication_service_unavailable", message: "Unable to reach the authentication service." },
      502,
    );
  }

  if (!wordpressResponse.ok) {
    const error = await getWordPressError(
      wordpressResponse,
      "Unable to retrieve the profile.",
    );
    const response = jsonResponse(error, wordpressResponse.status);
    if (wordpressResponse.status === 401) {
      expireSessionCookie(response);
    }
    return response;
  }

  let profile: unknown;
  try {
    profile = await wordpressResponse.json();
  } catch {
    return jsonResponse(
      { error: "invalid_profile_response", message: "The authentication service returned an invalid profile." },
      502,
    );
  }

  if (!isAuthUser(profile)) {
    return jsonResponse(
      { error: "invalid_profile_response", message: "The authentication service returned an invalid profile." },
      502,
    );
  }

  return jsonResponse(
    {
      user: {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        display_name: profile.display_name,
      },
    },
    wordpressResponse.status,
  );
}

export async function handleAccountDeletionRequest(request: Request): Promise<NextResponse> {
  const sessionToken = (await cookies()).get(AUTH_SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return jsonResponse(
      { error: "rest_unauthorized", message: "Authentication required." },
      401,
    );
  }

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
    typeof requestBody.current_password !== "string" ||
    requestBody.current_password === ""
  ) {
    return jsonResponse(
      { error: "invalid_request", message: "Enter your current password to delete the account." },
      400,
    );
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getWordPressEndpointUrl("me");
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Authentication is not configured correctly." },
      500,
    );
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${sessionToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "authentication_service_unavailable", message: "Unable to reach the account service." },
      502,
    );
  }

  if (!wordpressResponse.ok) {
    const error = await getWordPressError(
      wordpressResponse,
      "Unable to delete the account.",
    );
    const response = jsonResponse(error, wordpressResponse.status);
    if (wordpressResponse.status === 401) {
      expireSessionCookie(response);
    }
    return response;
  }

  let result: unknown;
  try {
    result = await wordpressResponse.json();
  } catch {
    return jsonResponse(
      { error: "invalid_account_deletion_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  if (!isRecord(result) || result.deleted !== true) {
    return jsonResponse(
      { error: "invalid_account_deletion_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  const response = jsonResponse({ deleted: true }, 200);
  expireSessionCookie(response);
  return response;
}

export async function handleSavedRecipesRequest(
  request: Request,
  method: "GET" | "POST" | "DELETE",
): Promise<NextResponse> {
  const sessionToken = (await cookies()).get(AUTH_SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return jsonResponse(
      { error: "rest_unauthorized", message: "Authentication required." },
      401,
    );
  }

  let requestBody: Record<string, unknown> | undefined;
  if (method !== "GET") {
    let parsedBody: unknown;
    try {
      parsedBody = await request.json();
    } catch {
      return jsonResponse(
        { error: "invalid_request", message: "Request body must be valid JSON." },
        400,
      );
    }

    if (
      !isRecord(parsedBody) ||
      Object.keys(parsedBody).length !== 1 ||
      typeof parsedBody.recipe_id !== "number" ||
      !Number.isSafeInteger(parsedBody.recipe_id) ||
      parsedBody.recipe_id <= 0
    ) {
      return jsonResponse(
        { error: "invalid_recipe", message: "Provide a valid recipe to save." },
        400,
      );
    }
    requestBody = parsedBody;
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getWordPressEndpointUrl("saved-recipes");
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Authentication is not configured correctly." },
      500,
    );
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${sessionToken}`,
        ...(requestBody ? { "Content-Type": "application/json" } : {}),
      },
      ...(requestBody ? { body: JSON.stringify(requestBody) } : {}),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "authentication_service_unavailable", message: "Unable to reach the saved recipes service." },
      502,
    );
  }

  if (!wordpressResponse.ok) {
    const error = await getWordPressError(
      wordpressResponse,
      "Unable to update your saved recipes.",
    );
    const response = jsonResponse(error, wordpressResponse.status);
    if (wordpressResponse.status === 401) {
      expireSessionCookie(response);
    }
    return response;
  }

  let result: unknown;
  try {
    result = await wordpressResponse.json();
  } catch {
    return jsonResponse(
      { error: "invalid_saved_recipes_response", message: "The saved recipes service returned an invalid response." },
      502,
    );
  }

  if (!isRecord(result)) {
    return jsonResponse(
      { error: "invalid_saved_recipes_response", message: "The saved recipes service returned an invalid response." },
      502,
    );
  }

  const validResult =
    method === "GET"
      ? Array.isArray(result.recipes) &&
        result.recipes.every(
          (recipe) =>
            isRecord(recipe) &&
            typeof recipe.id === "number" &&
            Number.isSafeInteger(recipe.id) &&
            typeof recipe.slug === "string" &&
            typeof recipe.title === "string",
        )
      : result.saved === true;

  if (!validResult) {
    return jsonResponse(
      { error: "invalid_saved_recipes_response", message: "The saved recipes service returned an invalid response." },
      502,
    );
  }

  return jsonResponse(result, wordpressResponse.status);
}

export async function handleLogoutRequest(): Promise<NextResponse> {
  const sessionToken = (await cookies()).get(AUTH_SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    const response = jsonResponse({ logged_out: true }, 200);
    expireSessionCookie(response);
    return response;
  }

  let endpointUrl: URL;
  try {
    endpointUrl = getWordPressEndpointUrl("logout");
  } catch {
    return jsonResponse(
      { error: "server_configuration_error", message: "Authentication is not configured correctly." },
      500,
    );
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { error: "authentication_service_unavailable", message: "Unable to reach the authentication service." },
      502,
    );
  }

  if (401 === wordpressResponse.status) {
    const response = jsonResponse({ logged_out: true }, 200);
    expireSessionCookie(response);
    return response;
  }

  if (!wordpressResponse.ok) {
    const error = await getWordPressError(
      wordpressResponse,
      "Unable to log out.",
    );
    return jsonResponse(error, wordpressResponse.status);
  }

  let result: unknown;
  try {
    result = await wordpressResponse.json();
  } catch {
    return jsonResponse(
      { error: "invalid_logout_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  if (!isRecord(result) || result.logged_out !== true) {
    return jsonResponse(
      { error: "invalid_logout_response", message: "The authentication service returned an invalid response." },
      502,
    );
  }

  const response = jsonResponse({ logged_out: true }, 200);
  expireSessionCookie(response);
  return response;
}
