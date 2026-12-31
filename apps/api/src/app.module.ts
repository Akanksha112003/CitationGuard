import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

import { VerificationController } from './verification.controller';

@Module({
  controllers: [HealthController, VerificationController],
})
export class AppModule {}
