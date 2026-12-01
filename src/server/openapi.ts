/** OpenAPI 3.1 description of the REST API in src/server/rest.ts. */
export function openApiDocument(origin: string) {
  const link = { $ref: "#/components/schemas/Link" };
  const err = (description: string) => ({
    description,
    content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
  });
  const keyParam = {
    name: "key",
    in: "path",
    required: true,
    schema: { type: "string" },
    description: 'Short key, e.g. "gh" for aug.dog/gh.',
  };
  const ok = (schema: object, description = "OK") => ({
    description,
    content: { "application/json": { schema } },
  });

  return {
    openapi: "3.1.0",
    info: {
      title: "aug.dog",
      version: "1",
      description:
        "Short links with click analytics. Authenticate with `Authorization: Bearer <api key>`; create keys at /dashboard/keys. The same operations are available over MCP at /mcp.",
    },
    servers: [{ url: `${origin}/api/v1` }],
    security: [{ bearer: [] }],
    paths: {
      "/links": {
        get: {
          operationId: "listLinks",
          tags: ["links"],
          summary: "List links, newest first, with total clicks",
          responses: {
            "200": ok({ type: "object", required: ["links"], properties: { links: { type: "array", items: link } } }),
            "401": err("Missing or invalid API key"),
          },
        },
        post: {
          operationId: "createLink",
          tags: ["links"],
          summary: "Create a short link (omit key for a random one)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["url"],
                  properties: {
                    url: { type: "string", description: "Destination. A missing scheme gets https://." },
                    key: { type: "string", description: "Custom key: letters, numbers, dashes, underscores." },
                  },
                },
              },
            },
          },
          responses: {
            "201": ok({ type: "object", required: ["link"], properties: { link } }, "Created"),
            "400": err("Invalid URL or key"),
            "401": err("Missing or invalid API key"),
            "409": err("Key already taken"),
          },
        },
      },
      "/links/{key}": {
        get: {
          operationId: "getLink",
          tags: ["links"],
          summary: "Get one link",
          parameters: [keyParam],
          responses: {
            "200": ok({ type: "object", required: ["link"], properties: { link } }),
            "401": err("Missing or invalid API key"),
            "404": err("No such link"),
          },
        },
        delete: {
          operationId: "deleteLink",
          tags: ["links"],
          summary: "Delete a link and its click history",
          parameters: [keyParam],
          responses: {
            "200": ok({ type: "object", required: ["deleted"], properties: { deleted: { type: "string" } } }),
            "401": err("Missing or invalid API key"),
            "404": err("No such link"),
          },
        },
      },
      "/links/{key}/stats": {
        get: {
          operationId: "getLinkStats",
          tags: ["links"],
          summary: "Click analytics over the last N UTC days",
          parameters: [
            keyParam,
            { name: "days", in: "query", schema: { type: "integer", minimum: 1, maximum: 365, default: 30 } },
          ],
          responses: {
            "200": ok({ $ref: "#/components/schemas/LinkStats" }),
            "400": err("Invalid days"),
            "401": err("Missing or invalid API key"),
            "404": err("No such link"),
          },
        },
      },
    },
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
      schemas: {
        Link: {
          type: "object",
          required: ["key", "url", "shortUrl", "createdAt", "clicks"],
          properties: {
            key: { type: "string" },
            url: { type: "string" },
            shortUrl: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            clicks: { type: "integer" },
          },
        },
        Breakdown: {
          type: "array",
          items: {
            type: "object",
            required: ["label", "clicks"],
            properties: { label: { type: "string" }, clicks: { type: "integer" } },
          },
        },
        LinkStats: {
          type: "object",
          required: ["link", "days", "total", "uniqueVisitors", "byDay"],
          properties: {
            link,
            days: { type: "integer" },
            total: { type: "integer" },
            uniqueVisitors: { type: "integer" },
            byDay: {
              type: "array",
              items: {
                type: "object",
                required: ["day", "clicks"],
                properties: { day: { type: "string", format: "date" }, clicks: { type: "integer" } },
              },
            },
            referers: { $ref: "#/components/schemas/Breakdown" },
            countries: { $ref: "#/components/schemas/Breakdown" },
            cities: { $ref: "#/components/schemas/Breakdown" },
            devices: { $ref: "#/components/schemas/Breakdown" },
            browsers: { $ref: "#/components/schemas/Breakdown" },
            os: { $ref: "#/components/schemas/Breakdown" },
          },
        },
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message"],
              properties: {
                code: { type: "string", enum: ["invalid_input", "unauthorized", "not_found", "conflict"] },
                message: { type: "string" },
              },
            },
          },
        },
      },
    },
  };
}
