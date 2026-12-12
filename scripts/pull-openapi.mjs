import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const schemaUrl = process.env.OPENAPI_SCHEMA_URL?.trim() || 'http://localhost:8000/api/schema/';
let response;
try {
  response = await fetch(schemaUrl);
} catch (error) {
  const reason = error instanceof Error ? ` ${error.message}` : '';
  throw new Error(`Could not download the OpenAPI schema from ${schemaUrl}.${reason}`, {
    cause: error,
  });
}

if (!response.ok) {
  throw new Error(`OpenAPI schema request failed with HTTP ${response.status} at ${schemaUrl}.`);
}

const schema = await response.text();
if (!schema.trim()) {
  throw new Error(`OpenAPI schema response from ${schemaUrl} was empty.`);
}

const outputPath = fileURLToPath(new URL('../openapi/openapi.yaml', import.meta.url));
await writeFile(outputPath, schema, 'utf8');
console.log('Downloaded the current OpenAPI schema.');
