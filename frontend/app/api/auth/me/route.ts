import {
  handleAccountDeletionRequest,
  handleProfileRequest,
} from "@/lib/auth-api";

export async function GET(request: Request) {
  return handleProfileRequest(request, "GET");
}

export async function PUT(request: Request) {
  return handleProfileRequest(request, "PUT");
}

export async function DELETE(request: Request) {
  return handleAccountDeletionRequest(request);
}
