/**
 * RevokedToken Entity
 *
 * Tracks revoked JWT access tokens until their natural expiration.
 * Independent entity (no foreign key to User).
 */

export class RevokedToken {
  private constructor(
    public readonly tokenId: string,
    public readonly jti: string,
    public readonly revokedAt: Date,
    public readonly expiresAt: Date
  ) {}

  /**
   * Factory method to create a new RevokedToken
   */
  static create(jti: string, expiresAt: Date): RevokedToken {
    const tokenId = crypto.randomUUID();
    return new RevokedToken(tokenId, jti, new Date(), expiresAt);
  }

  /**
   * Reconstitute RevokedToken from database
   */
  static fromPersistence(data: {
    tokenId: string;
    jti: string;
    revokedAt: Date;
    expiresAt: Date;
  }): RevokedToken {
    return new RevokedToken(
      data.tokenId,
      data.jti,
      data.revokedAt,
      data.expiresAt
    );
  }

  /**
   * Check if this token is expired (can be cleaned up)
   */
  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  /**
   * Convert to persistence format
   */
  toPersistence(): {
    tokenId: string;
    jti: string;
    revokedAt: Date;
    expiresAt: Date;
  } {
    return {
      tokenId: this.tokenId,
      jti: this.jti,
      revokedAt: this.revokedAt,
      expiresAt: this.expiresAt,
    };
  }
}
