declare module '@strapi/strapi/admin' {
  export function useFetchClient(): {
    get(url: string, options?: Record<string, unknown>): Promise<{ data: any }>;
    post(url: string, body?: unknown, options?: Record<string, unknown>): Promise<{ data: any }>;
  };
}
