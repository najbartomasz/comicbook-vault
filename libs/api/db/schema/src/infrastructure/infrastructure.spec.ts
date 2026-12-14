import { describe, expect, it } from 'vitest';
import { DATABASE, schema } from './index';

describe('infrastructure barrel', () => {
    it('exports the DATABASE symbol', () => {
        // Given the barrel of the infrastructure folder
        // When DATABASE is read from it
        // Then it is a symbol, the token the api injects the connection with
        expect(typeof DATABASE).toBe('symbol');
    });

    it('exports the schema namespace', () => {
        // Given the barrel of the infrastructure folder
        // When schema is read from it
        // Then it is the namespace object of the Drizzle tables
        expect(typeof schema).toBe('object');
    });
});
