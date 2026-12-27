import { Controller, Get, Logger, Module, Post } from '@nestjs/common';
import pg from 'pg';

export const ERROR_MARKER = 'marker-must-not-be-logged';

// Routes that fail on purpose, to prove what an error leaks.
@Controller('boom')
class BoomController {
  @Get()
  plain(): never {
    throw new Error(`plain error with ${ERROR_MARKER}`);
  }

  @Get('pg')
  database(): never {
    const error = new pg.DatabaseError(`duplicate key value, ${ERROR_MARKER}`, 0, 'error');
    error.detail = `Key (email)=(${ERROR_MARKER}) already exists.`;
    throw error;
  }

  // The two ways Nest code reports an error.
  @Post('log')
  log(): void {
    const error = new Error(`logged error with ${ERROR_MARKER}`);
    new Logger('Boom').error(error);
    new Logger('Boom').error(error.message, error.stack);
  }
}

@Module({ controllers: [BoomController] })
export class BoomModule {}
