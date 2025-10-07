import { appConfig } from '@config/app';

/**
 * HATEOAS Link representation
 * Following HAL (Hypertext Application Language) format
 */
export interface Link {
  href: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  type?: string;
  title?: string;
}

/**
 * HAL Resource with links
 */
export interface HalResource<T = unknown> {
  _links: Record<string, Link>;
  [key: string]: unknown;
  data?: T;
}

/**
 * HATEOAS Link Builder
 * Constructs hypermedia links for REST API Level 3 compliance
 */
export class HateoasBuilder {
  private baseUrl: string;
  private links: Record<string, Link> = {};

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || `http://localhost:${appConfig.port}${appConfig.apiBasePath}`;
  }

  /**
   * Add a link to the resource
   */
  addLink(rel: string, href: string, method?: Link['method'], title?: string): this {
    this.links[rel] = {
      href: this.buildFullUrl(href),
      ...(method && { method }),
      ...(title && { title }),
    };
    return this;
  }

  /**
   * Add self link (required for all resources)
   */
  addSelfLink(href: string): this {
    return this.addLink('self', href, 'GET');
  }

  /**
   * Build full URL from relative path
   */
  private buildFullUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    return `${this.baseUrl}${path}`;
  }

  /**
   * Build HAL resource with links
   */
  build<T>(data?: T): HalResource<T> {
    return {
      _links: this.links,
      ...(data && { ...data }),
    };
  }

  /**
   * Get links object
   */
  getLinks(): Record<string, Link> {
    return this.links;
  }

  /**
   * Reset builder
   */
  reset(): this {
    this.links = {};
    return this;
  }

  /**
   * Create a new builder instance
   */
  static create(baseUrl?: string): HateoasBuilder {
    return new HateoasBuilder(baseUrl);
  }
}

/**
 * Helper functions for common HATEOAS patterns
 */

/**
 * Build authentication links for login response
 */
export function buildAuthLinks(userId: string): Record<string, Link> {
  const builder = HateoasBuilder.create();

  return builder
    .addSelfLink('/auth/login')
    .addLink('refresh', '/auth/refresh', 'POST', 'Refresh access token')
    .addLink('logout', '/auth/logout', 'POST', 'Logout and revoke tokens')
    .addLink('profile', `/users/${userId}`, 'GET', 'View user profile')
    .getLinks();
}

/**
 * Build user resource links
 */
export function buildUserLinks(userId: string): Record<string, Link> {
  const builder = HateoasBuilder.create();

  return builder
    .addSelfLink(`/users/${userId}`)
    .addLink('logout', '/auth/logout', 'POST', 'Logout')
    .addLink('refresh', '/auth/refresh', 'POST', 'Refresh token')
    .getLinks();
}

/**
 * Build registration links
 */
export function buildRegistrationLinks(userId: string): Record<string, Link> {
  const builder = HateoasBuilder.create();

  return builder
    .addSelfLink('/users/register')
    .addLink('login', '/auth/login', 'POST', 'Login with credentials')
    .addLink('profile', `/users/${userId}`, 'GET', 'View user profile')
    .getLinks();
}

/**
 * Build health check links
 */
export function buildHealthLinks(): Record<string, Link> {
  const builder = HateoasBuilder.create();

  return builder
    .addSelfLink('/health')
    .addLink('ready', '/ready', 'GET', 'Readiness check')
    .addLink('docs', '/api-docs', 'GET', 'API documentation')
    .getLinks();
}
