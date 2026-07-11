import { createOpenApiDocument } from "../../_schemas/document";

export async function GET() {
  return Response.json(createOpenApiDocument());
}
