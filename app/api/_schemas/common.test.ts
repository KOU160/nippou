import { describe, expect, it } from "vitest";

import {
  commonErrorResponses,
  createErrorResponse,
  ErrorResponseSchema,
} from "./common";

describe("createErrorResponse", () => {
  it("details未指定の場合はdetailsフィールドを含まない", () => {
    const response = createErrorResponse("NOT_FOUND", "対象リソースが存在しません。");

    expect(response).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "対象リソースが存在しません。",
      },
    });
    expect(response.error).not.toHaveProperty("details");
  });

  it("details指定時はフィールドとして含める", () => {
    const response = createErrorResponse("VALIDATION_ERROR", "入力内容に誤りがあります。", [
      { field: "visitRecords", message: "訪問記録は1件以上必要です。" },
    ]);

    expect(response.error.details).toEqual([
      { field: "visitRecords", message: "訪問記録は1件以上必要です。" },
    ]);
  });

  it("生成したレスポンスはErrorResponseSchemaを満たす", () => {
    const response = createErrorResponse("CONFLICT", "状態が不整合です。");

    expect(() => ErrorResponseSchema.parse(response)).not.toThrow();
  });
});

describe("ErrorResponseSchema", () => {
  it("未知のcodeは拒否する", () => {
    const result = ErrorResponseSchema.safeParse({
      error: { code: "UNKNOWN", message: "test" },
    });

    expect(result.success).toBe(false);
  });
});

describe("commonErrorResponses", () => {
  it("API設計書2.5節のHTTPステータス一覧に対応するキーを持つ", () => {
    expect(Object.keys(commonErrorResponses).map(Number).sort()).toEqual([
      400, 401, 403, 404, 409, 500,
    ]);
  });
});
