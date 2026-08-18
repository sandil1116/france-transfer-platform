import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  AuthGuard,
  Session,
} from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';

@Controller('account')
@UseGuards(AuthGuard)
export class AccountController {
  @Get('profile')
  getProfile(@Session() session: UserSession) {
    return {
      message: 'Protected profile accessed successfully',
      user: session.user,
    };
  }
}