import { Request, Response } from 'express';
import { asyncHandler } from '@shared/infrastructure/http/ErrorHandler';
import { RegisterUserCommand } from '../../../application/commands/RegisterUser';
import { RegisterUserHandler } from '../../../application/handlers/CommandHandlers';
import { UserRepository } from '../../../infrastructure/persistence/UserRepository';
import { toUserResponse } from '../dtos/UserResponse';
import { Logger } from '@shared/infrastructure/logging/Logger';

/**
 * RegistrationController
 * Handles user registration HTTP requests
 *
 * Endpoints:
 * - POST /v1/users/register - Register a new user
 */
export class RegistrationController {
  private registerUserHandler: RegisterUserHandler;

  constructor() {
    const userRepository = new UserRepository();
    this.registerUserHandler = new RegisterUserHandler(userRepository);
  }

  /**
   * POST /v1/users/register
   * Register a new user with email and password
   *
   * Request Body:
   * {
   *   "email": "user@example.com",
   *   "password": "SecurePass123!"
   * }
   *
   * Success Response: 201 Created
   * {
   *   "userId": "uuid",
   *   "email": "user@example.com",
   *   "createdAt": "ISO 8601",
   *   "lastLoginAt": null,
   *   "_links": { ... }
   * }
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    Logger.http('POST /v1/users/register', {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    // Request body is already validated by ValidationPipe middleware
    const { email, password } = req.body;

    // Create and execute command
    const command = new RegisterUserCommand(email, password);
    const userDTO = await this.registerUserHandler.execute(command);

    // Convert to response DTO with HATEOAS links
    const response = toUserResponse(userDTO, 'registration');

    // Return 201 Created
    res.status(201).json(response);
  });
}
