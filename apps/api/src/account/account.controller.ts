import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  AuthGuard,
  Session,
} from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';

import { AccountService } from './account.service';

@Controller('account')
@UseGuards(AuthGuard)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('profile')
  async getProfile(@Session() session: UserSession) {
    return this.accountService.getProfile(session.user.id);
  }
}