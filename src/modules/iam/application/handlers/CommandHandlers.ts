import { randomUUID, createHash } from 'crypto';
import { UseCase, Result } from '@shared/types';
import { RegisterUserCommand } from '../commands/RegisterUser';
import { LoginUser } from '../commands/LoginUser';
import { RefreshToken as RefreshTokenCommand } from '../commands/RefreshToken';
import { LogoutUser } from '../commands/LogoutUser';
import { IUserRepository } from '../../domain/IUserRepository';
import { IRefreshTokenRepository } from '../../domain/IRefreshTokenRepository';
import { IRevokedTokenRepository } from '../../domain/IRevokedTokenRepository';
import { User, UserDTO } from '../../domain/aggregates/User';
import { RefreshToken } from '../../domain/entities/RefreshToken';
import { Email } from '../../domain/value-objects/Email';
import { Password } from '../../domain/value-objects/Password';
import { PasswordService } from '../../infrastructure/services/PasswordService';
import { JwtService, TokenPair } from '../../infrastructure/services/JwtService';
import { EventPublisher } from '../../infrastructure/services/EventPublisher';
import { ConflictError, UnauthorizedError } from '@shared/infrastructure/http/ErrorHandler';
import { Logger } from '@shared/infrastructure/logging/Logger';
import { TokenRefreshed } from '../../domain/events/TokenRefreshed';
import { UserLoggedOut } from '../../domain/events/UserLoggedOut';

/**
 * RegisterUser Command Handler
 * Handles user registration with validation, deduplication, and event publishing
 *
 * Flow:
 * 1. Validate email and password using value objects
 * 2. Check if email already exists (conflict detection)
 * 3. Hash password using PasswordService
 * 4. Create User aggregate
 * 5. Save to repository
 * 6. Publish domain events
 * 7. Return user DTO
 */
export class RegisterUserHandler implements UseCase<RegisterUserCommand, UserDTO> {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(command: RegisterUserCommand): Promise<UserDTO> {
    Logger.info('Executing RegisterUser command', {
      commandId: command.commandId,
      email: command.email,
    });

    // 1. Validate email
    const emailResult = Email.create(command.email);
    if (!Result.isOk(emailResult)) {
      Logger.warn('Invalid email format', { email: command.email });
      throw emailResult.error;
    }

    // 2. Validate password
    const passwordResult = Password.create(command.password);
    if (!Result.isOk(passwordResult)) {
      Logger.warn('Invalid password format');
      throw passwordResult.error;
    }

    // 3. Check if email already exists
    const emailExists = await this.userRepository.existsByEmail(emailResult.data.getValue());
    if (emailExists) {
      Logger.warn('Email already registered', { email: command.email });
      throw new ConflictError(
        'An account with this email address already exists. Please use a different email or try logging in.'
      );
    }

    // 4. Hash password
    const passwordHash = await PasswordService.hash(passwordResult.data.getValue());

    // 5. Create User aggregate using factory method
    const userId = randomUUID();
    const user = User.register(userId, emailResult.data, passwordHash);

    // 6. Save user to repository
    await this.userRepository.save(user);

    // 7. Publish domain events
    const events = user.getDomainEvents();
    await EventPublisher.publishAll(events);
    user.clearDomainEvents();

    Logger.info('User registered successfully', {
      userId: user.getUserId(),
      email: user.getEmailValue(),
    });

    // 8. Return user DTO
    return user.toDTO();
  }
}

/**
 * LoginUser Command Handler
 * Handles user authentication with JWT token issuance
 *
 * Flow:
 * 1. Validate email format
 * 2. Find user by email
 * 3. Verify password
 * 4. Generate JWT access and refresh tokens
 * 5. Store refresh token with hash
 * 6. Revoke old refresh tokens (single-session policy)
 * 7. Update last login timestamp
 * 8. Publish domain events
 * 9. Return token pair
 */
export class LoginUserHandler implements UseCase<LoginUser, TokenPair> {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService
  ) {}

  async execute(command: LoginUser): Promise<TokenPair> {
    Logger.info('Executing LoginUser command', {
      email: command.email,
    });

    // 1. Validate email format
    const emailResult = Email.create(command.email);
    if (!Result.isOk(emailResult)) {
      Logger.warn('Invalid email format', { email: command.email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 2. Find user by email
    const user = await this.userRepository.findByEmail(emailResult.data.getValue());
    if (!user) {
      Logger.warn('User not found', { email: command.email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 3. Verify password
    const isPasswordValid = await PasswordService.compare(
      command.password,
      user.getPasswordHash()
    );

    if (!isPasswordValid) {
      Logger.warn('Invalid password', { userId: user.getUserId() });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 4. Revoke old refresh tokens FIRST (single-session policy from spec)
    await this.refreshTokenRepository.revokeAllByUserId(user.getUserId());

    // 5. Generate JWT access and refresh tokens
    const tokenPair = this.jwtService.generateTokenPair(
      user.getUserId(),
      user.getEmailValue()
    );

    // 6. Hash refresh token for storage (SHA-256)
    const refreshTokenHash = createHash('sha256')
      .update(tokenPair.refreshToken)
      .digest('hex');

    // 7. Create and save refresh token entity
    const refreshTokenEntity = RefreshToken.create(
      randomUUID(),
      user.getUserId(),
      refreshTokenHash,
      this.jwtService.calculateExpiration('7d')
    );

    await this.refreshTokenRepository.save(refreshTokenEntity);

    // 8. Update last login timestamp
    user.updateLastLogin();
    await this.userRepository.save(user);

    // 9. Publish domain events
    const events = user.getDomainEvents();
    await EventPublisher.publishAll(events);
    user.clearDomainEvents();

    Logger.info('User logged in successfully', {
      userId: user.getUserId(),
      email: user.getEmailValue(),
    });

    // 10. Return token pair
    return tokenPair;
  }
}

/**
 * RefreshToken Command Handler
 * Handles token refresh with token rotation for enhanced security
 *
 * Flow:
 * 1. Verify refresh token signature and expiration
 * 2. Hash refresh token and find in repository
 * 3. Validate refresh token is not revoked or expired
 * 4. Generate new access and refresh token pair
 * 5. Revoke old refresh token (token rotation)
 * 6. Store new refresh token
 * 7. Publish TokenRefreshed event
 * 8. Return new token pair
 */
export class RefreshTokenHandler implements UseCase<RefreshTokenCommand, TokenPair> {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService
  ) {}

  async execute(command: RefreshTokenCommand): Promise<TokenPair> {
    Logger.info('Executing RefreshToken command');

    // 1. Verify refresh token signature and expiration
    let payload;
    try {
      payload = this.jwtService.verifyToken(command.refreshToken);
    } catch (error) {
      Logger.warn('Invalid or expired refresh token');
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // 2. Hash refresh token and find in repository
    const refreshTokenHash = createHash('sha256')
      .update(command.refreshToken)
      .digest('hex');

    const refreshTokenEntity = await this.refreshTokenRepository.findByTokenHash(refreshTokenHash);

    if (!refreshTokenEntity) {
      Logger.warn('Refresh token not found in repository', { jti: payload.jti });
      throw new UnauthorizedError('Invalid refresh token');
    }

    // 3. Validate refresh token is not revoked or expired
    if (!refreshTokenEntity.isValid()) {
      Logger.warn('Refresh token is revoked or expired', {
        tokenId: refreshTokenEntity.tokenId,
      });
      throw new UnauthorizedError('Refresh token has been revoked or expired');
    }

    // 4. Get user (verify user still exists)
    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      Logger.warn('User not found for refresh token', { userId: payload.sub });
      throw new UnauthorizedError('User not found');
    }

    // 5. Generate new access and refresh token pair
    const newTokenPair = this.jwtService.generateTokenPair(
      user.getUserId(),
      user.getEmailValue()
    );

    // 6. Hash new refresh token for storage
    const newRefreshTokenHash = createHash('sha256')
      .update(newTokenPair.refreshToken)
      .digest('hex');

    // 7. Create and save new refresh token entity
    const newRefreshTokenEntity = RefreshToken.create(
      randomUUID(),
      user.getUserId(),
      newRefreshTokenHash,
      this.jwtService.calculateExpiration('7d')
    );

    await this.refreshTokenRepository.save(newRefreshTokenEntity);

    // 8. Revoke old refresh token (token rotation)
    refreshTokenEntity.revoke();
    await this.refreshTokenRepository.save(refreshTokenEntity);

    // 9. Publish TokenRefreshed event
    const tokenRefreshedEvent = new TokenRefreshed(
      user.getUserId(),
      refreshTokenEntity.tokenId,
      newRefreshTokenEntity.tokenId,
      new Date()
    );
    await EventPublisher.publish(tokenRefreshedEvent);

    Logger.info('Token refreshed successfully', {
      userId: user.getUserId(),
      oldTokenId: refreshTokenEntity.tokenId,
      newTokenId: newRefreshTokenEntity.tokenId,
    });

    // 10. Return new token pair
    return newTokenPair;
  }
}

/**
 * LogoutUser Command Handler
 * Handles user logout with token revocation
 *
 * Flow:
 * 1. Add access token JTI to revoked tokens list
 * 2. Revoke all refresh tokens for the user (single-session policy)
 * 3. Publish UserLoggedOut event
 * 4. Return void (204 No Content response)
 */
export class LogoutUserHandler implements UseCase<LogoutUser, void> {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly revokedTokenRepository: IRevokedTokenRepository
  ) {}

  async execute(command: LogoutUser): Promise<void> {
    Logger.info('Executing LogoutUser command', {
      userId: command.userId,
      jti: command.jti,
    });

    // 1. Add access token JTI to revoked tokens list
    await this.revokedTokenRepository.add(command.jti, command.expiresAt);

    // 2. Revoke all refresh tokens for the user
    const revokedCount = await this.refreshTokenRepository.revokeAllByUserId(command.userId);

    // 3. Publish UserLoggedOut event
    const userLoggedOutEvent = new UserLoggedOut(
      command.userId,
      new Date(),
      revokedCount + 1 // Include access token in count
    );
    await EventPublisher.publish(userLoggedOutEvent);

    Logger.info('User logged out successfully', {
      userId: command.userId,
      revokedTokenCount: revokedCount + 1,
    });
  }
}
