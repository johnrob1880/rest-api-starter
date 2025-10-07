/**
 * RefreshToken Entity
 *
 * Represents a long-lived token for refreshing access tokens without re-authentication.
 * Part of the User aggregate.
 */

export class RefreshToken {
  private constructor(
    public readonly tokenId: string,
    public readonly userId: string,
    public readonly tokenHash: string,
    public readonly expiresAt: Date,
    public readonly createdAt: Date,
    private _isRevoked: boolean,
    private _revokedAt: Date | null
  ) {}

  /**
   * Factory method to create a new RefreshToken
   */
  static create(
    tokenId: string,
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): RefreshToken {
    return new RefreshToken(
      tokenId,
      userId,
      tokenHash,
      expiresAt,
      new Date(),
      false, // isRevoked defaults to false
      null   // revokedAt defaults to null
    );
  }

  /**
   * Reconstitute RefreshToken from database
   */
  static fromPersistence(data: {
    tokenId: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdAt: Date;
    isRevoked: boolean;
    revokedAt: Date | null;
  }): RefreshToken {
    return new RefreshToken(
      data.tokenId,
      data.userId,
      data.tokenHash,
      data.expiresAt,
      data.createdAt,
      data.isRevoked,
      data.revokedAt
    );
  }

  /**
   * Check if token is valid (not expired and not revoked)
   */
  isValid(): boolean {
    return !this.isExpired() && !this._isRevoked;
  }

  /**
   * Check if token is expired
   */
  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  /**
   * Revoke the refresh token
   * Once revoked, cannot be unrevoked (invariant enforcement)
   */
  revoke(): void {
    if (this._isRevoked) {
      // Already revoked, no-op
      return;
    }

    this._isRevoked = true;
    this._revokedAt = new Date();
  }

  /**
   * Getter for isRevoked (encapsulation)
   */
  get isRevoked(): boolean {
    return this._isRevoked;
  }

  /**
   * Getter for revokedAt (encapsulation)
   */
  get revokedAt(): Date | null {
    return this._revokedAt;
  }

  /**
   * Convert to persistence format
   */
  toPersistence(): {
    tokenId: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdAt: Date;
    isRevoked: boolean;
    revokedAt: Date | null;
  } {
    return {
      tokenId: this.tokenId,
      userId: this.userId,
      tokenHash: this.tokenHash,
      expiresAt: this.expiresAt,
      createdAt: this.createdAt,
      isRevoked: this._isRevoked,
      revokedAt: this._revokedAt,
    };
  }
}
