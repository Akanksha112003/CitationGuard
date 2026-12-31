import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ENGINE_VERSION, VERIFIED_MODELS } from '@citationguard/engine';

@ApiTags('system')
@Controller('api')
export class HealthController {
  @Get('health')
  @ApiOperation({ summary: 'Check API health status' })
  getHealth() {
    return {
      status: 'ok',
      service: 'citationguard-api',
      engineVersion: ENGINE_VERSION,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('capabilities')
  @ApiOperation({ summary: 'List supported models, retrieval methods, and modes' })
  getCapabilities() {
    return {
      engineVersion: ENGINE_VERSION,
      retrievalMethods: ['lexical', 'semantic', 'hybrid'],
      models: VERIFIED_MODELS,
      supportsServerInference: true,
      supportsDeterministicBaseline: true,
    };
  }
}
