import { z } from "zod";

type AgentFieldSpec = {
  type: "string" | "integer" | "number" | "boolean";
  required: boolean;
  values?: readonly string[];
};

type InputSchema = z.AnyZodObject;

export type AgentOperation = {
  id: string;
  title: string;
  method: "GET" | "POST";
  path: string;
  access: "read" | "write";
  /** `high` moves money state, deletes something, or cannot be undone in the app. */
  risk: "low" | "high";
  /** Where the fields travel. The manifest uses the same word. */
  in: "query" | "body";
  schema: InputSchema;
  run: (userId: string, input: never) => Promise<unknown>;
};

const OPS_PATH = "/api/agent/ops";

type OperationSpec<Schema extends InputSchema> = {
  id: string;
  title: string;
  path?: string;
  schema: Schema;
  run: (userId: string, input: z.output<Schema>) => Promise<unknown>;
};

export function readOperation<Schema extends InputSchema>(
  spec: OperationSpec<Schema>,
): AgentOperation {
  return {
    path: `${OPS_PATH}/${spec.id}`,
    ...spec,
    method: "GET",
    access: "read",
    risk: "low",
    in: "query",
  };
}

export function writeOperation<Schema extends InputSchema>(
  spec: OperationSpec<Schema> & Pick<AgentOperation, "risk">,
): AgentOperation {
  return {
    path: `${OPS_PATH}/${spec.id}`,
    ...spec,
    method: "POST",
    access: "write",
    in: "body",
  };
}

export const NO_INPUT = z.object({});

function unwrap(field: z.ZodTypeAny): z.ZodTypeAny {
  if (field instanceof z.ZodOptional || field instanceof z.ZodNullable) {
    return unwrap(field.unwrap());
  }
  if (field instanceof z.ZodDefault) return unwrap(field.removeDefault());
  if (field instanceof z.ZodEffects) return unwrap(field.innerType());
  return field;
}

function fieldSpec(field: z.ZodTypeAny): AgentFieldSpec {
  const base = unwrap(field);
  const required = !field.isOptional();
  if (base instanceof z.ZodEnum) {
    return { type: "string", required, values: base.options };
  }
  if (base instanceof z.ZodNumber) {
    return { type: base.isInt ? "integer" : "number", required };
  }
  if (base instanceof z.ZodBoolean) return { type: "boolean", required };
  return { type: "string", required };
}

/** `{ query: fields }` or `{ body: fields }`, or `{}` for an operation without input. */
export function describeInput(operation: AgentOperation) {
  const fields = Object.entries<z.ZodTypeAny>(operation.schema.shape).map(
    ([name, field]) => [name, fieldSpec(field)] as const,
  );
  return fields.length ? { [operation.in]: Object.fromEntries(fields) } : {};
}

/** Query strings are text. Turn them into what the screens send, then validate. */
function fromQuery(schema: InputSchema, params: URLSearchParams) {
  return Object.fromEntries(
    [...params].map(([name, value]) => {
      const field: z.ZodTypeAny | undefined = schema.shape[name];
      const base = field ? unwrap(field) : null;
      if (base instanceof z.ZodNumber && value !== "") {
        return [name, Number(value)];
      }
      if (base instanceof z.ZodBoolean && /^(true|false)$/.test(value)) {
        return [name, value === "true"];
      }
      return [name, value];
    }),
  );
}

export async function readInput(operation: AgentOperation, request: Request) {
  const raw =
    operation.in === "query"
      ? fromQuery(operation.schema, new URL(request.url).searchParams)
      : await request.json().catch(() => null);
  // Strict, so a misspelled field is an error and not silently ignored.
  return operation.schema.strict().safeParse(raw);
}
