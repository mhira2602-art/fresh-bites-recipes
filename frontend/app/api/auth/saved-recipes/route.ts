import { handleSavedRecipesRequest } from "@/lib/auth-api";

export async function GET(request: Request) {
  return handleSavedRecipesRequest(request, "GET");
}

export async function POST(request: Request) {
  return handleSavedRecipesRequest(request, "POST");
}

export async function DELETE(request: Request) {
  return handleSavedRecipesRequest(request, "DELETE");
}
