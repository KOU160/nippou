import { z } from "zod";

import { registry } from "./registry";

/**
 * docs/api_design.md 2.5節「共通エラーレスポンス」の code 一覧。
 * HTTPステータスとの対応も同節の表に準拠する。
 */
export const ERROR_STATUS_BY_CODE = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
} as const;

export const ErrorCodeSchema = z
  .enum([
    "VALIDATION_ERROR",
    "UNAUTHORIZED",
    "FORBIDDEN",
    "NOT_FOUND",
    "CONFLICT",
    "INTERNAL_ERROR",
  ])
  .openapi("ErrorCode");

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorDetailSchema = z
  .object({
    field: z.string().openapi({ example: "visitRecords" }),
    message: z.string().openapi({ example: "訪問記録は1件以上必要です。" }),
  })
  .openapi("ErrorDetail");

export const ErrorResponseSchema = z
  .object({
    error: z.object({
      code: ErrorCodeSchema,
      message: z.string().openapi({ example: "入力内容に誤りがあります。" }),
      details: z.array(ErrorDetailSchema).optional(),
    }),
  })
  .openapi("ErrorResponse");

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type ErrorDetail = z.infer<typeof ErrorDetailSchema>;

/**
 * API設計書 2.5節のJSON形式に沿ったエラーレスポンスボディを組み立てる。
 * details は指定した場合のみフィールドとして含める(空配列と未指定を区別する)。
 */
export function createErrorResponse(
  code: ErrorCode,
  message: string,
  details?: ErrorDetail[]
): ErrorResponse {
  return {
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
}

const ErrorResponseSchemaRef = registry.register("ErrorResponse", ErrorResponseSchema);

function errorResponseComponent(description: string) {
  return {
    description,
    content: {
      "application/json": {
        schema: ErrorResponseSchemaRef,
      },
    },
  };
}

/**
 * API設計書 2.5節の表(HTTPステータス → 説明)に対応する再利用可能なOpenAPIレスポンス定義。
 * `registry.registerPath` の `responses` にスプレッドして使う。
 */
export const commonErrorResponses = {
  400: errorResponseComponent("入力値不正"),
  401: errorResponseComponent("未認証"),
  403: errorResponseComponent("権限不足"),
  404: errorResponseComponent("対象リソースが存在しない"),
  409: errorResponseComponent("状態不整合(例: 承認済み日報の編集、同一日付の日報重複)"),
  500: errorResponseComponent("サーバー内部エラー"),
} as const;
