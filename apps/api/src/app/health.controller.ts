import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { DATABASE, type Database } from '@cbv/api/db/schema/infrastructure';
import { sql } from 'drizzle-orm';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const healthResponseSchema = z.object({ status: z.literal('ok') });

class HealthResponseDto extends createZodDto(healthResponseSchema) {}

@Controller('health')
export class HealthController {
    constructor(@Inject(DATABASE) private readonly database: Database) {}

    @Get()
    @ApiOkResponse({ type: HealthResponseDto })
    check(): z.infer<typeof healthResponseSchema> {
        this.database.get(sql`select 1 as ok`);
        return { status: 'ok' };
    }
}
