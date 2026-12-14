import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

registerHooks({
    resolve(specifier, context, next) {
        if (specifier.startsWith('.') && context.parentURL && !specifier.endsWith('.ts')) {
            const candidate = new URL(specifier + '.ts', context.parentURL);
            if (existsSync(fileURLToPath(candidate))) return next(candidate.href, context);
        }
        return next(specifier, context);
    }
});
