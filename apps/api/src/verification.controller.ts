import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { extractClaims, verify } from '@citationguard/engine';
import type { loadModels } from '@citationguard/engine/models';

@Controller('api')
export class VerificationController {
  private models?: ReturnType<typeof loadModels>;

  @Post('claims/extract')
  extract(@Body() body: { answer?: unknown }) {
    if (typeof body?.answer !== 'string' || !body.answer.trim() || body.answer.length > 20_000) {
      throw new BadRequestException('Provide an answer of 1 to 20,000 characters.');
    }
    return extractClaims(body.answer);
  }

  @Post('verify')
  async run(@Body() body: { answer?: unknown; documents?: unknown }) {
    const claims = this.extract(body);
    if (claims.length === 0 || claims.length > 50) throw new BadRequestException('Provide 1 to 50 claims.');
    if (!Array.isArray(body.documents) || body.documents.length === 0 || body.documents.length > 10) {
      throw new BadRequestException('Provide 1 to 10 source documents.');
    }
    const documents = body.documents.map((document, index) => {
      if (typeof document?.name !== 'string' || !document.name.trim() || typeof document.text !== 'string'
        || !document.text.trim() || document.text.length > 100_000) {
        throw new BadRequestException('Each document needs a name and 1 to 100,000 characters of text.');
      }
      return { id: String(index + 1), name: document.name, text: document.text };
    });
    this.models ??= import('@citationguard/engine/models').then(module => module.loadModels()).catch(error => {
      this.models = undefined;
      throw error;
    });
    const { nli, embedding } = await this.models;
    return verify(documents, body.answer as string, claims, nli, embedding, 'hybrid', 'NestJS');
  }
}
