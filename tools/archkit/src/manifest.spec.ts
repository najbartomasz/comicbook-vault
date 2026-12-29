import { type Stats, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const archkitRoot = path.resolve(__dirname, '..');
const generatorsJsonPath = path.join(archkitRoot, 'generators.json');
const generatorsSourcePath = path.join(__dirname, 'generators');

interface GeneratorEntry {
    factory: string;
    schema: string;
    description: string;
}

interface GeneratorsManifest {
    generators: Record<string, GeneratorEntry>;
}

function isDirectory(path: string): boolean {
    const stat: Stats = statSync(path);
    return stat.isDirectory();
}

describe('generators.json manifest', () => {
    const manifest: GeneratorsManifest = JSON.parse(readFileSync(generatorsJsonPath, 'utf8')) as GeneratorsManifest;
    const generatorNames = Object.keys(manifest.generators);

    it('has at least one generator', () => {
        // Then
        expect(generatorNames.length).toBeGreaterThan(0);
    });

    it.each(generatorNames)('generator %s has a valid schema file', (name) => {
        // Given
        const entry = manifest.generators[name];
        const schemaPath = path.join(archkitRoot, entry?.schema ?? '');

        // Then
        expect(existsSync(schemaPath), `Schema file ${entry?.schema ?? ''} does not exist for generator ${name}`).toBe(true);
    });

    it.each(generatorNames)('generator %s has a valid factory module that exports a function', async (name) => {
        // Given
        const entry = manifest.generators[name];
        const factoryPath = entry?.factory ?? '';

        // The factory path in generators.json is relative to archkitRoot and may omit the .ts extension
        const factoryPathWithExtension = factoryPath.endsWith('.ts') ? factoryPath : `${factoryPath}.ts`;
        const fullFactoryPath = path.join(archkitRoot, factoryPathWithExtension);

        expect(existsSync(fullFactoryPath), `Factory file ${factoryPathWithExtension} does not exist for generator ${name}`).toBe(true);

        // When
        // Import the module and check it exports a function
        // The factory field may contain a named export after '#', e.g., './path/to/module#namedExport'
        const [modulePath = '', exportName] = factoryPath.split('#', 2);
        const module = (await import(path.join(archkitRoot, modulePath))) as Record<string, unknown>;

        const exportedFunction = exportName === undefined ? module['default'] : module[exportName];

        // Then
        expect(typeof exportedFunction, `Factory ${factoryPath} for generator ${name} does not export a function`).toBe('function');
    });

    it('every folder in src/generators/ has an entry in generators.json', () => {
        // Given
        const generatorFolders = readdirSync(generatorsSourcePath).filter((name) => {
            const fullPath = path.join(generatorsSourcePath, name);
            return isDirectory(fullPath);
        });

        // Then
        for (const folder of generatorFolders) {
            expect(generatorNames, `Folder src/generators/${folder} exists but has no entry in generators.json`).toContain(folder);
        }
    });
});
