import { defineConfig } from 'orval';

export default defineConfig({
  homelanders: {
    input: {
      target: './openapi/openapi.yaml',
    },
    output: {
      mode: 'split',
      target: './src/lib/api/generated/orval/endpoints.ts',
      schemas: './src/lib/api/generated/orval/models',
      client: 'react-query',
      httpClient: 'fetch',
      override: {
        mutator: {
          path: './src/lib/api/orvalFetch.ts',
          name: 'customFetch',
        },
      },
    },
  },
});
