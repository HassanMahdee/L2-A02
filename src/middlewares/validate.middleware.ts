import type { RequestHandler } from "express";
import type { ZodType } from "zod";

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return async (req, _res, next) => {

    if (schemas.params) {
      await schemas.params.parseAsync(req.params);
    }

    if (schemas.query) {

      await schemas.query.parseAsync(req.query);
    }

    if (schemas.body) {

      req.body = await schemas.body.parseAsync(req.body);
    }

    next();
  };
}
