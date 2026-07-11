import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import "./common";
import { registry } from "./registry";

/**
 * API設計書 1章の概要(ベースURL /api/v1、JSON、UTF-8)を反映したOpenAPI 3.1ドキュメントを生成する。
 * 各エンドポイントのスキーマは registry.registerPath で追加され、生成前に import 済みである必要がある。
 */
export function createOpenApiDocument() {
  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: "3.1.0",
    info: {
      title: "営業日報システム API",
      version: "1.0.0",
      description: "docs/api_design.md に基づく営業日報システムのREST API仕様。",
    },
    servers: [{ url: "/api/v1" }],
  });
}
