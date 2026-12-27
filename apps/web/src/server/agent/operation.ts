import { z } from "zod";

type AgentFieldSpec = {
  type: "string" | "integer" | "number" | "boolean" | "file";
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
  in: "query" | "body" | "form";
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
  spec: OperationSpec<Schema> &
    Pick<AgentOperation, "risk"> & { in?: "body" | "form" },
): AgentOperation {
  return {
    path: `${OPS_PATH}/${spec.id}`,
    in: "body",
    ...spec,
    method: "POST",
    access: "write",
  };
}

export const NO_INPUT = z.object({});

/** An uploaded file, for operations with `in: "form"`. */
export const fileInput = z.instanceof(File, { message: "Send a file" });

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
  // `z.instanceof` is ZodAny inside, which accepts undefined. Only `.optional()` makes a file optional.
  if (base instanceof z.ZodAny) {
    return { type: "file", required: !(field instanceof z.ZodOptional) };
  }
  if (base instanceof z.ZodEnum) {
    return { type: "string", required, values: base.options };
  }
  if (base instanceof z.ZodNumber) {
    return { type: base.isInt ? "integer" : "number", required };
  }
  if (base instanceof z.ZodBoolean) return { type: "boolean", required };
  return { type: "string", required };
}

/** The fields under `query`, `body` or `form`, or `{}` for an operation without input. */
export function describeInput(operation: AgentOperation) {
  const fields = Object.entries<z.ZodTypeAny>(operation.schema.shape).map(
    ([name, field]) => [name, fieldSpec(field)] as const,
  );
  return fields.length ? { [operation.in]: Object.fromEntries(fields) } : {};
}

/** Query and form values are text. Turn them into what the screens send, then validate. */
function fromText(
  schema: InputSchema,
  entries: Iterable<[string, string | File]>,
) {
  return Object.fromEntries(
    [...entries].map(([name, value]) => {
      if (typeof value !== "string") return [name, value];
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

async function rawInput(
  { in: place, schema }: AgentOperation,
  request: Request,
) {
  if (place === "query") {
    return fromText(schema, new URL(request.url).searchParams);
  }
  if (place === "form") {
    const form = await request.formData().catch(() => null);
    return form && fromText(schema, form);
  }
  return request.json().catch(() => null);
}

export async function readInput(operation: AgentOperation, request: Request) {
  const raw = await rawInput(operation, request);
  // Strict, so a misspelled field is an error and not silently ignored.
  return operation.schema.strict().safeParse(raw);
}
