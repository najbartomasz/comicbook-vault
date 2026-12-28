import { Module } from '@nestjs/common';
import { CONFIG, loadConfig } from './config';

@Module({
    providers: [{ provide: CONFIG, useFactory: () => loadConfig(process.env) }],
    exports: [CONFIG],
})
export class ConfigModule {}
