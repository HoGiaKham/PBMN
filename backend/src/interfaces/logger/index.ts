import { DynamicModule } from '@nestjs/common';
import { LocalLoggerModule } from './logger-local.module';
import { ProdLoggerModule } from './logger.module';

export class LoggerSelector {
  static register(): DynamicModule {
    const isProd = process.env.NODE_ENV === 'production';

    return {
      module: LoggerSelector,
      imports: [isProd ? ProdLoggerModule : LocalLoggerModule],
    };
  }
}
