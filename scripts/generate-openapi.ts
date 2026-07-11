import { writeFileSync } from "node:fs";
import path from "node:path";

import { createOpenApiDocument } from "../app/api/_schemas/document";

const outputPath = path.join(process.cwd(), "openapi.json");
const document = createOpenApiDocument();

writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`);

console.log(`OpenAPI document written to ${outputPath}`);
